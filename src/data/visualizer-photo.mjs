/** Client photo prep: orientation, long-edge resize, and JPEG fit under the 4 MB upload limit. */

export const MAX_LONG_EDGE = 2048;
export const FALLBACK_LONG_EDGE = 1600;
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
export const JPEG_QUALITY = 0.85;
export const ALLOWED_PHOTO_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']);

const TYPE_ERROR = 'Please choose a JPEG, PNG, WebP, or HEIC photo of your room.';
const SIZE_ERROR = 'That photo is too large. Please choose a smaller photo.';
const READ_ERROR = 'We could not read that photo. Please choose a JPEG, PNG, WebP, or HEIC image.';
const JPEG_QUALITIES = [0.85, 0.75, 0.65];

export function photoErrorMessage(kind) {
  if (kind === 'size') return SIZE_ERROR;
  if (kind === 'read') return READ_ERROR;
  return TYPE_ERROR;
}

export function isHeicPhoto(type, name = '') {
  const mime = String(type || '').toLowerCase();
  if (mime === 'image/heic' || mime === 'image/heif' || mime === 'image/heic-sequence' || mime === 'image/heif-sequence') return true;
  return /\.(heic|heif)$/i.test(String(name || ''));
}

export function isAllowedPhotoType(type, name = '') {
  const mime = String(type || '').toLowerCase();
  if (ALLOWED_PHOTO_TYPES.has(mime) || mime === 'image/heic-sequence' || mime === 'image/heif-sequence') return true;
  if (mime && mime !== 'application/octet-stream') return false;
  return /\.(jpe?g|png|webp|heic|heif)$/i.test(String(name || ''));
}

export function shouldLoadHeicConverter({ type, name, nativeDecoded } = {}) {
  return !nativeDecoded && isHeicPhoto(type, name);
}

function readUint16(view, offset, little) {
  return little ? view.getUint16(offset, true) : view.getUint16(offset, false);
}

function readUint32(view, offset, little) {
  return little ? view.getUint32(offset, true) : view.getUint32(offset, false);
}

/** JPEG EXIF Orientation tag. Missing or unreadable tags count as 1 (upright). */
export function readJpegOrientation(bytes) {
  const data = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || []);
  if (data.length < 4 || data[0] !== 0xff || data[1] !== 0xd8) return 1;
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  let offset = 2;
  while (offset + 4 <= data.length) {
    if (data[offset] !== 0xff) break;
    const marker = data[offset + 1];
    if (marker === 0xda || marker === 0xd9) break;
    const size = view.getUint16(offset + 2, false);
    if (size < 2 || offset + 2 + size > data.length) break;
    if (marker === 0xe1 && size >= 16) {
      const start = offset + 4;
      const isExif = data[start] === 0x45 && data[start + 1] === 0x78 && data[start + 2] === 0x69
        && data[start + 3] === 0x66 && data[start + 4] === 0x00 && data[start + 5] === 0x00;
      if (isExif) {
        const tiff = start + 6;
        if (tiff + 8 > data.length) return 1;
        const little = data[tiff] === 0x49 && data[tiff + 1] === 0x49;
        const big = data[tiff] === 0x4d && data[tiff + 1] === 0x4d;
        if (!little && !big) return 1;
        const ifd = tiff + readUint32(view, tiff + 4, little);
        if (ifd + 2 > data.length) return 1;
        const entries = readUint16(view, ifd, little);
        for (let i = 0; i < entries; i++) {
          const entry = ifd + 2 + i * 12;
          if (entry + 12 > data.length) break;
          const tag = readUint16(view, entry, little);
          if (tag !== 0x0112) continue;
          const value = readUint16(view, entry + 8, little);
          return value >= 1 && value <= 8 ? value : 1;
        }
      }
    }
    offset += 2 + size;
  }
  return 1;
}

/** JPEG stored pixel size from the first SOF marker. */
export function readJpegSize(bytes) {
  const data = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || []);
  if (data.length < 4 || data[0] !== 0xff || data[1] !== 0xd8) return null;
  let offset = 2;
  while (offset + 8 <= data.length) {
    if (data[offset] !== 0xff) break;
    const marker = data[offset + 1];
    if (marker === 0xda || marker === 0xd9) break;
    const size = (data[offset + 2] << 8) | data[offset + 3];
    if (size < 2 || offset + 2 + size > data.length) break;
    const sof = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
    if (sof && size >= 7) {
      const height = (data[offset + 5] << 8) | data[offset + 6];
      const width = (data[offset + 7] << 8) | data[offset + 8];
      if (width > 0 && height > 0) return { width, height };
    }
    offset += 2 + size;
  }
  return null;
}

/** Apply EXIF only when the decoded bitmap still matches the stored JPEG pixels. */
export function shouldApplyExif({ orientation, bitmapWidth, bitmapHeight, jpegWidth, jpegHeight } = {}) {
  const turn = Number(orientation) || 1;
  if (turn <= 1) return false;
  const storedW = Number(jpegWidth) || 0;
  const storedH = Number(jpegHeight) || 0;
  const bitW = Number(bitmapWidth) || 0;
  const bitH = Number(bitmapHeight) || 0;
  if (!storedW || !storedH || !bitW || !bitH) return true;
  const oriented = orientedSize(storedW, storedH, turn);
  const matchesStored = bitW === storedW && bitH === storedH;
  const matchesOriented = bitW === oriented.width && bitH === oriented.height;
  if (matchesOriented && !matchesStored) return false;
  return true;
}

export function orientedSize(width, height, orientation) {
  const w = Math.max(1, Math.round(Number(width) || 1));
  const h = Math.max(1, Math.round(Number(height) || 1));
  const turn = Number(orientation) || 1;
  if (turn >= 5 && turn <= 8) return { width: h, height: w };
  return { width: w, height: h };
}

export function fitLongEdge(width, height, maxEdge = MAX_LONG_EDGE) {
  const w = Math.max(1, Math.round(Number(width) || 1));
  const h = Math.max(1, Math.round(Number(height) || 1));
  const longest = Math.max(w, h);
  if (longest <= maxEdge) return { width: w, height: h };
  const scale = maxEdge / longest;
  return {
    width: Math.max(1, Math.round(w * scale)),
    height: Math.max(1, Math.round(h * scale)),
  };
}

export function orientationDrawParams(orientation, width, height) {
  const turn = Number(orientation) || 1;
  switch (turn) {
    case 2: return { translateX: width, translateY: 0, rotate: 0, scaleX: -1, scaleY: 1 };
    case 3: return { translateX: width, translateY: height, rotate: Math.PI, scaleX: 1, scaleY: 1 };
    case 4: return { translateX: 0, translateY: height, rotate: 0, scaleX: 1, scaleY: -1 };
    case 5: return { translateX: 0, translateY: 0, rotate: 0.5 * Math.PI, scaleX: 1, scaleY: -1 };
    case 6: return { translateX: height, translateY: 0, rotate: 0.5 * Math.PI, scaleX: 1, scaleY: 1 };
    case 7: return { translateX: height, translateY: width, rotate: 0.5 * Math.PI, scaleX: -1, scaleY: 1 };
    case 8: return { translateX: 0, translateY: width, rotate: -0.5 * Math.PI, scaleX: 1, scaleY: 1 };
    default: return { translateX: 0, translateY: 0, rotate: 0, scaleX: 1, scaleY: 1 };
  }
}

export function nextFitPass({ quality, bytes, width, height, limit = MAX_UPLOAD_BYTES } = {}) {
  const q = Number(quality) || JPEG_QUALITY;
  const size = Number(bytes) || 0;
  const w = Math.max(1, Math.round(Number(width) || 1));
  const h = Math.max(1, Math.round(Number(height) || 1));
  if (size <= limit) return { done: true, failed: false, quality: q, width: w, height: h };
  const index = JPEG_QUALITIES.findIndex((step) => Math.abs(step - q) < 0.001);
  if (index >= 0 && index < JPEG_QUALITIES.length - 1) {
    return { done: false, failed: false, quality: JPEG_QUALITIES[index + 1], width: w, height: h };
  }
  if (Math.max(w, h) > FALLBACK_LONG_EDGE) {
    const next = fitLongEdge(w, h, FALLBACK_LONG_EDGE);
    return { done: false, failed: false, quality: JPEG_QUALITIES[JPEG_QUALITIES.length - 1], width: next.width, height: next.height };
  }
  return { done: true, failed: true, quality: q, width: w, height: h };
}
