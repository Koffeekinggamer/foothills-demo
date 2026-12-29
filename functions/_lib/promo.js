/** Same Eastern cutoffs as src/data/promo.mjs. Pages Functions cannot
 *  import from src/, so this copy stays in lockstep through tests. */

export const DECEMBER_ENDS_AT = '2027-01-01T00:00:00-05:00';
export const JANUARY_ENDS_AT = '2027-02-01T00:00:00-05:00';

const DECEMBER_END_MS = Date.parse(DECEMBER_ENDS_AT);
const JANUARY_END_MS = Date.parse(JANUARY_ENDS_AT);
const PHASES = ['december', 'january', 'neutral'];
export const PRODUCTION_HOSTS = ['foothillsamishfurniture.com', 'www.foothillsamishfurniture.com'];

export const JANUARY_COPY = {
  title: 'January sale: buy more, save more',
  description: 'Visit our Landrum, SC showroom this January. Buy more, save more, plus 30% to 50% off select pieces through January 31, 2027. Book a visit.',
};

export const JANUARY_ENDED_COPY = {
  title: 'January promotion ended',
  description: 'The January promotion has ended. Visit our Landrum, SC showroom or book a visit.',
};

export function isProductionHost(hostname = '') {
  return PRODUCTION_HOSTS.includes(String(hostname || '').trim().toLowerCase());
}

export function promoQueryOverride(search = '', hostname = '') {
  if (isProductionHost(hostname)) return null;
  const raw = String(search ?? '');
  const query = raw.startsWith('?') ? raw.slice(1) : raw;
  const value = new URLSearchParams(query).get('promo');
  if (PHASES.includes(value)) return value;
  return null;
}

export function scheduledPromoPhase(now = new Date()) {
  const t = now instanceof Date ? now.getTime() : Date.parse(now);
  if (!Number.isFinite(t)) return 'december';
  if (t < DECEMBER_END_MS) return 'december';
  if (t < JANUARY_END_MS) return 'january';
  return 'neutral';
}

export function promoPhase(now = new Date(), search = '', hostname = '') {
  return promoQueryOverride(search, hostname) || scheduledPromoPhase(now);
}

export function stripSiteBase(pathname = '') {
  const path = String(pathname || '');
  if (path === '/foothills-demo' || path.startsWith('/foothills-demo/')) {
    return path.slice('/foothills-demo'.length) || '/';
  }
  return path || '/';
}

export function saleRedirect(pathname, phase, search = '', hostname = '') {
  const path = stripSiteBase(pathname).replace(/\.html$/, '').replace(/\/$/, '') || '/';
  const override = promoQueryOverride(search, hostname);
  const decemberPaths = ['/pages/december-sale', '/pages/21st-anniversary-sale', '/pages/promotions'];
  if (decemberPaths.includes(path) && phase !== 'december') {
    return '/pages/january-sale';
  }
  if (path === '/pages/january-sale' && phase === 'december' && override !== 'january') {
    return '/pages/december-sale';
  }
  return null;
}

export function rewriteSitemap(xml, phase) {
  const text = String(xml);
  if (phase === 'december') return text;
  if (phase === 'neutral') {
    return text.replace(/<url><loc>[^<]*\/pages\/(?:december-sale|january-sale)<\/loc><\/url>/g, '');
  }
  return text.replace(/\/pages\/december-sale/g, '/pages/january-sale');
}

export function januaryTitle(phase) {
  return phase === 'neutral'
    ? 'January promotion ended | Foothills Amish Furniture'
    : 'January sale: buy more, save more | Foothills';
}
