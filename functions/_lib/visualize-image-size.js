/** Read JPEG, PNG, and WebP pixel size without decoding the image. */

export const MAX_LONG_EDGE = 2048;
export const DIMENSION_ERROR = 'Please choose a photo whose long side is 2048 pixels or smaller.';

function jpegSize(bytes) {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  let offset = 2;
  while (offset + 8 <= bytes.length) {
    if (bytes[offset] !== 0xff) break;
    const marker = bytes[offset + 1];
    if (marker === 0xda || marker === 0xd9) break;
    const size = (bytes[offset + 2] << 8) | bytes[offset + 3];
    if (size < 2 || offset + 2 + size > bytes.length) break;
    const sof = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
    if (sof && size >= 7) {
      const height = (bytes[offset + 5] << 8) | bytes[offset + 6];
      const width = (bytes[offset + 7] << 8) | bytes[offset + 8];
      if (width > 0 && height > 0) return { width, height };
    }
    offset += 2 + size;
  }
  return null;
}

function pngSize(bytes) {
  if (bytes.length < 24) return null;
  if (bytes[0] !== 0x89 || bytes[1] !== 0x50 || bytes[2] !== 0x4e || bytes[3] !== 0x47) return null;
  const width = (bytes[16] << 24) | (bytes[17] << 16) | (bytes[18] << 8) | bytes[19];
  const height = (bytes[20] << 24) | (bytes[21] << 16) | (bytes[22] << 8) | bytes[23];
  if (width > 0 && height > 0) return { width, height };
  return null;
}

function webpSize(bytes) {
  if (bytes.length < 30) return null;
  if (bytes[0] !== 0x52 || bytes[1] !== 0x49 || bytes[2] !== 0x46 || bytes[3] !== 0x46) return null;
  if (bytes[8] !== 0x57 || bytes[9] !== 0x45 || bytes[10] !== 0x42 || bytes[11] !== 0x50) return null;
  const tag = String.fromCharCode(bytes[12], bytes[13], bytes[14], bytes[15]);
  if (tag === 'VP8X' && bytes.length >= 30) {
    const width = 1 + (bytes[24] | (bytes[25] << 8) | (bytes[26] << 16));
    const height = 1 + (bytes[27] | (bytes[28] << 8) | (bytes[29] << 16));
    return { width, height };
  }
  if (tag === 'VP8 ' && bytes.length >= 30) {
    const width = bytes[26] | ((bytes[27] & 0x3f) << 8);
    const height = bytes[28] | ((bytes[29] & 0x3f) << 8);
    if (width > 0 && height > 0) return { width, height };
  }
  if (tag === 'VP8L' && bytes.length >= 25) {
    const bits = bytes[21] | (bytes[22] << 8) | (bytes[23] << 16) | (bytes[24] << 24);
    const width = (bits & 0x3fff) + 1;
    const height = ((bits >> 14) & 0x3fff) + 1;
    return { width, height };
  }
  return null;
}

export function readImageSize(bytes, type) {
  const data = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || []);
  if (type === 'image/jpeg') return jpegSize(data);
  if (type === 'image/png') return pngSize(data);
  if (type === 'image/webp') return webpSize(data);
  return jpegSize(data) || pngSize(data) || webpSize(data);
}

export function assertImageDimensions(bytes, type) {
  const size = readImageSize(bytes, type);
  if (!size) return { error: 'We could not read that photo. Please choose a JPEG, PNG, or WebP image.' };
  if (Math.max(size.width, size.height) > MAX_LONG_EDGE) return { error: DIMENSION_ERROR };
  return { ok: true, width: size.width, height: size.height };
}
