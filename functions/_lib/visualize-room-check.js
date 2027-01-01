/** Cheap vision check that the upload is a room photo before a paid render. */

import { DEFAULT_OPENAI_BASE } from './visualize-provider.js';
import { dataUrl } from './visualize-validate.js';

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

function signingSecret(env) {
  return String(env?.OPENAI_API_KEY || '').trim();
}

function bytesToHex(bytes) {
  return [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

function base64UrlEncode(bytes) {
  let bin = '';
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  for (let i = 0; i < view.length; i++) bin += String.fromCharCode(view[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlDecode(text) {
  const padded = String(text || '').replace(/-/g, '+').replace(/_/g, '/');
  const pad = padded.length % 4 === 0 ? '' : '='.repeat(4 - (padded.length % 4));
  const bin = atob(padded + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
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

async function hmacSign(secret, message) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message));
  return new Uint8Array(sig);
}

export async function mintRoomToken(env, hash, verdict = 'ok', now = Date.now()) {
  const secret = signingSecret(env);
  if (!secret || !hash) return '';
  const payload = base64UrlEncode(new TextEncoder().encode(JSON.stringify({
    h: hash,
    v: verdict,
    exp: Math.floor(now / 1000) + ROOM_TOKEN_TTL_SECONDS,
  })));
  const sig = base64UrlEncode(await hmacSign(secret, payload));
  return `${payload}.${sig}`;
}

export async function readRoomToken(env, token, hash, now = Date.now()) {
  const secret = signingSecret(env);
  const raw = String(token || '');
  if (!secret || !raw || !hash) return { ok: false };
  const parts = raw.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) return { ok: false };
  try {
    const expected = await hmacSign(secret, parts[0]);
    const given = base64UrlDecode(parts[1]);
    if (!timingSafeEqual(expected, given)) return { ok: false };
    const payload = JSON.parse(new TextDecoder().decode(base64UrlDecode(parts[0])));
    if (!payload || payload.h !== hash || payload.v !== 'ok') return { ok: false };
    if (!Number.isFinite(payload.exp) || payload.exp * 1000 <= now) return { ok: false };
    return { ok: true, cached: true };
  } catch {
    return { ok: false };
  }
}

export async function resolveRoomPhoto(env, room, token) {
  const hash = await photoHash(room.bytes);
  const cached = await readRoomToken(env, token, hash);
  if (cached.ok) return { ok: true, cached: true, hash };
  const checked = await classifyRoomPhoto(env, dataUrl(room.type, room.bytes));
  if (!checked.ok) return { ok: false, error: ROOM_PHOTO_ERROR, hash };
  const minted = await mintRoomToken(env, hash, 'ok');
  return { ok: true, cached: false, hash, token: minted, failedOpen: !!checked.failedOpen };
}

export async function classifyRoomPhoto(env, roomDataUrl, { timeoutMs = ROOM_CHECK_TIMEOUT_MS, fetchImpl = fetch } = {}) {
  const key = String(env?.OPENAI_API_KEY || '').trim();
  if (!key) return failOpen('missing_key');

  const base = String(env?.OPENAI_API_BASE || DEFAULT_OPENAI_BASE).replace(/\/+$/, '');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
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
    if (!res.ok) return failOpen('http', String(res.status));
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
      return { ok: false, error: ROOM_PHOTO_ERROR, reason: String(parsed.reason || '') };
    }
    return { ok: true };
  } catch (err) {
    if (err?.name === 'AbortError') return failOpen('timeout');
    return failOpen('error', err?.message || '');
  } finally {
    clearTimeout(timer);
  }
}
