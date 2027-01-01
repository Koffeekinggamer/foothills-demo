/** Cheap vision check that the upload is a room photo before a paid render. */

import { DEFAULT_OPENAI_BASE } from './visualize-provider.js';
import { decodeBase64Url, encodeBase64Url, hmacSign, visualizerPurposeSecret } from './visualize-sign.js';
import { dataUrl } from './visualize-validate.js';
import { isQuotaOrBillingError } from './visualize-pricing.js';
import { classifyCostUsd } from './visualize-budget.js';
import {
  commitBudget,
  readClassifyCache,
  releaseBudget,
  reserveBudget,
  tripBudgetCircuit,
  writeClassifyCache,
} from './visualize-budget.js';

export const ROOM_PHOTO_ERROR = "Please upload a photo of the room where the table will go, with the floor visible. Photos of people can't be used.";
export const ROOM_CHECK_MODEL = 'gpt-6-luna';
export const ROOM_CHECK_TIMEOUT_MS = 8000;
export const ROOM_TOKEN_TTL_SECONDS = 3600;

const CLASSIFY_PROMPT = [
  'Classify this uploaded photo for a dining table visualizer.',
  'Return JSON only with keys is_room (boolean), person_dominant (boolean), and reason (short string).',
  'Set person_dominant true when a person is the main subject: a selfie, headshot, or a face or body covering a large part of the frame.',
  'Set person_dominant false when people are small in the background.',
  'Set is_room true only when the photo shows an interior room and a visible floor area where a dining table could go.',
  'Set is_room false for outdoor scenes, product shots, documents, screenshots, or photos with no visible floor.',
].join(' ');

function failOpen(reason, detail) {
  console.error('[visualize] room check failed open', { reason, detail: detail || '' });
  return { ok: true, failedOpen: true };
}

function parseClassification(raw) {
  const text = String(raw || '').trim();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start < 0 || end <= start) return null;
    try {
      return JSON.parse(text.slice(start, end + 1));
    } catch {
      return null;
    }
  }
}

function asBool(value) {
  if (value === true || value === false) return value;
  return null;
}

function bytesToHex(bytes) {
  return [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

export async function photoHash(bytes) {
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return bytesToHex(new Uint8Array(digest));
}

export async function mintRoomToken(env, hash, verdict = 'ok', now = Date.now()) {
  const secret = await visualizerPurposeSecret(env, 'photo-token');
  if (!secret || !hash) return '';
  const payload = encodeBase64Url(new TextEncoder().encode(JSON.stringify({
    h: hash,
    v: verdict,
    exp: Math.floor(now / 1000) + ROOM_TOKEN_TTL_SECONDS,
  })));
  const sig = encodeBase64Url(await hmacSign(secret, payload));
  return `${payload}.${sig}`;
}

export async function readRoomToken(env, token, hash, now = Date.now()) {
  const secret = await visualizerPurposeSecret(env, 'photo-token');
  const raw = String(token || '');
  if (!secret || !raw || !hash) return { ok: false };
  const parts = raw.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) return { ok: false };
  try {
    const expected = await hmacSign(secret, parts[0]);
    const given = decodeBase64Url(parts[1]);
    if (!timingSafeEqual(expected, given)) return { ok: false };
    const payload = JSON.parse(new TextDecoder().decode(decodeBase64Url(parts[0])));
    if (!payload || payload.h !== hash || payload.v !== 'ok') return { ok: false };
    if (!Number.isFinite(payload.exp) || payload.exp * 1000 <= now) return { ok: false };
    return { ok: true, cached: true };
  } catch {
    return { ok: false };
  }
}

export async function classifyRoomPhoto(env, roomDataUrl, {
  timeoutMs = ROOM_CHECK_TIMEOUT_MS,
  fetchImpl = fetch,
  networkKey = '',
  prefixKey = '',
  hash = '',
} = {}) {
  if (hash) {
    const cached = await readClassifyCache(env, hash);
    if (cached) {
      if (cached.verdict === 'reject' || cached.ok === false) {
        return { ok: false, error: ROOM_PHOTO_ERROR, reason: cached.reason || '', cached: true };
      }
      return { ok: true, cached: true };
    }
  }

  const reserved = await reserveBudget(env, {
    kind: 'classify',
    networkKey,
    prefixKey,
    estimatedCostUsd: classifyCostUsd(env),
  });
  if (!reserved.ok) return { ok: false, limited: true, ...reserved };

  const key = String(env?.OPENAI_API_KEY || '').trim();
  if (!key) {
    await releaseBudget(env, reserved.reservationId);
    return failOpen('missing_key');
  }

  const base = String(env?.OPENAI_API_BASE || DEFAULT_OPENAI_BASE).replace(/\/+$/, '');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let paid = false;
  try {
    paid = true;
    const res = await fetchImpl(`${base}/v1/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: ROOM_CHECK_MODEL,
        reasoning_effort: 'none',
        response_format: { type: 'json_object' },
        max_completion_tokens: 200,
        messages: [{
          role: 'user',
          content: [
            { type: 'text', text: CLASSIFY_PROMPT },
            { type: 'image_url', image_url: { url: roomDataUrl, detail: 'low' } },
          ],
        }],
      }),
      signal: controller.signal,
    });
    await commitBudget(env, reserved.reservationId);
    if (!res.ok) {
      if (res.status === 429 || res.status === 402) await tripBudgetCircuit(env, 'quota');
      return failOpen('http', String(res.status));
    }
    let data;
    try {
      data = await res.json();
    } catch {
      return failOpen('unparseable_response');
    }
    const parsed = parseClassification(data?.choices?.[0]?.message?.content);
    if (!parsed || typeof parsed !== 'object') return failOpen('unparseable_json');
    const isRoom = asBool(parsed.is_room);
    const personDominant = asBool(parsed.person_dominant);
    if (isRoom === null || personDominant === null) return failOpen('unparseable_json');
    if (personDominant || !isRoom) {
      if (hash) await writeClassifyCache(env, hash, 'reject', String(parsed.reason || ''));
      return { ok: false, error: ROOM_PHOTO_ERROR, reason: String(parsed.reason || '') };
    }
    if (hash) await writeClassifyCache(env, hash, 'ok', String(parsed.reason || ''));
    return { ok: true };
  } catch (err) {
    if (paid) await commitBudget(env, reserved.reservationId);
    else await releaseBudget(env, reserved.reservationId);
    if (err?.name === 'AbortError') return failOpen('timeout');
    return failOpen('error', err?.message || '');
  } finally {
    clearTimeout(timer);
  }
}

export async function resolveRoomPhoto(env, room, token, network = {}) {
  const hash = await photoHash(room.bytes);
  const cached = await readRoomToken(env, token, hash);
  if (cached.ok) return { ok: true, cached: true, hash };
  const checked = await classifyRoomPhoto(env, dataUrl(room.type, room.bytes), {
    networkKey: network.networkKey,
    prefixKey: network.prefixKey,
    hash,
  });
  if (checked.limited) return checked;
  if (!checked.ok) return { ok: false, error: ROOM_PHOTO_ERROR, hash };
  const minted = await mintRoomToken(env, hash, 'ok');
  return { ok: true, cached: false, hash, token: minted, failedOpen: !!checked.failedOpen };
}

export { isQuotaOrBillingError };
