/** Cheap vision check that the upload is a room photo before a paid render. */

import { DEFAULT_OPENAI_BASE } from './visualize-provider.js';

export const ROOM_PHOTO_ERROR = "Please upload a photo of the room where the table will go, with the floor visible. Photos of people can't be used.";
export const ROOM_CHECK_MODEL = 'gpt-6-luna';
export const ROOM_CHECK_TIMEOUT_MS = 8000;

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
