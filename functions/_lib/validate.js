const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PRODUCT_ORIGIN = 'https://foothillsamishfurniture.com';
const SITE_HOSTS = new Set(['foothillsamishfurniture.com', 'www.foothillsamishfurniture.com']);
const PHOTO_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/heic', 'image/heif']);
const PHOTO_EXT = /\.(jpe?g|png|webp|heic|heif)$/i;
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const PHOTO_TYPE_ERROR = 'Please choose a JPEG, PNG, WebP, or HEIC image.';
const PHOTO_SIZE_ERROR = 'That photo is too large. Please choose an image under 5 MB.';

export function clip(value, max) {
  return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
}

export function isEmail(value) {
  const email = clip(value, 200);
  return EMAIL.test(email) ? email : '';
}

export function honeypotTripped(body) {
  return clip(body?.company_website, 200) !== '';
}

/** Absolute product URL on the live site. Built from the handle so a posted link cannot replace it. */
export function canonicalProductUrl(handle) {
  const safe = String(handle || '').toLowerCase();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(safe)) return '';
  return `${PRODUCT_ORIGIN}/products/${safe}`;
}

/** A same-site https URL, or a root-relative path. Anything else is dropped. */
export function safePageUrl(value) {
  const raw = clip(value, 500);
  if (!raw) return '';
  let url;
  try {
    url = raw.startsWith('/') && !raw.startsWith('//') ? new URL(raw, PRODUCT_ORIGIN) : new URL(raw);
  } catch {
    return '';
  }
  if (url.protocol !== 'https:') return '';
  if (url.username || url.password) return '';
  if (!SITE_HOSTS.has(url.hostname.toLowerCase())) return '';
  url.hostname = 'foothillsamishfurniture.com';
  return url.toString();
}

function phone(value) {
  const raw = clip(value, 40);
  if (!raw) return { ok: true, phone: '' };
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) return { ok: false, error: 'Enter a phone number we can call, or leave it blank.' };
  return { ok: true, phone: raw };
}

/**
 * @param {'contact'|'inquiry'|'testimonial'|'newsletter'} kind
 * @param {Record<string, string>} body
 */
export function validate(kind, body) {
  const email = isEmail(body?.email);
  if (!email) return { ok: false, error: 'Enter a complete email address, like name@example.com.' };
  if (kind === 'newsletter') return { ok: true, value: { email } };

  const named = clip(body?.name, 120);
  const message = clip(body?.message, 5000);
  if (!message) return { ok: false, error: 'Add a message so we know how to help.' };
  const ph = phone(body?.phone);
  if (!ph.ok) return ph;

  const value = { email, name: named, phone: ph.phone, message };
  if (kind === 'inquiry') {
    value.productTitle = clip(body?.product_title, 200);
    value.productHandle = clip(body?.product_handle, 120).replace(/[^a-z0-9-]/gi, '');
    value.pageUrl = canonicalProductUrl(value.productHandle) || safePageUrl(body?.page_url);
    value.formId = 'contact_form';
  } else if (kind === 'testimonial') {
    const photo = clip(body?.photo, 500);
    if (photo && !/^https?:\/\//i.test(photo)) return { ok: false, error: 'Photo link should start with https://.' };
    value.photo = photo;
    value.formId = 'testimonial';
  } else {
    value.formId = 'contact-us-page';
  }
  return { ok: true, value };
}

/** Empty file is allowed (photo is optional). A bad type or anything over 5 MB is not. */
export function photoFileError(file) {
  const size = Number(file?.size || 0);
  if (!size) return '';
  const type = String(file?.type || '').toLowerCase().split(';')[0].trim();
  const name = String(file?.name || '');
  const typeOk = PHOTO_TYPES.has(type) || (!type && PHOTO_EXT.test(name)) || (type === 'application/octet-stream' && PHOTO_EXT.test(name));
  if (!typeOk) return PHOTO_TYPE_ERROR;
  if (size > MAX_PHOTO_BYTES) return PHOTO_SIZE_ERROR;
  return '';
}

export function safePhotoName(name, type) {
  const base = String(name || '').split(/[/\\]/).pop().replace(/[^\w.\-]+/g, '-').replace(/^-+/, '').replace(/^\.+/, '').slice(0, 80);
  if (base && PHOTO_EXT.test(base)) return base;
  const ext = { 'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/heic': 'heic', 'image/heif': 'heif' }[String(type || '').toLowerCase()] || 'jpg';
  return `review-photo.${ext}`;
}

/** Decode a base64 or data-URL photo. Returns { name, type, bytes } or { error } or null when absent. */
export function photoFromBase64(name, type, data) {
  if (!data) return null;
  let declared = String(type || '').toLowerCase().split(';')[0].trim();
  let raw = String(data).trim();
  const match = raw.match(/^data:([^;,]+)(?:;(base64))?,(.*)$/is);
  if (match) {
    declared = declared || match[1].toLowerCase();
    if ((match[2] || '').toLowerCase() !== 'base64') return { error: PHOTO_TYPE_ERROR };
    raw = match[3].replace(/\s/g, '');
  } else {
    raw = raw.replace(/\s/g, '');
  }
  if (raw.length > Math.ceil(MAX_PHOTO_BYTES * 4 / 3) + 256) return { error: PHOTO_SIZE_ERROR };
  let bytes;
  try {
    const bin = atob(raw);
    bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  } catch {
    return { error: 'We could not read that photo. Please choose a JPEG, PNG, WebP, or HEIC image.' };
  }
  const error = photoFileError({ size: bytes.length, type: declared, name });
  if (error) return { error };
  return { name: safePhotoName(name, declared), type: declared || 'image/jpeg', bytes };
}
