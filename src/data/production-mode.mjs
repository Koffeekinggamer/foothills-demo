/** Deploy mode shared by astro.config.mjs and the pages.
 *
 *  GitHub Pages demo (default): base /foothills-demo, noindex, tags inert.
 *  Cloudflare Pages preview: PUBLIC_SITE_MODE=staging
 *    base /, site from CF_PAGES_URL (else https://foothills-site.pages.dev),
 *    noindex, tags inert. Live tags stay off even if PUBLIC_ENABLE_LIVE_TAGS is set.
 *  Cloudflare production: either of these, never on the demo or the preview:
 *    PUBLIC_SITE_MODE=production
 *    PUBLIC_ENABLE_LIVE_TAGS=true
 */
const DEMO_ORIGIN = 'https://koffeekinggamer.github.io';
const DEMO_BASE = '/foothills-demo';
const STAGING_ORIGIN = 'https://foothills-site.pages.dev';
const PRODUCTION_ORIGIN = 'https://foothillsamishfurniture.com';

export function siteMode(env = process.env) {
  const mode = String(env.PUBLIC_SITE_MODE ?? '').trim().toLowerCase();
  const tags = String(env.PUBLIC_ENABLE_LIVE_TAGS ?? '').trim().toLowerCase();
  if (mode === 'staging') return 'staging';
  if (mode === 'production' || tags === 'true') return 'production';
  return 'demo';
}

export function isProduction(env = process.env) {
  return siteMode(env) === 'production';
}

export function siteOrigin(env = process.env) {
  const mode = siteMode(env);
  if (mode === 'production') return PRODUCTION_ORIGIN;
  if (mode === 'staging') {
    const cf = String(env.CF_PAGES_URL ?? '').trim().replace(/\/+$/, '');
    if (/^https:\/\//i.test(cf)) return cf;
    return STAGING_ORIGIN;
  }
  return DEMO_ORIGIN;
}

export function siteBase(env = process.env) {
  return siteMode(env) === 'demo' ? DEMO_BASE : '/';
}
