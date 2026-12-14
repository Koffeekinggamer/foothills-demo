/** How a catalog or room photo sits in a 3/2 frame. White cutouts keep a small margin. */

export function frameForImage({ whiteBg = true } = {}) {
  return whiteBg
    ? { fit: 'contain', padding: '3%', ratio: '3 / 2' }
    : { fit: 'cover', padding: '0', ratio: '3 / 2' };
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
