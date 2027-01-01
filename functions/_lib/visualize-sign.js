/** HMAC secret for the photo verdict token and the unlock cookie. */

export function visualizerSigningSecret(env) {
  const dedicated = String(env?.VISUALIZER_TOKEN_SECRET || '').trim();
  if (dedicated) return dedicated;
  return String(env?.OPENAI_API_KEY || '').trim();
}

function bytesToBase64Url(bytes) {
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

export async function hmacSign(secret, message) {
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

export function encodeBase64Url(bytes) {
  return bytesToBase64Url(bytes);
}

export function decodeBase64Url(text) {
  return base64UrlDecode(text);
}

export async function signUnlockId(env, id) {
  const secret = visualizerSigningSecret(env);
  if (!secret || !id) return '';
  const sig = bytesToBase64Url(await hmacSign(secret, `unlock:${id}`));
  return `${id}.${sig}`;
}

export async function readSignedUnlockId(env, value) {
  const secret = visualizerSigningSecret(env);
  const raw = String(value || '');
  const dot = raw.lastIndexOf('.');
  if (!secret || dot < 1) return '';
  const id = raw.slice(0, dot);
  const given = raw.slice(dot + 1);
  if (!id || !given) return '';
  try {
    const expected = bytesToBase64Url(await hmacSign(secret, `unlock:${id}`));
    const left = new TextEncoder().encode(expected);
    const right = new TextEncoder().encode(given);
    if (!timingSafeEqual(left, right)) return '';
    return id;
  } catch {
    return '';
  }
}
