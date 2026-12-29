/** Sitewide promotion windows in Eastern Time.
 *  December Sale stays through December 31, 2026.
 *  January promotion runs from midnight Eastern on January 1, 2027
 *  through January 31, 2027.
 *  From midnight Eastern on February 1, 2027 the banner falls back
 *  to a neutral showroom visit message.
 *  `?promo=december`, `?promo=january`, and `?promo=neutral` force a
 *  state on local and preview hosts. The production domain ignores
 *  that query so an expired sale cannot be brought back. */

export const DECEMBER_ENDS_AT = '2027-01-01T00:00:00-05:00';
export const JANUARY_ENDS_AT = '2027-02-01T00:00:00-05:00';

const DECEMBER_END_MS = Date.parse(DECEMBER_ENDS_AT);
const JANUARY_END_MS = Date.parse(JANUARY_ENDS_AT);

export const PROMO_PHASES = ['december', 'january', 'neutral'];
export const PRODUCTION_HOSTS = ['foothillsamishfurniture.com', 'www.foothillsamishfurniture.com'];

export const PROMOS = {
  december: {
    label: 'December Sale: 20% off storewide. Through December 31.',
    short: 'December Sale: 20% off',
    href: '/pages/december-sale',
  },
  january: {
    label: 'January: Buy more, save more. Plus 30% to 50% off select pieces.',
    short: 'January: Buy more, save more',
    href: '/pages/january-sale',
  },
  neutral: {
    label: 'Landrum showroom: Monday to Saturday, 10 a.m. to 5 p.m. Book a visit',
    short: 'Book a showroom visit',
    href: '/pages/book',
  },
};

export const JANUARY_COPY = {
  title: 'January sale: buy more, save more',
  description: 'Visit our Landrum, SC showroom this January. Buy more, save more, plus 30% to 50% off select pieces through January 31, 2027. Book a visit.',
  heading: 'New year, bigger savings.',
  body: 'This January, the more you buy, the more you save. Plus, enjoy 30% to 50% off select pieces during our Inventory Reduction Sale, through January 31, 2027. Visit our showroom in Landrum, SC or book a visit.',
  finePrint: 'See showroom for details.',
  eventName: 'January: Buy more, save more. Plus 30% to 50% off select pieces.',
};

export const JANUARY_ENDED_COPY = {
  title: 'January promotion ended',
  description: 'The January promotion has ended. Visit our Landrum, SC showroom or book a visit.',
  heading: 'This promotion has ended.',
  body: 'The January promotion has ended. Visit our showroom in Landrum, SC or book a visit.',
};

const SALE_PATHS = {
  december: ['/pages/december-sale', '/pages/21st-anniversary-sale', '/pages/promotions'],
  january: ['/pages/january-sale'],
};

export function isProductionHost(hostname = '') {
  return PRODUCTION_HOSTS.includes(String(hostname || '').trim().toLowerCase());
}

export function promoQueryOverride(search = '', hostname = '') {
  if (isProductionHost(hostname)) return null;
  const raw = String(search ?? '');
  const query = raw.startsWith('?') ? raw.slice(1) : raw;
  const value = new URLSearchParams(query).get('promo');
  if (PROMO_PHASES.includes(value)) return value;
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
  if (SALE_PATHS.december.includes(path) && phase !== 'december') {
    return '/pages/january-sale';
  }
  if (SALE_PATHS.january.includes(path) && phase === 'december' && override !== 'january') {
    return '/pages/december-sale';
  }
  return null;
}

export function promoCopyBlob() {
  return [
    ...Object.values(PROMOS).flatMap((promo) => [promo.label, promo.short, promo.href]),
    ...Object.values(JANUARY_COPY),
    ...Object.values(JANUARY_ENDED_COPY),
  ].join('\n');
}

/** Blocking head script: same cutoffs and query override as promoPhase. */
export function promoBootScript() {
  const payload = {
    decemberEnd: DECEMBER_ENDS_AT,
    januaryEnd: JANUARY_ENDS_AT,
    januaryTitle: 'January sale: buy more, save more | Foothills',
    januaryDescription: JANUARY_COPY.description,
    endedTitle: 'January promotion ended | Foothills Amish Furniture',
    endedDescription: JANUARY_ENDED_COPY.description,
    productionHosts: PRODUCTION_HOSTS,
  };
  return `(function(){try{var C=${JSON.stringify(payload)};var host=String(location.hostname||"").toLowerCase();var prod=C.productionHosts.indexOf(host)!==-1;var q=null;if(!prod){try{q=new URLSearchParams(location.search).get("promo")}catch(e){}}var phase=q==="december"||q==="january"||q==="neutral"?q:(Date.now()<Date.parse(C.decemberEnd)?"december":Date.now()<Date.parse(C.januaryEnd)?"january":"neutral");var html=document.documentElement;html.setAttribute("data-promo",phase);function base(){var p=location.pathname;return p==="/foothills-demo"||p.indexOf("/foothills-demo/")===0?"/foothills-demo":""}function bare(p){if(p==="/foothills-demo"||p.indexOf("/foothills-demo/")===0)p=p.slice("/foothills-demo".length)||"/";return p.replace(/\\.html$/,"").replace(/\\/$/,"")||"/"}var path=bare(location.pathname);var sale=path==="/pages/december-sale"||path==="/pages/21st-anniversary-sale"||path==="/pages/promotions";if(sale&&phase!=="december"){location.replace(base()+"/pages/january-sale"+location.search);return}if(path==="/pages/january-sale"&&phase==="december"&&q!=="january"){location.replace(base()+"/pages/december-sale"+location.search);return}function seo(){if(path!=="/pages/january-sale")return;var ended=phase==="neutral";document.title=ended?C.endedTitle:C.januaryTitle;var description=ended?C.endedDescription:C.januaryDescription;[["meta[name=\\"description\\"]","content",description],["meta[property=\\"og:description\\"]","content",description],["meta[name=\\"twitter:description\\"]","content",description],["meta[property=\\"og:title\\"]","content",document.title],["meta[name=\\"twitter:title\\"]","content",document.title]].forEach(function(row){var el=document.querySelector(row[0]);if(el)el.setAttribute(row[1],row[2])});var robots=document.querySelector('meta[name="robots"]');var site=html.getAttribute("data-robots");if(robots&&site)robots.setAttribute("content",phase==="december"?"noindex,nofollow":site);document.querySelectorAll('script[type="application/ld+json"][data-promo-show]').forEach(function(el){if(el.getAttribute("data-promo-show")!==phase)el.parentNode.removeChild(el)})}if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",seo);else seo()}catch(e){}})();`;
}
