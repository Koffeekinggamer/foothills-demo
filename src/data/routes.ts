import { COLLECTIONS, PRODUCTS, ROOMS } from './catalog';
import { PAGES } from './pagecfg';
import { LOCAL } from './local';
import { collectionPageCount, collectionPagePath } from './paging.mjs';
import { HUB, TOWNS } from './towns';
/** Every route in the demo (root-relative, no base). Used by the sitemaps. */
export const STATIC_PAGES: [string, string][] = [
  ['Home', '/'], ['Search', '/search'], ['See It in My Space', '/see-it-in-my-space'], ['Contact & visit', '/pages/contact-us'], ['Book an appointment', '/pages/book'], ['Our team', '/pages/our-team'],
  ['Custom cabinetry', '/pages/cabinetry-page'], ['December sale', '/pages/december-sale'], ['Shop furniture', '/collections'],
];
export const PAGE_ROUTES: [string, string, string][] = [
  ...Object.entries(PAGES).map(([h, c]) => [c.crumb, `/pages/${h}`, c.kind === 'local' ? 'Nearby' : c.group] as [string, string, string]),
  ...LOCAL.map((l) => [l.crumb, `/pages/${l.handle}`, 'Nearby'] as [string, string, string]),
  [HUB.crumb, `/${HUB.slug}`, 'Nearby'],
  ...TOWNS.map((t) => [t.crumb, `/${t.slug}`, 'Nearby'] as [string, string, string]),
];
export const ALL_ROUTES: string[] = [
  ...STATIC_PAGES.map(([, p]) => p), ...PAGE_ROUTES.map(([, p]) => p), '/sitemap', '/llms.txt', '/llms-full.txt',
  ...Object.keys(COLLECTIONS).flatMap((h) => {
    const pages = collectionPageCount(COLLECTIONS[h].products.length);
    return Array.from({ length: pages }, (_, i) => collectionPagePath(h, i + 1));
  }),
  ...Object.keys(PRODUCTS).map((h) => `/products/${h}`),
];
export { ROOMS };
