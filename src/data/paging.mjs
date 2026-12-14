/** How many products a collection page lists. Keeps the HTML small enough to stay fast. */
export const COLLECTION_PAGE_SIZE = 48;

export function collectionPageCount(count) {
  const n = Number(count) || 0;
  return Math.max(1, Math.ceil(n / COLLECTION_PAGE_SIZE));
}

export function collectionPagePath(handle, page = 1) {
  const n = Math.max(1, Number(page) || 1);
  return n <= 1 ? `/collections/${handle}` : `/collections/${handle}/page/${n}`;
}

export function collectionPageSlice(items, page = 1) {
  const n = Math.max(1, Number(page) || 1);
  const start = (n - 1) * COLLECTION_PAGE_SIZE;
  return items.slice(start, start + COLLECTION_PAGE_SIZE);
}
