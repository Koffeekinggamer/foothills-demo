/** Photos a product page may show. Shared room and showroom shots stay off this list. */
export function productGallery(piece, { refreshed = false, refreshedAlt = '' } = {}) {
  if (refreshed) {
    return [{ kind: 'refreshed', name: piece.image, alt: refreshedAlt || piece.alt || piece.title, room: false, roomScene: false }];
  }
  const shots = [];
  const add = (name, alt) => {
    if (!name || shots.some((shot) => shot.name === name)) return;
    shots.push({
      kind: String(name).startsWith('catalog/') ? 'catalog' : 'asset',
      name,
      alt: alt || piece.alt || piece.title,
      room: false,
      // Set by generated room photos once they join the gallery; reported as image_type "room_scene".
      roomScene: false,
    });
  };
  add(piece.image, piece.alt || piece.title);
  for (const extra of piece.images || []) {
    if (typeof extra === 'string') add(extra);
    else if (extra && extra.name) {
      add(extra.name, extra.alt);
      const added = shots[shots.length - 1];
      if (extra.roomScene && added && added.name === extra.name) added.roomScene = true;
    }
  }
  return shots;
}

/** A single photo does not need a thumbnail strip. */
export function showGalleryThumbs(shots) {
  return Array.isArray(shots) && shots.length > 1;
}
