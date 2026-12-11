import { defineConfig } from 'astro/config';
import { isProduction } from './src/data/production-mode.mjs';

// Static site. No integrations, no UI frameworks.
// GitHub Pages demo (default): site + base below, noindex, tags inert.
// Cloudflare production: PUBLIC_SITE_MODE=production (or PUBLIC_ENABLE_LIVE_TAGS=true)
// switches the origin, base, robots, and live tags together. Do not set that on the demo workflow.
const production = isProduction();
export default defineConfig({
  site: production ? 'https://foothillsamishfurniture.com' : 'https://koffeekinggamer.github.io',
  base: production ? '/' : '/foothills-demo',
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'file', inlineStylesheets: 'always', assets: '_assets' },
  image: { responsiveStyles: false },
  compressHTML: true,
  devToolbar: { enabled: false },
  // Explicit modern CSS targets so the minifier keeps unprefixed backdrop-filter for Chrome.
  vite: { build: { cssTarget: ['chrome111', 'edge111', 'firefox111', 'safari16.4'] } },
});
