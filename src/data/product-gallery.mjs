/** Photos a product page may show. Shared room and showroom shots stay off this list. */
export function productGallery(piece, { refreshed = false, refreshedAlt = '' } = {}) {
  if (refreshed) {
    return [{ kind: 'refreshed', name: piece.image, alt: refreshedAlt || piece.alt || piece.title, room: false }];
  }
  const shots = [];
  const add = (name, alt) => {
    if (!name || shots.some((shot) => shot.name === name)) return;
    shots.push({
      kind: String(name).startsWith('catalog/') ? 'catalog' : 'asset',
      name,
      alt: alt || piece.alt || piece.title,
      room: false,
    });
  };
  add(piece.image, piece.alt || piece.title);
  for (const extra of piece.images || []) {
    if (typeof extra === 'string') add(extra);
    else if (extra && extra.name) add(extra.name, extra.alt);
  }
  return shots;
}

/** A single photo does not need a thumbnail strip. */
export function showGalleryThumbs(shots) {
  return Array.isArray(shots) && shots.length > 1;
}
