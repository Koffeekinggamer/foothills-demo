/** Single OpenAI size and quality pricing table for visualizer paid calls.
 *  Costs are integer microdollars (1 USD = 1_000_000). Estimates are charged
 *  on every paid call, including timeouts and invalid output.
 *
 *  Sources checked 1 Jan 2027:
 *  - OpenAI pricing: gpt-image-2.6-sunburst image output $30 / 1M tokens,
 *    image input $8 / 1M, text input $5 / 1M.
 *  - GPT Image 2.6 calculator rows for 1024-class output.
 *  - gpt-6-luna Standard $0.10 / $0.50 per 1M input / output tokens.
 *  Edits also bill the room, catalog, and optional swatch as image input.
 */

export const MICROS_PER_USD = 1_000_000;

const IMAGE_OUTPUT_USD = {
  'gpt-image-2.6-sunburst': {
    '1k': { low: 0.025, medium: 0.043, high: 0.053, auto: 0.053 },
    '1024x1024': { low: 0.025, medium: 0.043, high: 0.053, auto: 0.053 },
    '1024x1536': { low: 0.020, medium: 0.034, high: 0.041, auto: 0.041 },
    '1536x1024': { low: 0.020, medium: 0.034, high: 0.041, auto: 0.041 },
  },
  'gpt-image-1.5': {
    '1k': { low: 0.009, medium: 0.034, high: 0.133, auto: 0.133 },
    '1024x1024': { low: 0.009, medium: 0.034, high: 0.133, auto: 0.133 },
    '1024x1536': { low: 0.013, medium: 0.050, high: 0.200, auto: 0.200 },
    '1536x1024': { low: 0.013, medium: 0.050, high: 0.200, auto: 0.200 },
  },
};

const IMAGE_INPUT_USD_PER_IMAGE = {
  'gpt-image-2.6-sunburst': 0.012,
  'gpt-image-1.5': 0.015,
};

const TEXT_INPUT_USD = 0.003;
const CLASSIFY_USD = {
  'gpt-6-luna': 0.002,
};
const XAI_RENDER_USD = 0.20;
const DEFAULT_RENDER_USD = 0.19;

export function usdToMicros(usd) {
  return Math.max(0, Math.round(Number(usd) * MICROS_PER_USD));
}

export function estimateClassifyCostMicros(model = 'gpt-6-luna') {
  return usdToMicros(CLASSIFY_USD[model] || 0.002);
}

export function estimateRenderCostMicros({
  provider = 'openai',
  model = 'gpt-image-2.6-sunburst',
  quality = 'high',
  size = '1k',
  imageCount = 2,
} = {}) {
  if (provider === 'xai') return usdToMicros(XAI_RENDER_USD);
  const table = IMAGE_OUTPUT_USD[model] || IMAGE_OUTPUT_USD['gpt-image-2.6-sunburst'];
  const sizeRow = table[size] || table['1k'];
  const q = String(quality || 'high').trim() || 'high';
  const output = sizeRow[q] ?? sizeRow.high ?? DEFAULT_RENDER_USD;
  const perImage = IMAGE_INPUT_USD_PER_IMAGE[model] || IMAGE_INPUT_USD_PER_IMAGE['gpt-image-2.6-sunburst'];
  const inputs = Math.max(1, Number(imageCount) || 2) * perImage;
  return usdToMicros(output + inputs + TEXT_INPUT_USD);
}

export function isQuotaOrBillingError(result) {
  const blob = `${result?.code || ''} ${result?.debug?.upstreamCode || ''} ${result?.debug?.upstreamType || ''} ${result?.debug?.upstreamMessage || ''}`.toLowerCase();
  if (result?.code === 'quota') return true;
  if (result?.debug?.upstreamStatus === 429) return true;
  return /quota|billing|insufficient_quota|exceeded.*quota|payment|credit/.test(blob);
}
