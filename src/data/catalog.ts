import cat from './catalog.json';
import { claimsAmish } from './origin.mjs';
import { normalizeCatalogText } from './visualizer.mjs';

export interface Piece {
  handle: string; title: string; vendor: string; rooms: string[]; wood: string; collection: string | null; dims: string | null;
  paras: string[]; tags: string[]; image: string; created: string;
  type?: string; bullets?: string[]; primary?: string;
  alt?: string; alt_source?: string; image_w?: number; image_h?: number; thumb?: boolean;
  body_html?: string;
}
export interface Coll {
  handle: string; title: string; label: string; parent: string | null; total: number; description: string;
  products: string[]; children?: string[];
}

function normalizePiece(piece: Piece): Piece {
  return {
    ...piece,
    title: normalizeCatalogText(piece.title),
    alt: piece.alt ? normalizeCatalogText(piece.alt) : piece.alt,
  };
}

export const PRODUCTS: Record<string, Piece> = Object.fromEntries(
  Object.entries(cat.products as Record<string, Piece>).map(([handle, piece]) => [handle, normalizePiece(piece)]),
);
export const COLLECTIONS: Record<string, Coll> = cat.collections as Record<string, Coll>;
export const TREE = cat.tree as [string, string, string[]][];
export const ROOMS = TREE.map(([h, label, subs]) => ({ handle: h, label, subs: subs.map((s) => COLLECTIONS[s]) }));

export const items = (handle: string): Piece[] => {
  const c = COLLECTIONS[handle];
  if (!c) return [];
  return c.products.map((h) => PRODUCTS[h]).filter(Boolean);
};
export const parentOf = (c: Coll): Coll | null => (c.parent ? COLLECTIONS[c.parent] : null);

const ORPHAN: Coll = { handle: '', title: 'Furniture', label: 'Furniture', parent: null, total: 0, description: '', products: [] };
/** The collection a product page belongs to (for breadcrumbs and related pieces). */
export const homeOf = (p: Piece): Coll => (p.primary && COLLECTIONS[p.primary]) || ORPHAN;

export const COLLECTION = { handle: 'dining-benches', title: 'Amish Dining Benches',
  lede: 'Solid hardwood dining benches built to match your table: trestle, storage and reclaimed barnwood styles, made to order by Amish workshops.' };

const LABELS: Record<string, string> = { 'Your choice': 'Choice of wood', Upholstered: 'Fabric or leather' };
export const woodLabel = (w: string) => LABELS[w] ?? w;

/** Vendor, title, tags, and the published description. A collection label alone is not enough. */
export function pieceClaimsAmish(p: Piece): boolean {
  return claimsAmish([p.vendor, p.title, ...(p.tags || []), ...(p.paras || []), ...(p.bullets || [])]);
}
