import type { APIRoute } from 'astro';
import { ALL_ROUTES } from '../data/routes';
// URLs follow astro.config site + base. The demo build stays on GitHub Pages.
// PUBLIC_SITE_MODE=production switches this file to https://foothillsamishfurniture.com.
// PUBLIC_SITE_MODE=staging uses CF_PAGES_URL when set, otherwise https://foothills-site.pages.dev, with base /.
export const GET: APIRoute = ({ site }) => {
  const base = (site?.origin ?? '') + import.meta.env.BASE_URL.replace(/\/$/, '');
  const urls = ALL_ROUTES.map((p) => `<url><loc>${base}${p === '/' ? '/' : p}</loc></url>`).join('');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`, { headers: { 'Content-Type': 'application/xml' } });
};
