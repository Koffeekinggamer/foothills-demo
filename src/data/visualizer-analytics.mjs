/** GA4 payloads for See It in My Space wood and two-tone choices.
 *  Values are finish ids and the product handle. Names, emails, phones, and photos stay off the event. */

import { NATURAL_STAIN_ID } from './table-stains.mjs';
import { TWO_TONE_ID, isTwoToneFinish } from './visualizer-two-tone.mjs';

export function topFinishParam(top, topStain) {
  const species = String(top || '').trim();
  const stain = String(topStain || NATURAL_STAIN_ID).trim() || NATURAL_STAIN_ID;
  if (!species) return '';
  return stain === NATURAL_STAIN_ID ? species : `${species}:${stain}`;
}

export function woodSelectedParams({ species, stain, productSlug } = {}) {
  const wood = String(species || '').trim();
  return {
    species: wood,
    stain: wood === 'as-shown' ? '' : String(stain || NATURAL_STAIN_ID),
    product_slug: String(productSlug || '').trim(),
    is_two_tone: isTwoToneFinish(wood),
  };
}

export function twoToneSelectedParams({ top, topStain, base, productSlug } = {}) {
  return {
    top_finish: topFinishParam(top, topStain),
    base_finish: String(base || '').trim(),
    product_slug: String(productSlug || '').trim(),
  };
}

export function trackGa4Event(name, params, host = globalThis) {
  const gtag = host && host.gtag;
  if (typeof gtag !== 'function') return false;
  try {
    gtag('event', name, params);
    return true;
  } catch {
    return false;
  }
}

export function trackWoodSelected(choice, host = globalThis) {
  return trackGa4Event('wood_selected', woodSelectedParams(choice), host);
}

export function trackTwoToneSelected(choice, host = globalThis) {
  if (!choice || !choice.top || !choice.base) return false;
  return trackGa4Event('two_tone_selected', twoToneSelectedParams(choice), host);
}

export { TWO_TONE_ID };
