/** Date gate for sale URLs on Cloudflare Pages.
 *  Static HTML cannot change at midnight without a rebuild, so this Function
 *  sends old December sale URLs to the January page after the cutoff, and
 *  keeps the January page off the December sale until January 1 Eastern.
 *  `?promo=` preview overrides match src/data/promo.mjs. */

const DECEMBER_ENDS_AT = '2027-01-01T00:00:00-05:00';
const JANUARY_ENDS_AT = '2027-02-01T00:00:00-05:00';
const DECEMBER_END_MS = Date.parse(DECEMBER_ENDS_AT);
const JANUARY_END_MS = Date.parse(JANUARY_ENDS_AT);
const DECEMBER_PATHS = new Set([
  '/pages/december-sale',
  '/pages/december-sale.html',
  '/pages/promotions',
  '/pages/21st-anniversary-sale',
]);
const JANUARY_PATHS = new Set(['/pages/january-sale', '/pages/january-sale.html']);

function promoState(now, search) {
  const value = new URLSearchParams(String(search ?? '').replace(/^\?/, '')).get('promo');
  if (value === 'december' || value === 'january' || value === 'ended') return value;
  const t = now instanceof Date ? now.getTime() : Date.parse(now);
  if (!Number.isFinite(t)) return 'december';
  if (t < DECEMBER_END_MS) return 'december';
  if (t < JANUARY_END_MS) return 'january';
  return 'ended';
}

function normalizePath(pathname) {
  const trimmed = String(pathname || '/').replace(/\/+$/, '');
  return trimmed || '/';
}

export async function onRequest(context) {
  const url = new URL(context.request.url);
  const path = normalizePath(url.pathname);
  const state = promoState(new Date(), url.search);
  if (DECEMBER_PATHS.has(path) && state !== 'december') {
    const dest = new URL('/pages/january-sale', url.origin);
    dest.search = url.search;
    return Response.redirect(dest, 302);
  }
  if (JANUARY_PATHS.has(path) && state === 'december') {
    const dest = new URL('/pages/december-sale', url.origin);
    dest.search = url.search;
    return Response.redirect(dest, 302);
  }
  return context.next();
}
