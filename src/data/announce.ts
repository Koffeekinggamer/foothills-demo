// Announcement bar promo. Date windows live in src/data/promo.mjs.
// `href` is a site path (the base path is added for you). Set `show: false` to hide the promo.
// `label` shows on wide screens; `short` replaces it below 1280px so the bar never wraps awkwardly.
// December copy stays the default export so the December experience is unchanged through Dec 31.
export { DECEMBER_ANNOUNCE as ANNOUNCE, announceFor, promoState } from './promo.mjs';
