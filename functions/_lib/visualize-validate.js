import { clip, honeypotTripped, isEmail } from './validate.js';
import { diningTable } from './dining-tables.js';
import { assertImageDimensions } from './visualize-image-size.js';
import { connectingIp } from './visualize-ip.js';
import { requireJsonOrigin } from './visualize-request.js';

export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
export const MAX_JSON_BYTES = 6 * 1024 * 1024;
export const TEAM_ORIGIN_ALLOWLIST = [
  'https://foothillsamishfurniture.com',
  'https://www.foothillsamishfurniture.com',
  'https://foothills-site.pages.dev',
];
export const MAX_NOTE = 240;
export const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export const WOOD_FINISHES = {
  'as-shown': "Keep table's shown wood & stain",
  'natural-walnut': 'Natural Walnut',
  'rustic-walnut': 'Rustic Walnut',
  'quarter-sawn-white-oak': 'Quarter-Sawn White Oak',
  'brown-maple': 'Brown Maple',
  cherry: 'Cherry',
  hickory: 'Hickory',
  oak: 'Oak',
  'spalted-maple': 'Spalted Maple',
  'rustic-reclaimed': 'Rustic / Reclaimed',
  'painted-two-tone': 'Painted / Two-Tone',
};

export const FINISH_SWATCH = {
  'natural-walnut': 'swatches/natural-walnut.webp',
  'rustic-walnut': 'swatches/rustic-walnut.webp',
  'quarter-sawn-white-oak': 'swatches/quarter-sawn-white-oak.webp',
  'brown-maple': 'swatches/brown-maple.webp',
  cherry: 'swatches/cherry.webp',
  hickory: 'swatches/hickory.webp',
  oak: 'swatches/oak.webp',
  'spalted-maple': 'swatches/spalted-maple.webp',
  'rustic-reclaimed': 'swatches/rustic-reclaimed.webp',
  'painted-two-tone': 'swatches/painted-two-tone.webp',
};

const TYPE_ERROR = 'Please choose a JPEG, PNG, or WebP image.';
const SIZE_ERROR = 'That photo is too large. Please choose an image under 4 MB.';

export function json(data, status, extraHeaders) {
  const headers = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
  if (extraHeaders && typeof extraHeaders === 'object') Object.assign(headers, extraHeaders);
  return new Response(JSON.stringify(data), { status, headers });
}

export function sameOrigin(request, env) {
  return requireJsonOrigin(request, env).ok;
}

function previewOriginAllowed(origin) {
  try {
    const url = new URL(origin);
    if (url.protocol !== 'https:') return false;
    return url.hostname === 'foothills-site.pages.dev' || url.hostname.endsWith('.foothills-site.pages.dev');
  } catch {
    return false;
  }
}

export function teamOriginAllowed(request) {
  const origin = String(request.headers.get('origin') || '').trim();
  if (!origin) return false;
  let requestOrigin = '';
  try { requestOrigin = new URL(request.url).origin; } catch { return false; }
  if (origin !== requestOrigin) return false;
  return TEAM_ORIGIN_ALLOWLIST.includes(origin) || previewOriginAllowed(origin);
}

export async function readJsonBody(request, maxBytes = MAX_JSON_BYTES) {
  const declared = Number(request.headers.get('content-length') || 0);
  if (declared > maxBytes) {
    return { error: 'That photo is too large. Please choose an image under 4 MB.', status: 413 };
  }
  const reader = request.body?.getReader?.();
  if (!reader) return { error: 'We could not read that request.', status: 400 };
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = value instanceof Uint8Array ? value : new Uint8Array(value);
      size += chunk.byteLength;
      if (size > maxBytes) {
        try { await reader.cancel(); } catch { /* already over the cap */ }
        return { error: 'That photo is too large. Please choose an image under 4 MB.', status: 413 };
      }
      chunks.push(chunk);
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

export function clientIp(request) {
  return connectingIp(request) || '';
}

export function utcDateKey(now = new Date()) {
  return now.toISOString().slice(0, 10);
}

export function finishLabel(id) {
  return WOOD_FINISHES[String(id || '')] || '';
}

export function parseHandle(value) {
  const handle = clip(value, 120).toLowerCase();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(handle)) return '';
  return diningTable(handle) ? handle : '';
}

function decodeBase64(data) {
  let declared = '';
  let raw = String(data || '').trim();
  const match = raw.match(/^data:([^;,]+)(?:;(base64))?,(.*)$/is);
  if (match) {
    declared = match[1].toLowerCase();
    if ((match[2] || '').toLowerCase() !== 'base64') return { error: TYPE_ERROR };
    raw = match[3].replace(/\s/g, '');
  } else {
    raw = raw.replace(/\s/g, '');
  }
  if (!raw) return { error: TYPE_ERROR };
  if (raw.length > Math.ceil(MAX_IMAGE_BYTES * 4 / 3) + 256) return { error: SIZE_ERROR };
  let bytes;
  try {
    const bin = atob(raw);
    bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  } catch {
    return { error: 'We could not read that photo. Please choose a JPEG, PNG, or WebP image.' };
  }
  return { declared, bytes, raw };
}

function sniffType(bytes) {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'image/png';
  if (bytes.length >= 12 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46
    && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return 'image/webp';
  return '';
}

export function parseImage(data, declaredType) {
  if (!data) return { error: 'Add a room photo to continue.' };
  const decoded = decodeBase64(data);
  if (decoded.error) return decoded;
  const type = sniffType(decoded.bytes);
  if (!IMAGE_TYPES.has(type)) return { error: TYPE_ERROR };
  if (decoded.bytes.length > MAX_IMAGE_BYTES) return { error: SIZE_ERROR };
  const dimensions = assertImageDimensions(decoded.bytes, type);
  if (dimensions.error) return { error: dimensions.error };
  return { type, bytes: decoded.bytes, b64: decoded.raw, width: dimensions.width, height: dimensions.height };
}

export function parseNote(value) {
  const note = clip(value, MAX_NOTE + 1);
  if (note.length > MAX_NOTE) return { error: 'Please keep the note under 240 characters.' };
  return { note };
}

export function parseLeadFields(body) {
  if (honeypotTripped(body)) return { honeypot: true };
  const name = clip(body?.name, 120);
  if (!name) return { error: 'Add your name so we know who to reply to.' };
  const email = isEmail(body?.email);
  if (!email) return { error: 'Enter a complete email address, like name@example.com.' };
  const phoneRaw = clip(body?.phone, 40);
  if (phoneRaw) {
    const digits = phoneRaw.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 15) return { error: 'Enter a phone number we can call, or leave it blank.' };
  }
  return { name, email, phone: phoneRaw };
}

export function bytesToBase64(bytes) {
  if (typeof Buffer !== 'undefined') return Buffer.from(bytes).toString('base64');
  let bin = '';
  const chunk = 8192;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

export function dataUrl(type, bytes) {
  return `data:${type};base64,${bytesToBase64(bytes)}`;
}
