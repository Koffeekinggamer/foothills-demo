/** Which committed WebP a catalog <img> should request. Thumbs and cards never point at the 960 file. */

export function catalogSources({ file, width = 960, variant = 'full', hasThumb = false, hasCard = false }) {
  const full = String(file || '').replace(/^\//, '');
  const stem = full.replace(/\.webp$/i, '');
  const thumb = `${stem}-480.webp`;
  const card = `${stem}-320.webp`;

  if (variant === 'thumb') {
    return { src: hasThumb ? thumb : full, srcset: undefined, width: hasThumb ? 480 : width };
  }

  if (variant === 'card') {
    const parts = [];
    if (hasCard) parts.push(`${card} 320w`);
    if (hasThumb) parts.push(`${thumb} 480w`);
    if (!parts.length) return { src: full, srcset: undefined, width };
    return {
      src: hasCard ? card : thumb,
      srcset: parts.length > 1 ? parts.join(', ') : undefined,
      width: hasCard ? 320 : (hasThumb ? 480 : width),
    };
  }

  const parts = [];
  if (hasThumb && width > 480) parts.push(`${thumb} 480w`);
  if (width) parts.push(`${full} ${width}w`);
  return { src: full, srcset: parts.length > 1 ? parts.join(', ') : undefined, width };
}
