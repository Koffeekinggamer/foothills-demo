import { DINING_TABLE_HANDLES } from './featured-dining.mjs';
import { speciesFinishIds } from './table-species.mjs';

export const KEEP_FINISH_ID = 'as-shown';

/** Insert a missing space before a glued Amish token, as in WestinAmish. */
export function normalizeCatalogText(value) {
  return String(value || '').replace(/([A-Za-z0-9])Amish\b/g, '$1 Amish').replace(/\s+/g, ' ').trim();
}

/** Card, summary, and result name: normalized title without a leading Amish prefix. */
export function visualizerDisplayName(title) {
  return normalizeCatalogText(title).replace(/^Amish\s+/i, '').trim();
}

/** Photo alt for the picker: drop SKU, Dimensions, and with Top fragments. */
export function visualizerAlt(alt, title) {
  const text = normalizeCatalogText(alt || title || '')
    .replace(/\bSKU\b/gi, ' ')
    .replace(/\bDimensions\b/gi, ' ')
    .replace(/\bwith Top\b/gi, ' ')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+,/g, ',')
    .replace(/[,\s]+$/g, '')
    .trim();
  return text || visualizerDisplayName(title);
}

export const WOOD_FINISHES = [
  { id: 'as-shown', label: "Keep table's shown wood & stain" },
  { id: 'natural-walnut', label: 'Natural Walnut' },
  { id: 'rustic-walnut', label: 'Rustic Walnut' },
  { id: 'quarter-sawn-white-oak', label: 'Quarter-Sawn White Oak' },
  { id: 'brown-maple', label: 'Brown Maple' },
  { id: 'cherry', label: 'Cherry' },
  { id: 'hickory', label: 'Hickory' },
  { id: 'oak', label: 'Oak' },
  { id: 'spalted-maple', label: 'Spalted Maple' },
  { id: 'rustic-reclaimed', label: 'Rustic / Reclaimed' },
  { id: 'painted-two-tone', label: 'Painted / Two-Tone' },
];

export const FINISH_DETAILS = {
  'natural-walnut': {
    color: 'medium golden brown natural walnut, about #754c29, from the PCL Natural walnut chip, never pale oak, maple, or cherry red',
    grain: 'straight walnut grain with a medium texture and moderate natural luster',
    character: 'American walnut under a clear natural coat, with the even grain of select walnut',
  },
  'rustic-walnut': {
    color: 'medium brown rustic walnut, about #4f2a13, with lighter sapwood and darker heartwood, never pale oak or cherry red',
    grain: 'walnut grain with mineral streaks, knots, and natural character',
    character: 'rustic American walnut under a clear natural coat, with knots and color variation left visible',
  },
  'quarter-sawn-white-oak': {
    color: 'golden light tan to honey, about #c4a472 to #d2b07e, NOT orange-brown',
    grain: 'tight quartersawn grain with prominent ray fleck, also called tiger stripes, as flakes across the boards',
    character: 'natural quartersawn white oak with visible medullary ray fleck',
  },
  'brown-maple': {
    color: 'lighter, cooler medium tan to light brown, about #9c836a to #b59e84, with visible darker gray-brown mineral streaks and no red cast',
    grain: 'fine tight grain, smooth maple figure, the opposite of strong oak cathedral grain',
    character: 'natural brown maple under a clear coat, quiet even tan surface, never cherry red',
  },
  cherry: {
    color: 'warm reddish-brown, salmon to amber when natural, about #b87042 to #c9896a',
    grain: 'smooth fine grain with subtle figure',
    character: 'natural cherry under a clear coat; rustic cherry may show small burls or tiny knots',
  },
  hickory: {
    color: 'pale cream to light honey, about #a48060, from the Barkman OCS-100 Natural Hickory chip. The table stays pale cream to light honey. This is not a dark brown stain.',
    grain: 'visible hickory grain on pale cream boards, with tan streaks and lighter sapwood',
    character: 'natural hickory under a clear coat, matching the OCS-100 Natural Hickory chip. The PCL Natural Hickory chip shows the same pale sapwood with tan and brown heartwood streaks. Keep the overall table light.',
  },
  oak: {
    color: 'light tan with pinkish cast, about #c9a888 to #d4b496',
    grain: 'open cathedral grain with large arch patterns typical of red oak',
    character: 'natural red oak under a clear coat, not quartersawn ray fleck unless the finish is Quarter-Sawn White Oak',
  },
  'spalted-maple': {
    color: 'pale cream maple, about #e8dcc8 to #c7b5a0',
    grain: 'smooth maple grain crossed by dark spalt lines',
    character: 'spalted maple with natural black zone lines, distinct from plain brown maple',
  },
  'rustic-reclaimed': {
    color: 'weathered barnwood brown and gray with a natural wooden patina',
    grain: 'varied reclaimed grain, often oak, with saw marks, checks, and age texture',
    character: 'real reclaimed barnwood with nail holes, knots, and rustic charm, not new distressed wood',
  },
  'painted-two-tone': {
    color: 'painted color on the base or body with a contrasting stained or painted top, a clear two-tone finish',
    grain: 'paint can mute grain on painted parts while the contrasting top may still show wood grain',
    character: 'intentional painted or two-tone furniture finish, not a natural single stain',
  },
};

/** Species ids offered for this table, from the confirmed species map. Empty means keep shown only. */
export function offeredFinishIds(product) {
  if (!product) return [];
  return speciesFinishIds(product.handle);
}

export function finishesForTable(product) {
  const offered = new Set(offeredFinishIds(product));
  const keep = WOOD_FINISHES[0];
  if (!offered.size) return [keep];
  const rows = [keep];
  for (const finish of WOOD_FINISHES.slice(1)) {
    if (offered.has(finish.id)) rows.push(finish);
  }
  return rows;
}

export function swatchPath(finishId) {
  if (!finishId || finishId === KEEP_FINISH_ID) return '';
  return `swatches/${finishId}.webp`;
}

/** Extra popular dining tables after the four homepage pieces, for a 12 table picker. */
export const EXTRA_VISUALIZER_HANDLES = [
  'almanzo-amish-solid-top-reclaimed-wood-dining-table',
  'xavier-trestle-table',
  'round-single-pedestal-table',
  'westin-pedestal-table',
  'baytown-double-pedestal-dining-table',
  'berkshire-leg-dining-table',
  'bridgeport-trestle-dining-table',
  'brighthouse-amish-solid-top-reclaimed-wood-dining-table',
];

export function visualizerPickerHandles(collectionProductHandles) {
  const allowed = new Set(collectionProductHandles);
  const ordered = [...DINING_TABLE_HANDLES, ...EXTRA_VISUALIZER_HANDLES];
  const picked = [];
  for (const handle of ordered) {
    if (allowed.has(handle) && !picked.includes(handle)) picked.push(handle);
  }
  if (picked.length < 8) {
    for (const handle of collectionProductHandles) {
      if (!picked.includes(handle)) picked.push(handle);
      if (picked.length >= 12) break;
    }
  }
  return picked.slice(0, 12);
}

/** Full dining table list for the visualizer, featured pieces first. */
export function visualizerTableHandles(collectionProductHandles) {
  const featured = visualizerPickerHandles(collectionProductHandles);
  const rest = collectionProductHandles.filter((handle) => !featured.includes(handle));
  return [...featured, ...rest];
}

function tableHaystack(product) {
  return [
    product?.handle,
    product?.title,
    product?.type,
    product?.wood,
    ...(product?.tags || []),
  ].join(' ').toLowerCase();
}

export function tableFacets(product) {
  const text = tableHaystack(product);
  const shape = /\bround\b/.test(text) ? 'round' : 'rectangular';
  let base = 'other';
  if (/\btrestle\b/.test(text)) base = 'trestle';
  else if (/\bpedestal\b/.test(text)) base = 'pedestal';
  else if (/\bdouble[- ]base\b/.test(text)) base = 'double-base';
  else if (/\bleg\b/.test(text)) base = 'leg';
  const styles = [];
  if (/\blive[- ]edge\b/.test(text)) styles.push('live-edge');
  if (/\breclaimed\b/.test(text)) styles.push('reclaimed');
  if (/\bpub\b/.test(text) || String(product?.type || '') === 'Pub Table') styles.push('pub');
  return { shape, base, styles };
}

export function tableMatchesQuery(product, query) {
  const tokens = String(query || '').toLowerCase().split(/\s+/).filter(Boolean);
  if (!tokens.length) return true;
  const hay = tableHaystack(product);
  return tokens.every((token) => hay.includes(token));
}
