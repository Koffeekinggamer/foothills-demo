/** How a catalog or room photo sits in a 3/2 frame. White cutouts keep a small margin. */

/** Cover only when the photo is not a white cutout and is already close to 3/2. */
export function usesCover({ white = true, width = 0, height = 0 } = {}) {
  if (white) return false;
  const w = Number(width) || 0;
  const h = Number(height) || 0;
  if (w <= 0 || h <= 0) return false;
  const ratio = w / h;
  return ratio >= 1.3 && ratio <= 1.8;
}

export function frameForImage({ whiteBg = true, width = 0, height = 0 } = {}) {
  return usesCover({ white: whiteBg, width, height })
    ? { fit: 'cover', padding: '0', ratio: '3 / 2' }
    : { fit: 'contain', padding: '3%', ratio: '3 / 2' };
}

function isNearWhite(pixel) {
  const { r, g, b } = pixel;
  return r >= 242 && g >= 242 && b >= 242 && Math.max(r, g, b) - Math.min(r, g, b) <= 14;
}

/** True when at least seven of eight edge samples are near white. */
export function edgeIsWhite(pixels) {
  if (!pixels || pixels.length < 8) return false;
  const white = pixels.filter(isNearWhite).length;
  return white * 8 >= pixels.length * 7;
}
