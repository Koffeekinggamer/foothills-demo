/** Two-tone Top and Base choices for Painted / Two-Tone on the Wood step. */

import { WOOD_FINISHES } from './visualizer.mjs';
import { NATURAL_STAIN_ID, STAIN_ORDER, stainById, stainPromptFor, stainsForSpecies } from './table-stains.mjs';

export const TWO_TONE_ID = 'painted-two-tone';
export const DEFAULT_BASE_ID = 'black';

const FINISH_LABEL = Object.fromEntries(WOOD_FINISHES.map((row) => [row.id, row.label]));

const SHOWN_WOOD = {
  'brown maple': 'brown-maple',
  cherry: 'cherry',
  oak: 'oak',
  'red oak': 'oak',
  hickory: 'hickory',
  walnut: 'natural-walnut',
  'natural walnut': 'natural-walnut',
  'rustic walnut': 'rustic-walnut',
  'quarter-sawn white oak': 'quarter-sawn-white-oak',
  'quarter sawn white oak': 'quarter-sawn-white-oak',
  'reclaimed barnwood': 'rustic-reclaimed',
  'rustic / reclaimed': 'rustic-reclaimed',
  'spalted maple': 'spalted-maple',
};

export const SPECIES_HEX = {
  'natural-walnut': '#754c29',
  'rustic-walnut': '#4f2a13',
  'quarter-sawn-white-oak': '#c4a472',
  'brown-maple': '#9c836a',
  cherry: '#b87042',
  hickory: '#a48060',
  oak: '#c9a888',
  'spalted-maple': '#e8dcc8',
  'rustic-reclaimed': '#8a7460',
};

export const BASE_PAINTS = [
  {
    id: 'black',
    label: 'Black',
    code: 'OCS-343',
    type: 'paint',
    chip: 'stains/black.webp',
    avgHex: '#010101',
    prompt: 'Black paint, OCS-343. Opaque black paint that hides the wood grain. The surface reads as painted black, not a translucent stain.',
  },
  {
    id: 'antique-white',
    label: 'Antique White',
    code: '',
    type: 'paint',
    chip: 'stains/antique-white.webp',
    avgHex: '#f4efe4',
    prompt: 'Antique White paint. Opaque warm off-white paint that hides the wood grain. The surface reads as painted antique white, not a translucent stain.',
  },
  {
    id: 'white',
    label: 'White',
    code: '',
    type: 'paint',
    chip: 'stains/white.webp',
    avgHex: '#f7f6f2',
    prompt: 'White paint. Opaque neutral white paint that hides the wood grain. The surface reads as painted white, not a translucent stain.',
  },
  {
    id: 'gray',
    label: 'Gray',
    code: '',
    type: 'paint',
    chip: 'stains/gray.webp',
    avgHex: '#8d8880',
    prompt: 'Gray paint. Opaque neutral gray paint that hides the wood grain. The surface reads as painted gray, not a translucent stain.',
  },
];

const PAINT_BY_ID = Object.fromEntries(BASE_PAINTS.map((row) => [row.id, row]));
const BASE_STAIN_IDS = STAIN_ORDER.filter((id) => id !== 'black');
const BASE_IDS = new Set([...BASE_PAINTS.map((row) => row.id), ...BASE_STAIN_IDS]);

export function isTwoToneFinish(id) {
  return String(id || '') === TWO_TONE_ID;
}

export function topSpeciesIds(offered) {
  return (offered || []).filter((id) => id && id !== 'as-shown' && id !== TWO_TONE_ID);
}

export function shownWoodId(shownWood) {
  return SHOWN_WOOD[String(shownWood || '').trim().toLowerCase()] || '';
}

export function defaultTwoToneChoice(offered, shownWood) {
  const tops = topSpeciesIds(offered);
  const mapped = shownWoodId(shownWood);
  const top = tops.includes(mapped) ? mapped : (tops[0] || '');
  const stains = stainsForSpecies(top);
  const topStain = stains.includes(NATURAL_STAIN_ID) ? NATURAL_STAIN_ID : (stains[0] || NATURAL_STAIN_ID);
  return { top, topStain, base: DEFAULT_BASE_ID };
}

export function topSpeciesAllowed(offered, speciesId) {
  return new Set(topSpeciesIds(offered)).has(String(speciesId || ''));
}

export function topStainAllowed(speciesId, stainId) {
  return stainsForSpecies(speciesId).includes(String(stainId || ''));
}

export function basePaintById(id) {
  const value = String(id || '');
  return Object.hasOwn(PAINT_BY_ID, value) ? PAINT_BY_ID[value] : null;
}

export function baseAllowed(id) {
  return BASE_IDS.has(String(id || ''));
}

export function baseFinishIds() {
  return [...BASE_IDS];
}

export function stainDisplayLabel(stainId) {
  const stain = stainById(stainId);
  if (!stain) return '';
  if (stain.id === 'black') return 'Black';
  return stain.label;
}

export function finishChoiceLabel(speciesId, stainId) {
  const species = FINISH_LABEL[String(speciesId || '')] || '';
  const stain = stainById(stainId);
  if (!species) return '';
  if (!stain || stain.id === NATURAL_STAIN_ID) return species;
  return `${species} ${stainDisplayLabel(stain.id)}`;
}

export function baseChoiceLabel(baseId) {
  const paint = basePaintById(baseId);
  if (paint) return paint.label;
  return stainDisplayLabel(baseId);
}

export function topDisplayLabel(top, topStain) {
  const species = FINISH_LABEL[String(top || '')] || '';
  if (!species) return '';
  const stain = stainById(topStain || NATURAL_STAIN_ID);
  if (!stain) return species;
  return species + ', ' + stainDisplayLabel(stain.id) + (stain.type === 'paint' ? ' paint' : ' stain');
}

export function twoToneLine(top, topStain, base) {
  return 'Top: ' + topDisplayLabel(top, topStain) + '; Base: ' + baseChoiceLabel(base);
}

export function choiceHex(speciesId, stainId) {
  const stain = stainById(stainId);
  if (stain && stain.id !== NATURAL_STAIN_ID) return stain.avgHex;
  return SPECIES_HEX[String(speciesId || '')] || '#c4a472';
}

export function baseHex(baseId) {
  const paint = basePaintById(baseId);
  if (paint) return paint.avgHex;
  return stainById(baseId)?.avgHex || '#010101';
}

export function basePromptFor(baseId) {
  const paint = basePaintById(baseId);
  if (paint) return paint.prompt;
  const stain = stainById(baseId);
  return stain ? stain.prompt : '';
}

export function baseTypeFor(baseId) {
  const paint = basePaintById(baseId);
  if (paint) return 'paint';
  return stainById(baseId)?.type || 'stain';
}

export function baseChipPath(baseId) {
  const paint = basePaintById(baseId);
  if (paint) return paint.chip;
  const stain = stainById(baseId);
  return stain?.chip || '';
}

export function resolveTwoToneChoice(body, offered, shownWood) {
  const fallback = defaultTwoToneChoice(offered, shownWood);
  const top = String(body?.top || fallback.top || '');
  const topStain = String(body?.topStain || body?.stain || fallback.topStain || NATURAL_STAIN_ID);
  const base = String(body?.base || fallback.base || DEFAULT_BASE_ID);
  if (!topSpeciesAllowed(offered, top)) return { error: 'Choose a top wood offered for that table.' };
  if (!topStainAllowed(top, topStain)) return { error: 'Choose a stain offered for that wood.' };
  if (!baseAllowed(base)) return { error: 'Choose a base finish offered for two-tone.' };
  return { top, topStain, base };
}

export function twoToneRenderOptions(choice) {
  const top = String(choice?.top || '');
  const topStain = String(choice?.topStain || NATURAL_STAIN_ID);
  const base = String(choice?.base || DEFAULT_BASE_ID);
  const topFinishLabel = FINISH_LABEL[top] || '';
  const stain = stainById(topStain);
  return {
    topLabel: finishChoiceLabel(top, topStain),
    topFinishLabel,
    topStainLabel: stain && stain.id !== NATURAL_STAIN_ID ? stainDisplayLabel(stain.id) : '',
    topStainPrompt: stain && stain.id !== NATURAL_STAIN_ID ? stainPromptFor(top, stain.id) : '',
    topStainType: stain ? stain.type : '',
    baseLabel: baseChoiceLabel(base),
    basePrompt: basePromptFor(base),
    baseType: baseTypeFor(base),
  };
}

export function twoToneLeadLines(choice) {
  return {
    wood: 'Two-tone',
    top: finishChoiceLabel(choice.top, choice.topStain),
    base: baseChoiceLabel(choice.base),
  };
}
