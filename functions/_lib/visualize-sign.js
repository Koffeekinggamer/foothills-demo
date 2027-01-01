/** HMAC root and purpose-specific keys for the visualizer. Fail closed without VISUALIZER_TOKEN_SECRET. */

export function visualizerRootSecret(env) {
  return String(env?.VISUALIZER_TOKEN_SECRET || '').trim();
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

export async function visualizerPurposeSecret(env, purpose) {
  const root = visualizerRootSecret(env);
  if (!root || !purpose) return '';
  const bits = await hmacSign(root, `foothills-visualizer:${purpose}`);
  return [...bits].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function signUnlockId(env, id) {
  const secret = await visualizerPurposeSecret(env, 'unlock-cookie');
  if (!secret || !id) return '';
  const sig = bytesToBase64Url(await hmacSign(secret, `unlock:${id}`));
  return `${id}.${sig}`;
}

export async function readSignedUnlockId(env, value) {
  const secret = await visualizerPurposeSecret(env, 'unlock-cookie');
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

export async function signPreviewReceipt(env, networkKey, now = Date.now()) {
  const secret = await visualizerPurposeSecret(env, 'preview-receipt');
  if (!secret || !networkKey) return '';
  const payload = bytesToBase64Url(new TextEncoder().encode(JSON.stringify({
    n: networkKey,
    iat: Math.floor(now / 1000),
  })));
  const sig = bytesToBase64Url(await hmacSign(secret, payload));
  return `${payload}.${sig}`;
}

export async function readPreviewReceipt(env, token, networkKey, now = Date.now()) {
  const secret = await visualizerPurposeSecret(env, 'preview-receipt');
  const raw = String(token || '');
  if (!secret || !raw || !networkKey) return false;
  const parts = raw.split('.');
  if (parts.length !== 2) return false;
  try {
    const expected = await hmacSign(secret, parts[0]);
    const given = base64UrlDecode(parts[1]);
    if (!timingSafeEqual(expected, given)) return false;
    const payload = JSON.parse(new TextDecoder().decode(base64UrlDecode(parts[0])));
    if (!payload || payload.n !== networkKey) return false;
    if (!Number.isFinite(payload.iat) || payload.iat * 1000 > now + 60_000) return false;
    if (now - payload.iat * 1000 > 7 * 24 * 60 * 60 * 1000) return false;
    return true;
  } catch {
    return false;
  }
}

export function previewCookieHeader(token) {
  if (!token) return '';
  return `viz_preview=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${7 * 24 * 60 * 60}`;
}

export function readPreviewCookie(request) {
  const cookie = String(request?.headers?.get('cookie') || '');
  const match = cookie.match(/(?:^|;\s*)viz_preview=([^;]+)/);
  if (!match) return '';
  try { return decodeURIComponent(match[1].trim()); } catch { return match[1].trim(); }
}

export async function timingSafeEqualText(left, right) {
  const a = new TextEncoder().encode(String(left || ''));
  const b = new TextEncoder().encode(String(right || ''));
  const ha = new Uint8Array(await crypto.subtle.digest('SHA-256', a));
  const hb = new Uint8Array(await crypto.subtle.digest('SHA-256', b));
  return timingSafeEqual(ha, hb) && a.length === b.length;
}
