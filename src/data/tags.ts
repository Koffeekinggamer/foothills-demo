import { FAF_ADS } from './google-ads.mjs';
import { isProduction } from './production-mode.mjs';

/** True only when the production cutover flag is set at build time.
 *  The import.meta.env reads are static on purpose so Vite inlines them. */
export const PRODUCTION = isProduction({
  PUBLIC_SITE_MODE: import.meta.env.PUBLIC_SITE_MODE,
  PUBLIC_ENABLE_LIVE_TAGS: import.meta.env.PUBLIC_ENABLE_LIVE_TAGS,
});

export const PRODUCTION_ORIGIN = 'https://foothillsamishfurniture.com';

/** Live tag IDs (foothillsamishfurniture.com, captured Dec 11, 2026).
 *  Emitted into HTML only when PRODUCTION is true. */
export const TAGS = {
  gtm: 'GTM-K29PP6G',
  /** fullthrottle Launchpad loader. It injects GA4, not GTM. */
  lptm: 'e8b6f8',
  ga4: 'G-ETJNE4J4YG',
  /** Site GA4 property. Configured in the head. gtag.js itself is the Ads tag's loader. */
  ga4Site: 'G-HKCHYPDBEJ',
  metaPixel: '773532643673688',
  nexstar: 'foothillsamishfurniture_vfhwumqwmvvsvda9',
  /** Webchat widget token. Loaded on the demo and in production. Never pass an auto-open flag. */
  podium: '76756e51-28bc-4ccc-8d29-6c6d6f288881',
  omnisend: '65283f058530cf73f8d2ec72',
  /** Foothills' own Google Ads tag. Loaded with the other live tags. */
  ads: FAF_ADS.id,
} as const;
