import { handleSitemapRequest } from './_lib/promo-route.js';

export function onRequest(context) {
  return handleSitemapRequest(context);
}
