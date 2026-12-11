import type { APIRoute } from 'astro';
import { PRODUCTION, PRODUCTION_ORIGIN } from '../data/tags';

/** Demo builds disallow every crawler. Production allows the site and points at the apex sitemap. */
export const GET: APIRoute = () => {
  const body = PRODUCTION
    ? `User-agent: *\nAllow: /\nDisallow: /booking-embed-placeholder.html\n\nSitemap: ${PRODUCTION_ORIGIN}/sitemap.xml\n`
    : 'User-agent: *\nDisallow: /\n';
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
