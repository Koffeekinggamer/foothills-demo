/** Shared visualizer request checks: origin, JSON type, streaming body cap. */

export const PRODUCTION_ORIGINS = [
  'https://foothillsamishfurniture.com',
  'https://www.foothillsamishfurniture.com',
];

export const BODY_PHOTO_MAX = 6 * 1024 * 1024;
export const BODY_LEAD_MAX = 12 * 1024 * 1024;

export function requestHost(request) {
  try { return new URL(request.url).hostname.toLowerCase(); } catch { return ''; }
}

export function isPagesDevHost(host) {
  const value = String(host || '').toLowerCase();
  return value === 'pages.dev' || value.endsWith('.pages.dev');
}

export function allowedOrigins(env, request) {
  const origins = new Set(PRODUCTION_ORIGINS);
  const extra = String(env?.VISUALIZER_ALLOWED_ORIGINS || '').split(',').map((row) => row.trim()).filter(Boolean);
  for (const origin of extra) origins.add(origin);
  try {
    const url = new URL(request.url);
    if (isPagesDevHost(url.hostname) || url.hostname === 'localhost' || url.hostname === '127.0.0.1') {
      origins.add(url.origin);
    }
  } catch { /* ignore bad request URL */ }
  return origins;
}

export function requireJsonOrigin(request, env) {
  const type = String(request.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (type !== 'application/json') {
    return { ok: false, status: 415, error: 'Send this request as JSON.' };
  }
  const origin = String(request.headers.get('origin') || '').trim();
  if (!origin) return { ok: false, status: 403, error: 'Bad origin' };
  let parsed;
  try { parsed = new URL(origin); } catch { return { ok: false, status: 403, error: 'Bad origin' }; }
  const exact = `${parsed.protocol}//${parsed.host}`;
  if (!allowedOrigins(env, request).has(exact)) return { ok: false, status: 403, error: 'Bad origin' };
  return { ok: true, origin: exact };
}

export async function readJsonCapped(request, maxBytes, tooLargeError) {
  const declared = Number(request.headers.get('content-length') || 0);
  if (declared > maxBytes) return { error: tooLargeError, status: 413 };
  if (!request.body) return { error: 'We could not read that request.', status: 400 };
  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        try { await reader.cancel(); } catch { /* ignore */ }
        return { error: tooLargeError, status: 413 };
      }
      chunks.push(value);
    }
  } catch {
    return { error: 'We could not read that request.', status: 400 };
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    const body = JSON.parse(new TextDecoder().decode(bytes));
    if (!body || typeof body !== 'object') return { error: 'We could not read that request.', status: 400 };
    return { body };
  } catch {
    return { error: 'We could not read that request.', status: 400 };
  }
}
