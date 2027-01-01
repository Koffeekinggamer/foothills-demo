/** Stain and paint choices for the See It in My Space wood step.
 *  Chip files live in public/stains. Natural uses the species swatch in the UI.
 *  SPECIES_STAINS lists the stains each visualizer species may show. */

export const NATURAL_STAIN_ID = 'natural';

export const STAIN_ORDER = [
  'natural',
  'michaels',
  'almond',
  'antique-mahogany',
  'weatherwood',
  'onyx',
  'provincial',
  'manchester',
  'black',
  'cappuccino',
];

export const TABLE_STAINS = [
  {
    id: 'natural',
    label: 'Natural',
    code: '',
    type: 'stain',
    chip: 'stains/natural.webp',
    avgHex: '#ad8864',
    chipKind: 'builder',
    chipSource: 'https://www.preferredcolorlist.com/images/stain-colors/Spectrum-Finishing-Brown-Maple-PCL-Natural.jpg',
    prompt: 'Natural clear coat. Keep the species own color, undertone, and open grain. Do not add a tinted stain.',
  },
  {
    id: 'michaels',
    label: 'Michaels',
    code: 'OCS-113',
    type: 'stain',
    chip: 'stains/michaels.webp',
    avgHex: '#5d300d',
    chipKind: 'ocs',
    chipSource: 'https://www.barkmanfurniture.com/wp-content/uploads/2022/03/OCS-113-MICHAELS-CHERRY-BROWN-MAPLE.jpg',
    prompt: 'Michaels OCS-113, also called Michaels Cherry. Medium dark warm brown with a red cherry undertone. Grain stays visible through the translucent stain.',
  },
  {
    id: 'almond',
    label: 'Almond',
    code: 'FC-42000',
    type: 'stain',
    chip: 'stains/almond.webp',
    avgHex: '#846241',
    chipKind: 'builder',
    chipSource: 'https://www.preferredcolorlist.com/images/stain-colors/Spectrum-Finishing-Brown-Maple-PCL-Almond-D22N11670.jpg',
    prompt: 'Almond FC-42000. Medium golden tan brown, lighter than Michaels, with a warm wheat undertone. Fine grain stays easy to read.',
  },
  {
    id: 'antique-mahogany',
    label: 'Antique Mahogany',
    code: '',
    type: 'stain',
    chip: 'stains/antique-mahogany.webp',
    avgHex: '#c18c5b',
    chipKind: 'generated',
    chipSource: 'Generated flat chip from the documented Finch Antique Mahogany sample color at https://www.dutchcrafters.com/Finch-Poly-Color-Sample-Antique-Mahogany/p/76987. No public wood stain chip was found.',
    prompt: 'Antique Mahogany. Medium reddish brown with a copper mahogany undertone, deeper than Natural and less red than Michaels. Grain remains visible.',
  },
  {
    id: 'weatherwood',
    label: 'Weatherwood',
    code: '',
    type: 'stain',
    chip: 'stains/weatherwood.webp',
    avgHex: '#8d7a5c',
    chipKind: 'generated',
    chipSource: 'Generated flat chip from the documented Finch Weatherwood sample color at https://www.dutchcrafters.com/Finch-Poly-Color-Sample-Weatherwood/p/77006. No public wood stain chip was found.',
    prompt: 'Weatherwood. Grey driftwood tone, weathered gray brown with little red or orange. Grain reads as soft weathered wood, not a dark walnut stain.',
  },
  {
    id: 'onyx',
    label: 'Onyx',
    code: 'OCS-230',
    type: 'stain',
    chip: 'stains/onyx.webp',
    avgHex: '#160f05',
    chipKind: 'ocs',
    chipSource: 'https://www.barkmanfurniture.com/wp-content/uploads/2022/03/OCS-230-ONYX-BROWN-MAPLE.jpg',
    prompt: 'Onyx OCS-230. Near-black translucent stain. The wood looks almost black, but the grain stays visible through the stain. This is not opaque paint.',
  },
  {
    id: 'provincial',
    label: 'Provincial',
    code: 'OCS-112',
    type: 'stain',
    chip: 'stains/provincial.webp',
    avgHex: '#70533b',
    chipKind: 'ocs',
    chipSource: 'https://www.barkmanfurniture.com/wp-content/uploads/2022/03/OCS-112-PROVINCIAL-BROWN-MAPLE.jpg',
    prompt: 'Provincial OCS-112. Medium brown with a muted warm undertone, darker than Almond and lighter than Michaels. Grain stays visible.',
  },
  {
    id: 'manchester',
    label: 'Manchester',
    code: 'FC-42633',
    type: 'stain',
    chip: 'stains/manchester.webp',
    avgHex: '#492e1a',
    chipKind: 'builder',
    chipSource: 'https://www.preferredcolorlist.com/images/stain-colors/Spectrum-Finishing-Brown-Maple-PCL-Manchester-D22N11686.jpg',
    prompt: 'Manchester FC-42633. Deep brown with a slightly cooler, less red cast than Michaels. Grain stays visible under the darker stain.',
  },
  {
    id: 'black',
    label: 'Black (paint)',
    code: 'OCS-343',
    type: 'paint',
    chip: 'stains/black.webp',
    avgHex: '#000000',
    chipKind: 'ocs',
    chipSource: 'https://www.barkmanfurniture.com/wp-content/uploads/2023/04/OCS-343-BLACK-Painted.jpg',
    prompt: 'Black paint, OCS-343. Opaque black paint that hides the wood grain. The surface reads as painted black, not a translucent stain.',
  },
  {
    id: 'cappuccino',
    label: 'Cappuccino',
    code: 'OCS-119',
    type: 'stain',
    chip: 'stains/cappuccino.webp',
    avgHex: '#5f462f',
    chipKind: 'ocs',
    chipSource: 'https://www.barkmanfurniture.com/wp-content/uploads/2022/03/OCS-119-CAPPUCCINO-BROWN-MAPLE.jpg',
    prompt: 'Cappuccino OCS-119. Medium coffee brown with a muted taupe undertone, less red than Michaels. Grain stays visible.',
  },
];

const ALL_STAINS = STAIN_ORDER.slice();
const WALNUT_ONLY = [NATURAL_STAIN_ID];

const DEFAULT_SOURCE = 'Default: all 10 stains on this non-walnut species. Koffeekinggamer/faf-pricing-3.0 builder sheets do not list a full per-species stain menu for these 10 names. Salt Creek Tables lists OCS-112, OCS-113, OCS-119, OCS-230, FC-42000, and OCS-343 Black as shop finishes, not as a species map. Country View Oak lists Michaels Cherry among available stains.';
const WALNUT_SOURCE = 'Verified Natural only. Walnut and rustic walnut are offered as a clear natural coat. Spec and typical builder practice keep walnut off the tinted stain list.';

function stainRow(stains, availability, source, verified) {
  return { stains, availability, source, verified };
}

export const SPECIES_STAINS = {
  'natural-walnut': stainRow(WALNUT_ONLY, 'verified', WALNUT_SOURCE, ['natural']),
  'quarter-sawn-white-oak': stainRow(ALL_STAINS, 'default', DEFAULT_SOURCE, ['natural', 'michaels', 'almond', 'provincial', 'onyx', 'cappuccino', 'black']),
  'brown-maple': stainRow(ALL_STAINS, 'default', DEFAULT_SOURCE, ['natural', 'michaels', 'almond', 'provincial', 'onyx', 'cappuccino', 'black']),
  cherry: stainRow(ALL_STAINS, 'default', DEFAULT_SOURCE, ['natural', 'michaels', 'almond', 'provincial', 'onyx', 'cappuccino', 'black']),
  hickory: stainRow(ALL_STAINS, 'default', DEFAULT_SOURCE, ['natural', 'michaels', 'almond', 'provincial', 'onyx', 'cappuccino', 'black']),
  oak: stainRow(ALL_STAINS, 'default', DEFAULT_SOURCE, ['natural', 'michaels', 'almond', 'provincial', 'onyx', 'cappuccino', 'black']),
  'spalted-maple': stainRow(ALL_STAINS, 'default', DEFAULT_SOURCE, ['natural', 'michaels', 'almond', 'provincial', 'onyx', 'cappuccino', 'black']),
  'rustic-reclaimed': stainRow(ALL_STAINS, 'default', DEFAULT_SOURCE, ['natural', 'michaels', 'almond', 'provincial', 'onyx', 'cappuccino', 'black']),
  'painted-two-tone': stainRow(ALL_STAINS, 'default', DEFAULT_SOURCE, ['natural', 'michaels', 'almond', 'provincial', 'onyx', 'cappuccino', 'black']),
};

const SPECIES_GRAIN = {
  'natural-walnut': 'straight walnut grain under a clear coat',
  'quarter-sawn-white-oak': 'quartersawn white oak ray fleck',
  'brown-maple': 'fine tight brown maple grain with gray brown mineral streaks and no red cast',
  cherry: 'smooth cherry grain; rustic cherry may show small burls or tiny knots',
  hickory: 'bold hickory contrast between cream sapwood and brown heartwood',
  oak: 'open red oak cathedral grain',
  'spalted-maple': 'pale maple grain crossed by dark spalt lines',
  'rustic-reclaimed': 'varied reclaimed grain with saw marks and age texture',
  'painted-two-tone': 'the stained wood top, while painted parts stay painted',
};

/** Calibrated stain x species copy. Michaels on cherry must not read like Cappuccino on brown maple. */
export const STAIN_SPECIES_PROMPT = {
  natural: {
    'natural-walnut': 'Natural Walnut stays chocolate brown with a clear coat. Grain is straight walnut, not a tinted stain.',
    'quarter-sawn-white-oak': 'Natural Quarter-Sawn White Oak stays golden tan to honey with visible ray fleck and a clear coat.',
    'brown-maple': 'Natural Brown Maple stays light cooler tan with gray brown mineral streaks, fine grain, and no red cast.',
    cherry: 'Natural Cherry stays warm salmon to amber. On rustic cherry the small burls and tiny knots stay visible under a clear coat.',
    hickory: 'Natural Hickory keeps cream to brown contrast and bold grain under a clear coat.',
    oak: 'Natural Oak stays light tan with a pinkish cast and open cathedral grain under a clear coat.',
    'spalted-maple': 'Natural Spalted Maple stays pale cream with dark spalt lines under a clear coat.',
    'rustic-reclaimed': 'Natural Rustic / Reclaimed keeps weathered barnwood brown and gray with a clear or natural patina.',
    'painted-two-tone': 'Natural on Painted / Two-Tone keeps the shown painted body and a clear natural wood top.',
  },
  michaels: {
    'quarter-sawn-white-oak': 'Michaels OCS-113 on Quarter-Sawn White Oak is a medium dark warm brown with a red undertone. Ray fleck still shows through the stain.',
    'brown-maple': 'Michaels OCS-113 on Brown Maple is a medium dark reddish brown. Maple mineral streaks stay faintly visible, and the red cherry cast is stronger than Cappuccino.',
    cherry: 'Michaels OCS-113 on Cherry, including rustic cherry, is a deep warm cherry brown with a strong red undertone. The wood reads richer and redder than Natural Cherry. Grain and rustic marks stay visible. This is clearly redder than Cappuccino on Brown Maple.',
    hickory: 'Michaels OCS-113 on Hickory is a medium dark reddish brown. Hickory light and dark boards still contrast through the stain.',
    oak: 'Michaels OCS-113 on Oak is a medium dark warm brown with a red undertone. Open oak cathedral grain stays visible.',
    'spalted-maple': 'Michaels OCS-113 on Spalted Maple is a medium dark reddish brown. Dark spalt lines still read through the stain.',
    'rustic-reclaimed': 'Michaels OCS-113 on Rustic / Reclaimed is a medium dark warm brown with a red undertone over aged grain and saw marks.',
    'painted-two-tone': 'Michaels OCS-113 stains the wood top a medium dark reddish brown. Painted parts stay painted.',
  },
  almond: {
    'quarter-sawn-white-oak': 'Almond FC-42000 on Quarter-Sawn White Oak is a medium golden tan. Ray fleck stays visible.',
    'brown-maple': 'Almond FC-42000 on Brown Maple is a medium golden tan, warmer than Natural Brown Maple and lighter than Michaels. Fine grain stays easy to read.',
    cherry: 'Almond FC-42000 on Cherry is a medium golden tan brown. Cherry warmth shows, but the stain is lighter and less red than Michaels.',
    hickory: 'Almond FC-42000 on Hickory is a medium golden tan. Hickory contrast softens but remains visible.',
    oak: 'Almond FC-42000 on Oak is a medium golden tan. Open oak grain stays visible.',
    'spalted-maple': 'Almond FC-42000 on Spalted Maple is a medium golden tan. Spalt lines stay visible.',
    'rustic-reclaimed': 'Almond FC-42000 on Rustic / Reclaimed is a medium golden tan over aged grain.',
    'painted-two-tone': 'Almond FC-42000 stains the wood top a medium golden tan. Painted parts stay painted.',
  },
  'antique-mahogany': {
    'quarter-sawn-white-oak': 'Antique Mahogany on Quarter-Sawn White Oak is a medium reddish brown with a copper undertone. Ray fleck stays visible.',
    'brown-maple': 'Antique Mahogany on Brown Maple is a medium reddish brown, warmer than Natural and less dark than Michaels. Fine grain stays visible.',
    cherry: 'Antique Mahogany on Cherry is a medium copper reddish brown. It is lighter and less saturated than Michaels on cherry. Grain stays visible.',
    hickory: 'Antique Mahogany on Hickory is a medium copper brown. Hickory contrast stays visible.',
    oak: 'Antique Mahogany on Oak is a medium copper reddish brown. Cathedral grain stays visible.',
    'spalted-maple': 'Antique Mahogany on Spalted Maple is a medium copper brown. Spalt lines stay visible.',
    'rustic-reclaimed': 'Antique Mahogany on Rustic / Reclaimed is a medium copper brown over aged grain.',
    'painted-two-tone': 'Antique Mahogany stains the wood top a medium copper brown. Painted parts stay painted.',
  },
  weatherwood: {
    'quarter-sawn-white-oak': 'Weatherwood on Quarter-Sawn White Oak is a grey driftwood tone. Ray fleck stays visible under the gray brown wash.',
    'brown-maple': 'Weatherwood on Brown Maple is a grey driftwood tone, cooler and grayer than Natural Brown Maple. Fine grain reads as weathered wood.',
    cherry: 'Weatherwood on Cherry is a grey driftwood tone that mutes cherry red. Grain stays visible, and the color is gray brown rather than cherry red.',
    hickory: 'Weatherwood on Hickory is a grey driftwood tone. Hickory contrast remains, cooled toward gray.',
    oak: 'Weatherwood on Oak is a grey driftwood tone. Open oak grain stays visible under the gray brown wash.',
    'spalted-maple': 'Weatherwood on Spalted Maple is a grey driftwood tone. Spalt lines stay visible.',
    'rustic-reclaimed': 'Weatherwood on Rustic / Reclaimed is a grey driftwood tone that sits close to weathered barnwood gray.',
    'painted-two-tone': 'Weatherwood stains the wood top a grey driftwood tone. Painted parts stay painted.',
  },
  onyx: {
    'quarter-sawn-white-oak': 'Onyx OCS-230 on Quarter-Sawn White Oak is near-black and translucent. Ray fleck stays visible through the dark stain.',
    'brown-maple': 'Onyx OCS-230 on Brown Maple is near-black and translucent. Fine maple grain stays visible. This is not opaque black paint.',
    cherry: 'Onyx OCS-230 on Cherry is near-black and translucent. Cherry grain and rustic marks stay visible through the dark stain.',
    hickory: 'Onyx OCS-230 on Hickory is near-black and translucent. Hickory grain still reads through the stain.',
    oak: 'Onyx OCS-230 on Oak is near-black and translucent. Open oak grain stays visible.',
    'spalted-maple': 'Onyx OCS-230 on Spalted Maple is near-black and translucent. Spalt lines stay visible.',
    'rustic-reclaimed': 'Onyx OCS-230 on Rustic / Reclaimed is near-black and translucent. Aged grain stays visible.',
    'painted-two-tone': 'Onyx OCS-230 stains the wood top near-black and translucent. Painted parts stay painted.',
  },
  provincial: {
    'quarter-sawn-white-oak': 'Provincial OCS-112 on Quarter-Sawn White Oak is a medium brown. Ray fleck stays visible.',
    'brown-maple': 'Provincial OCS-112 on Brown Maple is a medium brown, darker than Almond and lighter than Michaels. Fine grain stays visible.',
    cherry: 'Provincial OCS-112 on Cherry is a medium brown with a mild warm undertone, less red than Michaels. Grain stays visible.',
    hickory: 'Provincial OCS-112 on Hickory is a medium brown. Hickory contrast stays visible.',
    oak: 'Provincial OCS-112 on Oak is a medium brown. Cathedral grain stays visible.',
    'spalted-maple': 'Provincial OCS-112 on Spalted Maple is a medium brown. Spalt lines stay visible.',
    'rustic-reclaimed': 'Provincial OCS-112 on Rustic / Reclaimed is a medium brown over aged grain.',
    'painted-two-tone': 'Provincial OCS-112 stains the wood top a medium brown. Painted parts stay painted.',
  },
  manchester: {
    'quarter-sawn-white-oak': 'Manchester FC-42633 on Quarter-Sawn White Oak is a deep brown. Ray fleck stays visible.',
    'brown-maple': 'Manchester FC-42633 on Brown Maple is a deep brown, darker than Cappuccino and less red than Michaels. Fine grain stays visible.',
    cherry: 'Manchester FC-42633 on Cherry is a deep brown with less red than Michaels. Grain stays visible.',
    hickory: 'Manchester FC-42633 on Hickory is a deep brown. Hickory grain still reads.',
    oak: 'Manchester FC-42633 on Oak is a deep brown. Cathedral grain stays visible.',
    'spalted-maple': 'Manchester FC-42633 on Spalted Maple is a deep brown. Spalt lines stay visible.',
    'rustic-reclaimed': 'Manchester FC-42633 on Rustic / Reclaimed is a deep brown over aged grain.',
    'painted-two-tone': 'Manchester FC-42633 stains the wood top a deep brown. Painted parts stay painted.',
  },
  black: {
    'quarter-sawn-white-oak': 'Black paint on Quarter-Sawn White Oak is opaque. Ray fleck is hidden under the paint.',
    'brown-maple': 'Black paint on Brown Maple is opaque. Maple grain is hidden. This is paint, not Onyx stain.',
    cherry: 'Black paint on Cherry is opaque. Cherry grain is hidden under the paint.',
    hickory: 'Black paint on Hickory is opaque. Hickory grain is hidden.',
    oak: 'Black paint on Oak is opaque. Oak grain is hidden.',
    'spalted-maple': 'Black paint on Spalted Maple is opaque. Spalt lines are hidden.',
    'rustic-reclaimed': 'Black paint on Rustic / Reclaimed is opaque. Aged grain is hidden.',
    'painted-two-tone': 'Black paint covers the wood top in opaque black. Other painted parts stay as shown unless the shopper asked otherwise.',
  },
  cappuccino: {
    'quarter-sawn-white-oak': 'Cappuccino OCS-119 on Quarter-Sawn White Oak is a medium coffee brown with a muted taupe undertone. Ray fleck stays visible.',
    'brown-maple': 'Cappuccino OCS-119 on Brown Maple is a medium coffee brown with a muted taupe undertone and no cherry red. Fine maple grain and mineral streaks stay readable. This is cooler and less red than Michaels on cherry.',
    cherry: 'Cappuccino OCS-119 on Cherry is a medium coffee brown. Cherry warmth shows, but the stain is less red than Michaels. Grain stays visible.',
    hickory: 'Cappuccino OCS-119 on Hickory is a medium coffee brown. Hickory contrast stays visible.',
    oak: 'Cappuccino OCS-119 on Oak is a medium coffee brown. Cathedral grain stays visible.',
    'spalted-maple': 'Cappuccino OCS-119 on Spalted Maple is a medium coffee brown. Spalt lines stay visible.',
    'rustic-reclaimed': 'Cappuccino OCS-119 on Rustic / Reclaimed is a medium coffee brown over aged grain.',
    'painted-two-tone': 'Cappuccino OCS-119 stains the wood top a medium coffee brown. Painted parts stay painted.',
  },
};

const STAIN_BY_ID = Object.fromEntries(TABLE_STAINS.map((row) => [row.id, row]));

export function stainById(id) {
  return STAIN_BY_ID[String(id || '')] || null;
}

export function isWalnutSpecies(speciesId) {
  return /walnut/i.test(String(speciesId || ''));
}

export function stainsForSpecies(speciesId) {
  const id = String(speciesId || '');
  if (!id || id === 'as-shown') return [];
  if (isWalnutSpecies(id)) return WALNUT_ONLY.slice();
  const row = SPECIES_STAINS[id];
  return row ? row.stains.slice() : ALL_STAINS.slice();
}

export function stainAllowed(speciesId, stainId) {
  return stainsForSpecies(speciesId).includes(String(stainId || ''));
}

export function stainChipPath(speciesId, stainId) {
  const stain = stainById(stainId);
  if (!stain) return '';
  if (stain.id === NATURAL_STAIN_ID) return speciesId && speciesId !== 'as-shown' ? `swatches/${speciesId}.webp` : stain.chip;
  return stain.chip;
}

export function stainPromptFor(speciesId, stainId) {
  const stain = stainById(stainId);
  if (!stain) return '';
  const calibrated = STAIN_SPECIES_PROMPT[stain.id]?.[speciesId];
  if (calibrated) return calibrated;
  const grain = SPECIES_GRAIN[speciesId] || 'the chosen wood grain';
  return `${stain.prompt} On this species the grain reads as ${grain}.`;
}

export function stainRenderLabel(speciesLabel, stainId) {
  const stain = stainById(stainId);
  if (!stain || stain.id === NATURAL_STAIN_ID) return String(speciesLabel || '');
  return `${speciesLabel}, ${stain.label}${stain.code ? ` ${stain.code}` : ''}`;
}
