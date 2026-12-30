/** Swappable image edit adapter. Default provider is the xAI multi image edit API. */

export const DEFAULT_XAI_BASE = 'https://api.x.ai';
export const DEFAULT_XAI_MODEL = 'grok-imagine-image-2.0';
export const PROVIDER_TIMEOUT_MS = 45_000;

const MISSING_KEY = 'Room previews are not available yet. Please call (864) 457-2400.';
const UPSTREAM = 'We could not generate that preview. Please try again, or call (864) 457-2400.';
const TIMEOUT = 'The preview took too long. Please try again.';

export function finishPrompt(finishLabel, note) {
  const finish = String(finishLabel || '').trim() || 'the wood and stain shown';
  const extra = String(note || '').trim();
  const lines = [
    'Place the solid hardwood dining table from <IMAGE_1> into the dining room shown in <IMAGE_0>.',
    'Keep the exact table shape, legs or base, and proportions from <IMAGE_1>.',
    `Finish the table in ${finish}.`,
    'Match the room lighting, shadows, and floor perspective.',
    'Keep the rest of the room as it is. Do not add extra tables.',
  ];
  if (extra) lines.push(`Shopper note: ${extra}`);
  return lines.join(' ');
}

export function buildEditPayload({ model, prompt, roomDataUrl, tableDataUrl }) {
  return {
    model,
    prompt,
    images: [
      { url: roomDataUrl },
      { url: tableDataUrl },
    ],
    response_format: 'b64_json',
    resolution: '1k',
  };
}

function bytesToBase64(bytes) {
  if (typeof Buffer !== 'undefined') return Buffer.from(bytes).toString('base64');
  let bin = '';
  const chunk = 8192;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

export function toDataUrl(type, bytes) {
  const mime = String(type || 'image/jpeg').split(';')[0].trim() || 'image/jpeg';
  return `data:${mime};base64,${bytesToBase64(bytes)}`;
}

function readB64(payload) {
  const row = payload?.data?.[0] || payload?.images?.[0] || payload;
  const raw = row?.b64_json || row?.b64 || payload?.b64_json || '';
  if (typeof raw === 'string' && raw.trim()) return raw.replace(/\s/g, '');
  return '';
}

export async function editRoomImage(env, input) {
  const key = String(env?.XAI_API_KEY || '').trim();
  if (!key) return { ok: false, status: 503, code: 'not_configured', error: MISSING_KEY };

  const base = String(env.XAI_API_BASE || DEFAULT_XAI_BASE).replace(/\/+$/, '');
  const model = String(env.XAI_IMAGE_MODEL || DEFAULT_XAI_MODEL).trim() || DEFAULT_XAI_MODEL;
  const prompt = finishPrompt(input.finishLabel, input.note);
  const payload = buildEditPayload({
    model,
    prompt,
    roomDataUrl: input.roomDataUrl,
    tableDataUrl: input.tableDataUrl,
  });

  const timeoutMs = Number(input.timeoutMs || PROVIDER_TIMEOUT_MS);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const fetchImpl = input.fetchImpl || fetch;

  try {
    const res = await fetchImpl(`${base}/v1/images/edits`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    if (!res.ok) return { ok: false, status: 502, code: 'upstream', error: UPSTREAM };
    let data;
    try { data = await res.json(); } catch { return { ok: false, status: 502, code: 'invalid_response', error: UPSTREAM }; }
    const b64 = readB64(data);
    if (!b64) return { ok: false, status: 502, code: 'invalid_response', error: UPSTREAM };
    return { ok: true, mime: 'image/jpeg', b64, prompt, payload };
  } catch (err) {
    if (err?.name === 'AbortError') return { ok: false, status: 504, code: 'timeout', error: TIMEOUT };
    return { ok: false, status: 502, code: 'upstream', error: UPSTREAM };
  } finally {
    clearTimeout(timer);
  }
}
