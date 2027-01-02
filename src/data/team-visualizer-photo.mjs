/** Team room photo prep: HEIC, EXIF, 2048px long edge, JPEG 0.85, under 4 MB. */

import {
  fitLongEdge,
  orientationDrawParams,
  orientedSize,
  readJpegOrientation,
  readJpegSize,
  shouldApplyExif,
} from './visualizer-photo.mjs';

export const TEAM_MAX_LONG_EDGE = 2048;
export const TEAM_JPEG_QUALITY = 0.85;
export const TEAM_MAX_BYTES = 4 * 1024 * 1024;
export const TEAM_MAX_SOURCE_BYTES = 20 * 1024 * 1024;
export const TEAM_ALLOWED_PHOTO_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
  'image/heic-sequence',
  'image/heif-sequence',
]);

const TYPE_ERROR = 'Please choose a JPEG, PNG, WebP, or HEIC photo of the room.';
const SIZE_ERROR = 'That photo is too large. Please choose a smaller image.';
const READ_ERROR = 'We could not read that photo. Please choose a JPEG, PNG, WebP, or HEIC image.';

export function teamPhotoErrorMessage(kind) {
  if (kind === 'size') return SIZE_ERROR;
  if (kind === 'read') return READ_ERROR;
  return TYPE_ERROR;
}

export function isHeicPhoto(type, name = '') {
  const mime = String(type || '').toLowerCase();
  if (mime === 'image/heic' || mime === 'image/heif' || mime === 'image/heic-sequence' || mime === 'image/heif-sequence') return true;
  return /\.(heic|heif)$/i.test(String(name || ''));
}

export function isAllowedTeamPhotoType(type, name = '') {
  const mime = String(type || '').toLowerCase();
  if (TEAM_ALLOWED_PHOTO_TYPES.has(mime)) return true;
  if (mime && mime !== 'application/octet-stream') return false;
  return /\.(jpe?g|png|webp|heic|heif)$/i.test(String(name || ''));
}

export function shouldLoadHeicConverter({ type, name, nativeDecoded } = {}) {
  return !nativeDecoded && isHeicPhoto(type, name);
}

export function nextTeamFitPass({ quality, bytes, width, height, target = TEAM_MAX_BYTES }) {
  const q = Number(quality) || TEAM_JPEG_QUALITY;
  const size = Number(bytes) || 0;
  const w = Math.max(1, Math.round(Number(width) || 1));
  const h = Math.max(1, Math.round(Number(height) || 1));
  if (size <= target) return { done: true, quality: q, width: w, height: h };
  if (q > 0.7) return { done: false, quality: Math.max(0.7, Math.round((q - 0.08) * 100) / 100), width: w, height: h };
  const next = fitLongEdge(w, h, Math.max(1280, Math.round(Math.max(w, h) * 0.85)));
  if (next.width === w && next.height === h) return { done: true, quality: q, width: w, height: h };
  return { done: false, quality: TEAM_JPEG_QUALITY, width: next.width, height: next.height };
}

export {
  fitLongEdge,
  orientationDrawParams,
  orientedSize,
  readJpegOrientation,
  readJpegSize,
  shouldApplyExif,
};
