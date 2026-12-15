/** Four dining tables for the home page, from the dining-tables collection.
 *  If one of the named tables is gone, the first four tables still in the collection are used. */
export const DINING_TABLE_HANDLES = [
  'almanzo-amish-extendable-top-reclaimed-wood-dining-table',
  'build-your-own-live-edge-table',
  'amish-reclaimed-barnwood-1869-solid-top-dining-table',
  'arts-crafts-pub-table',
];

export function featuredDiningTables(products, collectionProductHandles) {
  const allowed = new Set(collectionProductHandles);
  const picked = DINING_TABLE_HANDLES.filter((handle) => products[handle] && allowed.has(handle));
  const handles = picked.length === 4
    ? picked
    : collectionProductHandles.filter((handle) => products[handle]);
  return handles.slice(0, 4).map((handle) => products[handle]);
}
