import { claimsAmish } from '../src/data/origin.mjs';

export { claimsAmish };

/** Live mega menu. Parent handle, short label, child handles in menu order. */
export const TREE = [
  ['amish-dining-room-furniture', 'Dining', ['dining-sets', 'dining-benches', 'buffets', 'dining-chairs', 'hutches', 'islands', 'reclaimed-wood-dining-furniture', 'dining-tables', 'wine-cabinets']],
  ['amish-bedroom-furniture', 'Bedroom', ['bedroom-sets', 'bedroom-accent-furniture', 'bedroom-armoires-wardrobes', 'beds', 'chest-of-drawers', 'dressers', 'mattresses', 'nightstands']],
  ['living-room-furniture', 'Living', ['living-room-collections', 'living-room-chairs-recliners', 'chests-trunks', 'curio-cabinets', 'entertainment-centers', 'living-room-accent-furniture', 'occasional-tables', 'ottomans', 'rockers-gliders', 'sofas-loveseats', 'tv-stands-media-consoles']],
  ['amish-office-furniture', 'Office', ['office-furniture-collections', 'bookcases-book-cabinets', 'office-chairs', 'credenzas', 'desks', 'file-cabinets', 'office-hutches', 'office-tables']],
  ['amish-outdoor-furniture', 'Outdoor', ['poly-outdoor-benches', 'poly-outdoor-chairs', 'poly-outdoor-rockers-gliders', 'poly-outdoor-swings', 'poly-outdoor-tables', 'poly-outdoor-furniture-accessories']],
];

export const LABEL = {
  'dining-sets': 'Dining Collections', 'dining-benches': 'Benches', 'buffets': 'Buffets & Sideboards', 'dining-chairs': 'Chairs & Stools', 'hutches': 'Hutches & Cupboards', 'islands': 'Islands', 'reclaimed-wood-dining-furniture': 'Reclaimed Wood', 'dining-tables': 'Tables & Pub Tables', 'wine-cabinets': 'Wine Cabinets',
  'bedroom-sets': 'Bedroom Collections', 'bedroom-accent-furniture': 'Accents', 'bedroom-armoires-wardrobes': 'Armoires & Wardrobes', 'beds': 'Beds', 'chest-of-drawers': 'Chests & Bureaus', 'dressers': 'Dressers', 'mattresses': 'Mattresses', 'nightstands': 'Nightstands & Bedside Tables',
  'living-room-collections': 'Living Room Collections', 'living-room-chairs-recliners': 'Chairs & Recliners', 'chests-trunks': 'Chests & Trunks', 'curio-cabinets': 'Curio Cabinets', 'entertainment-centers': 'Entertainment Centers', 'living-room-accent-furniture': 'Living Room Accents', 'occasional-tables': 'Occasional Tables', 'ottomans': 'Ottomans', 'rockers-gliders': 'Rockers & Gliders', 'sofas-loveseats': 'Couches & Loveseats', 'tv-stands-media-consoles': 'TV Stands & Media Consoles',
  'office-furniture-collections': 'Office Collections', 'bookcases-book-cabinets': 'Bookcases & Book Cabinets', 'office-chairs': 'Chairs', 'credenzas': 'Credenzas', 'desks': 'Desks', 'file-cabinets': 'File Cabinets', 'office-hutches': 'Hutches', 'office-tables': 'Tables',
  'poly-outdoor-benches': 'Benches', 'poly-outdoor-chairs': 'Chairs', 'poly-outdoor-rockers-gliders': 'Rockers & Gliders', 'poly-outdoor-swings': 'Swings', 'poly-outdoor-tables': 'Tables', 'poly-outdoor-furniture-accessories': 'Outdoor Accessories',
  'amish-hardwood-furniture': 'Hardwood', 'smith-brothers-upholstery': 'Smith Brothers', 'amish-upholstery': 'Upholstery', 'mckinley-upholstery': 'McKinley',
};

const SPECIES = ['Quarter Sawn White Oak', 'Rustic Quarter Sawn White Oak', 'Reclaimed Barnwood', 'Reclaimed Wood', 'Rustic Brown Maple', 'Brown Maple', 'Rustic Cherry', 'Cherry', 'Rustic Hickory', 'Hickory', 'Red Oak', 'White Oak', 'Hard Maple', 'Wormy Maple', 'Elm', 'Walnut', 'Ash', 'Sap Cherry', 'Oak', 'Maple'];
const ROOM_TAGS = { 'Dining Room': 'Dining room', Bedroom: 'Bedroom', 'Living Room': 'Living room', Office: 'Office', 'Home Office': 'Office', Outdoor: 'Outdoor', Kitchen: 'Kitchen', Entryway: 'Entryway' };
const DIM = /(\d+(\.\d+)?\s*["”″]\s*(W|D|H|x|L\b|Long|Wide|Deep|High))|^\s*(dimensions|sizes?|overall)\b/i;
const SKIP_WOOD = new Set(['', 'your choice', 'upholstered', 'mattress']);
const DASH = /[\u2012\u2013\u2014\u2015-]/g;
const ALT_CAP = 125;

export function isAppointmentHandle(handle) {
  return handle === 'appointment' || /-appointment$/.test(handle || '');
}

export function tagList(tags) {
  if (Array.isArray(tags)) return tags.map((t) => String(t).trim()).filter(Boolean);
  if (typeof tags === 'string') return tags.split(',').map((t) => t.trim()).filter(Boolean);
  return [];
}

export function plainText(s) {
  return String(s || '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#39;|&rsquo;|&lsquo;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parasOf(body) {
  const html = body || '';
  let paras = [...html.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)].map((m) => plainText(m[1])).filter((x) => x.length > 2);
  const bullets = [...html.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)].map((m) => plainText(m[1])).filter(Boolean);
  if (!paras.length && !bullets.length && plainText(html)) paras = [plainText(html)];
  return { paras, bullets };
}

export function woodOf(product, bodyText) {
  const tags = tagList(product.tags);
  const type = String(product.product_type || product.type || '').toLowerCase();
  const title = String(product.title || '');
  if (tags.some((t) => t.toLowerCase().includes('poly')) || type.includes('poly') || title.toLowerCase().includes('poly')) return 'Poly lumber';
  const m = bodyText.match(/(?:pictured|shown)\s+(?:here\s+)?in\s+([^.;:]+)/i);
  if (m) {
    const seg = m[1];
    for (const s of SPECIES) {
      if (seg.toLowerCase().includes(s.toLowerCase())) return s === 'Reclaimed Wood' ? 'Reclaimed Barnwood' : s;
    }
  }
  if (tags.includes('Reclaimed Wood') || title.toLowerCase().includes('reclaimed')) return 'Reclaimed Barnwood';
  const vendor = product.vendor || '';
  if (['Smith Brothers', 'McKinley Leather', 'McKinley Upholstery', 'McKinley'].includes(vendor) || ['sofa', 'sectional', 'recliner', 'loveseat', 'ottoman', 'upholster'].some((x) => type.includes(x))) return 'Upholstered';
  if (type.includes('mattress')) return 'Mattress';
  return 'Your choice';
}

function roomsOf(product, fallback) {
  const rooms = [];
  for (const t of tagList(product.tags)) {
    const label = ROOM_TAGS[t];
    if (label && !rooms.includes(label)) rooms.push(label);
  }
  if (rooms.length) return rooms;
  return fallback ? [fallback] : [];
}

function imageStem(name) {
  return String(name || '').split('/').pop().replace(/\.(jpe?g|png|gif|webp|avif)$/i, '').toLowerCase();
}

/** Shopify alt we should ignore: empty, a filename, the handle, or a generic label. */
export function isMeaningfulAlt(alt, product) {
  const a = plainText(alt);
  if (!a) return false;
  if (/^(image|img|photo|picture|pic|thumbnail|untitled)$/i.test(a)) return false;
  if (/\.(jpe?g|png|gif|webp|avif)$/i.test(a)) return false;
  const stem = imageStem(a);
  const handle = String(product.handle || '').toLowerCase();
  if (stem && (stem === handle || stem === imageStem(product.imageName))) return false;
  if (!/[a-z]/i.test(a)) return false;
  if (!/\s/.test(a) && /[_-]/.test(a)) return false;
  return true;
}

function capAlt(text) {
  const t = plainText(text);
  if (t.length <= ALT_CAP) return t;
  const cut = t.slice(0, ALT_CAP);
  const sp = cut.lastIndexOf(' ');
  return (sp > 80 ? cut.slice(0, sp) : cut).trim();
}

function stripImageOf(text) {
  return plainText(text).replace(/^(image|photo|picture)\s+of\s+/i, '');
}

function usableWood(wood, title) {
  const w = plainText(wood);
  if (!w || SKIP_WOOD.has(w.toLowerCase())) return '';
  if (title.toLowerCase().includes(w.toLowerCase())) return '';
  return w;
}

function materialFromTags(product, title) {
  const tags = tagList(product.tags).map((t) => t.toLowerCase());
  const leather = tags.includes('leather');
  const fabric = tags.includes('fabric');
  let phrase = '';
  if (leather && fabric) phrase = 'fabric or leather';
  else if (leather) phrase = 'leather';
  else if (fabric) phrase = 'fabric';
  if (!phrase || title.toLowerCase().includes(phrase)) return '';
  return phrase;
}

function picturedPhrase(product) {
  const text = [...(product.paras || []), ...(product.bullets || [])].join(' ');
  const m = text.match(/(?:pictured|shown)\s+(?:here\s+)?in\s+([^.;:]{3,80})/i);
  return m ? plainText(m[1]) : '';
}

function finishPhrase(product, wood) {
  const pictured = picturedPhrase(product);
  if (!pictured) return '';
  let rest = pictured;
  if (wood && pictured.toLowerCase().includes(wood.toLowerCase())) {
    const idx = pictured.toLowerCase().indexOf(wood.toLowerCase());
    rest = pictured.slice(idx + wood.length).replace(/^[\s,]+/, '').replace(/^with\s+/i, '');
  } else if (wood) {
    return '';
  }
  rest = plainText(rest);
  if (!rest || /^(stain|finish|colou?r|wood)$/i.test(rest)) return '';
  if (rest.length > 40) return '';
  return rest;
}

function viewPhrase(product) {
  const hay = `${imageStem(product.imageName)} ${plainText(product.rawAlt)}`.toLowerCase();
  const views = [['front', 'front view'], ['side', 'side view'], ['back', 'back view'], ['detail', 'detail view'], ['overhead', 'overhead view'], ['profile', 'profile view']];
  for (const [token, phrase] of views) {
    const re = new RegExp(`(?:^|[^a-z])${token}(?:[^a-z]|$)`);
    if (re.test(hay)) return phrase;
  }
  return '';
}

export function generateAlt(product) {
  const title = plainText(product.title) || 'Furniture';
  const wood = usableWood(product.wood, title);
  const finish = finishPhrase(product, wood || plainText(product.wood));
  const material = wood ? '' : materialFromTags(product, title);
  const extra = wood || material;
  let out = title;
  if (extra && finish) out = `${title} in ${extra} with ${finish}`;
  else if (extra) out = `${title} in ${extra}`;
  else if (finish) out = `${title} in ${finish}`;
  const view = viewPhrase(product);
  if (view && !out.toLowerCase().includes(view)) out = `${out}, ${view}`;
  out = stripImageOf(out.replace(DASH, ' '));
  return capAlt(out);
}

export function chooseAlt(rawAlt, product) {
  const cleaned = stripImageOf(rawAlt || '');
  if (isMeaningfulAlt(cleaned, { ...product, rawAlt })) {
    return { alt: capAlt(cleaned), source: 'shopify' };
  }
  return { alt: generateAlt({ ...product, rawAlt: rawAlt || '' }), source: 'generated' };
}

function parentMap(tree) {
  const parent = new Map();
  const children = new Map();
  for (const [room, , subs] of tree) {
    children.set(room, subs);
    for (const s of subs) parent.set(s, room);
  }
  return { parent, children };
}

function roomFallback(handle, tree) {
  for (const [room, label, subs] of tree) {
    if (handle === room || subs.includes(handle)) {
      const named = { Dining: 'Dining room', Bedroom: 'Bedroom', Living: 'Living room', Office: 'Office', Outdoor: 'Outdoor' };
      return named[label] || '';
    }
  }
  return '';
}

export function shapeProduct(raw, primary, tree = TREE) {
  const handle = raw.handle;
  const { paras, bullets } = parasOf(raw.body_html);
  const bodyText = plainText(raw.body_html);
  const tags = tagList(raw.tags);
  const wood = woodOf(raw, bodyText);
  const dims = [...paras, ...bullets].find((x) => DIM.test(x) && x.length < 400) || null;
  const coll = tags.find((t) => t.endsWith(' Collection')) || null;
  const image = raw.images && raw.images[0];
  const imageName = image ? String(image.src || '').split('?')[0].split('/').pop() : '';
  const draft = {
    handle,
    title: plainText(raw.title),
    vendor: plainText(raw.vendor),
    type: plainText(raw.product_type || ''),
    wood,
    tags,
    paras: paras.slice(0, 8),
    bullets: bullets.slice(0, 15),
    imageName,
    rawAlt: image && image.alt,
  };
  const alt = image ? chooseAlt(image.alt, draft) : { alt: '', source: '' };
  const created = String(raw.created_at || raw.published_at || '').slice(0, 10);
  return {
    handle,
    title: draft.title,
    vendor: draft.vendor,
    type: draft.type,
    rooms: roomsOf(raw, roomFallback(primary, tree)),
    wood,
    collection: coll,
    dims,
    paras: draft.paras,
    bullets: draft.bullets,
    tags,
    image: image ? `catalog/${handle}.webp` : '',
    created,
    primary: primary || '',
    alt: alt.alt,
    alt_source: image ? alt.source : '',
  };
}

function choosePrimary(handle, membership, info) {
  const rows = membership.get(handle) || [];
  if (!rows.length) return '';
  const leaves = rows.filter((h) => info.get(h) && info.get(h).parent);
  const pool = (leaves.length ? leaves : rows).slice();
  pool.sort((a, b) => info.get(a).count - info.get(b).count || a.localeCompare(b));
  return pool[0];
}

/**
 * @param {{ products: object[], collections: object[], membership: Record<string, string[]>, tree?: typeof TREE, labels?: Record<string, string> }} input
 */
export function shapeCatalog(input) {
  const tree = input.tree || TREE;
  const labels = { ...LABEL, ...(input.labels || {}) };
  const { parent, children } = parentMap(tree);
  const roomLabel = new Map(tree.map(([h, label]) => [h, label]));
  const skipped = [];
  const rawByHandle = new Map();
  for (const raw of input.products || []) {
    if (!raw || !raw.handle || !raw.published_at && raw.published_at !== undefined && raw.published_at === null) {
      if (raw && raw.handle) skipped.push({ handle: raw.handle, reason: 'unpublished' });
      continue;
    }
    if (isAppointmentHandle(raw.handle)) {
      skipped.push({ handle: raw.handle, reason: 'appointment redirect' });
      continue;
    }
    rawByHandle.set(raw.handle, raw);
  }
  for (const [collHandle, handles] of Object.entries(input.membership || {})) {
    if (isAppointmentHandle(collHandle)) continue;
    for (const h of handles) {
      if (isAppointmentHandle(h)) {
        if (!skipped.some((s) => s.handle === h)) skipped.push({ handle: h, reason: 'appointment redirect' });
        continue;
      }
      if (!rawByHandle.has(h)) {
        const fromList = (input.collectionProducts || {})[collHandle] || [];
        const raw = fromList.find((p) => p.handle === h);
        if (raw) rawByHandle.set(h, raw);
      }
    }
  }

  const info = new Map();
  const collections = {};
  const collMeta = new Map((input.collections || []).map((c) => [c.handle, c]));
  const gaps = [];

  function addCollection(handle) {
    if (isAppointmentHandle(handle) || collections[handle]) return;
    const meta = collMeta.get(handle) || { handle, title: handle, description: '', products_count: 0 };
    const members = (input.membership && input.membership[handle]) || [];
    const products = [];
    const seen = new Set();
    for (const h of members) {
      if (isAppointmentHandle(h) || seen.has(h) || !rawByHandle.has(h)) continue;
      seen.add(h);
      products.push(h);
    }
    const shopifyCount = Number(meta.products_count || 0);
    if (shopifyCount && products.length !== shopifyCount) {
      gaps.push({ handle, shopify_count: shopifyCount, fetched: products.length });
    }
    const p = parent.get(handle) || null;
    collections[handle] = {
      handle,
      title: plainText(meta.title) || handle,
      label: labels[handle] || roomLabel.get(handle) || plainText(meta.title) || handle,
      parent: p,
      total: products.length,
      description: meta.description || '',
      products,
      ...(children.has(handle) ? { children: children.get(handle) } : {}),
    };
    info.set(handle, { parent: p, count: products.length });
  }

  for (const [room, , subs] of tree) {
    for (const s of subs) addCollection(s);
    addCollection(room);
  }
  for (const c of input.collections || []) addCollection(c.handle);

  const membership = new Map();
  for (const c of Object.values(collections)) {
    for (const h of c.products) {
      if (!membership.has(h)) membership.set(h, []);
      membership.get(h).push(c.handle);
    }
  }

  const products = {};
  let altShopify = 0;
  let altGenerated = 0;
  let missingImages = 0;
  for (const [handle, raw] of rawByHandle) {
    const primary = choosePrimary(handle, membership, info);
    const piece = shapeProduct(raw, primary, tree);
    if (!piece.image) missingImages += 1;
    else if (piece.alt_source === 'shopify') altShopify += 1;
    else altGenerated += 1;
    products[handle] = piece;
  }

  return {
    tree,
    collections,
    products,
    stats: {
      alt_shopify: altShopify,
      alt_generated: altGenerated,
      images_missing: missingImages,
      excluded: skipped,
      gaps,
    },
  };
}

export function unmatchedCatalogPaths(livePaths, sitePaths, existingRedirects) {
  const site = new Set(sitePaths);
  const redirected = new Set(existingRedirects);
  const rows = [];
  for (const path of livePaths) {
    if (!path.startsWith('/products/') && !path.startsWith('/collections/')) continue;
    if (path.includes('*') || path.includes(':')) continue;
    if (site.has(path) || redirected.has(path)) continue;
    const handle = path.split('/').pop() || '';
    let dest = '/collections';
    if (path.includes('cabinetry-appointment')) dest = '/pages/book#cabinetry';
    else if (isAppointmentHandle(handle)) dest = '/pages/book';
    rows.push({ path, dest, note: 'Live URL had no matching page in the catalog snapshot' });
  }
  return rows;
}

export function mergeRedirectBlock(text, rows) {
  const begin = '# BEGIN catalog-unmatched';
  const end = '# END catalog-unmatched';
  const lines = [begin];
  if (!rows.length) lines.push('# No live product or collection URL was missing from this snapshot.');
  for (const r of rows) {
    if (r.note) lines.push(`# ${r.note}`);
    lines.push(`${r.path}  ${r.dest}  301`);
  }
  lines.push(end);
  const block = lines.join('\n');
  if (text.includes(begin) && text.includes(end)) {
    return text.replace(new RegExp(`${begin}[\\s\\S]*?${end}`), block);
  }
  const trimmed = text.endsWith('\n') ? text : `${text}\n`;
  return `${trimmed}${block}\n`;
}
