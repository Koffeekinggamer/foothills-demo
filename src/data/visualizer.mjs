import { DINING_TABLE_HANDLES } from './featured-dining.mjs';

export const WOOD_FINISHES = [
  { id: 'as-shown', label: "Keep table's shown wood & stain" },
  { id: 'natural-walnut', label: 'Natural Walnut' },
  { id: 'quarter-sawn-white-oak', label: 'Quarter-Sawn White Oak' },
  { id: 'brown-maple', label: 'Brown Maple' },
  { id: 'cherry', label: 'Cherry' },
  { id: 'painted-two-tone', label: 'Painted / Two-Tone' },
];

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
