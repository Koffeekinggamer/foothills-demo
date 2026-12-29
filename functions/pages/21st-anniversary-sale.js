import { handleSaleRequest } from '../_lib/promo-route.js';

export function onRequest(context) {
  return handleSaleRequest(context);
}
