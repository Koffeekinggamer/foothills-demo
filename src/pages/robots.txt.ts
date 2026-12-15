import type { APIRoute } from 'astro';
import { robotsTxt } from '../data/seo.mjs';
import { PRODUCTION, PRODUCTION_ORIGIN } from '../data/tags';

/** Demo and staging builds disallow every crawler. Production allows search and AI crawlers and points at the apex sitemap. */
export const GET: APIRoute = () => {
  const body = robotsTxt(PRODUCTION, PRODUCTION_ORIGIN);
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
