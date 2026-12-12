/** Single production cutover switch. Shared by astro.config.mjs and the pages.
 *
 *  Turn the live site on by setting either variable for the Cloudflare Pages
 *  production build (never for the GitHub Pages demo):
 *    PUBLIC_SITE_MODE=production
 *    PUBLIC_ENABLE_LIVE_TAGS=true
 *
 *  Unset, empty, or any other value keeps noindex,nofollow and inert tags.
 */
export function isProduction(env = process.env) {
  const mode = String(env.PUBLIC_SITE_MODE ?? '').trim().toLowerCase();
  const tags = String(env.PUBLIC_ENABLE_LIVE_TAGS ?? '').trim().toLowerCase();
  return mode === 'production' || tags === 'true';
}
