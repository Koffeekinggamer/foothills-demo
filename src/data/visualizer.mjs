import { DINING_TABLE_HANDLES } from './featured-dining.mjs';

export const KEEP_FINISH_ID = 'as-shown';

export const WOOD_FINISHES = [
  { id: 'as-shown', label: "Keep table's shown wood & stain" },
  { id: 'natural-walnut', label: 'Natural Walnut' },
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
    color: 'chocolate brown natural walnut, about #4a3328 to #5e4334, never pale oak, maple, or cherry red',
    grain: 'usually straight walnut grain with a medium texture and moderate natural luster',
    character: 'dark American walnut under a clear coat, sometimes rustic live edge figure',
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
    color: 'strong light cream to dark brown contrast, from creamy sapwood to brown heartwood',
    grain: 'distinct deep hickory grain with bold light/dark contrast across the boards',
    character: 'natural hickory with visible grain variation; burnt hickory reads darker but keeps that contrast',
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

const WOOD_FIELD_FINISH = {
  'Reclaimed Barnwood': 'rustic-reclaimed',
  Walnut: 'natural-walnut',
  'Brown Maple': 'brown-maple',
  Oak: 'oak',
  'Quarter Sawn White Oak': 'quarter-sawn-white-oak',
  'Rustic Cherry': 'cherry',
  Cherry: 'cherry',
  'White Oak': 'oak',
  Hickory: 'hickory',
  'Rustic Hickory': 'hickory',
};

const LIST_PATTERNS = [
  /woods including ([^.]+)/i,
  /wood options:\s*([^.]+)/i,
  /(?:saw mark tops |top )?available in ([^.]+)/i,
  /pictured in (quarter[- ]sawn white oak)/i,
];

const TOKEN_FINISHES = [
  [/quarter[- ]sawn white oak|qswo/i, 'quarter-sawn-white-oak'],
  [/rustic cherry|\bcherry\b/i, 'cherry'],
  [/brown maple/i, 'brown-maple'],
  [/rustic hickory|burnt hickory|\bhickory\b/i, 'hickory'],
  [/spalted maple/i, 'spalted-maple'],
  [/rustic walnut|\bwalnut\b/i, 'natural-walnut'],
  [/reclaimed barnwood|reclaimed wood/i, 'rustic-reclaimed'],
  [/\bwhite oak\b|\bred oak\b|\boak\b/i, 'oak'],
];

function productText(product) {
  return [...(product?.paras || []), ...(product?.bullets || [])].join(' ');
}

function finishesFromPhrase(phrase) {
  const found = [];
  const parts = String(phrase || '').split(/,| and | or |\//i);
  for (const part of parts) {
    for (const [pattern, id] of TOKEN_FINISHES) {
      if (!pattern.test(part)) continue;
      if (!found.includes(id)) found.push(id);
      break;
    }
  }
  return found;
}

/** Species ids offered for this table, from catalog wood and published copy. Empty means keep shown only. */
export function offeredFinishIds(product) {
  if (!product) return [];
  const found = [];
  const add = (id) => {
    if (id && !found.includes(id)) found.push(id);
  };
  add(WOOD_FIELD_FINISH[product.wood] || '');
  const text = productText(product);
  for (const pattern of LIST_PATTERNS) {
    const match = text.match(pattern);
    if (!match) continue;
    for (const id of finishesFromPhrase(match[1])) add(id);
  }
  if (/quarter[- ]sawn white oak table will have regular white oak base/i.test(text)) {
    add('quarter-sawn-white-oak');
  }
  if (offersPaintedFinish(text)) add('painted-two-tone');
  return found;
}

/** Painted or two-tone only when the catalog pictures that finish, not from generic paint boilerplate. */
function offersPaintedFinish(text) {
  return /pictured in [^.]{0,160}paint/i.test(text)
    || /base pictured in [^.]{0,80}paint/i.test(text)
    || /\btwo[- ]tone\b/i.test(text);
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
  'asheville-leg-table',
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
