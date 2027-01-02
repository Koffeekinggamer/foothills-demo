/* Site-wide GA4 bridge.
   Older events are pushed to dataLayer as plain objects ({ event: "click_to_call", ... }).
   gtag ignores plain objects and the GTM container has no GA4 tag, so they never reached GA4.
   This wraps dataLayer.push and forwards those known events through gtag('event', ...).
   It also reports product gallery views. */
import { forwardLegacyEvent, trackEvent } from '../data/analytics.mjs';

const layer = (window.dataLayer = window.dataLayer || []);
if (!layer.__fafGa4Bridge) {
  const originalPush = layer.push;
  layer.push = function (...entries) {
    const result = originalPush.apply(this, entries);
    for (const entry of entries) {
      try { forwardLegacyEvent(entry, window); } catch { /* analytics never breaks the page */ }
    }
    return result;
  };
  Object.defineProperty(layer, '__fafGa4Bridge', { value: true });
  // Events pushed before this module ran (none today, but cheap to cover).
  for (const entry of Array.prototype.slice.call(layer)) {
    try { forwardLegacyEvent(entry, window); } catch { /* ignore */ }
  }
}

/* Product gallery: report the image shown first, then each thumbnail the shopper opens.
   image_type comes from data-image-type on the thumbnail ("builder_photo" today,
   "room_scene" once generated room photos are added). */
const galleryMain = document.querySelector('.gallery__main');
const productSlug = document.body.getAttribute('data-product') || '';
if (galleryMain && productSlug) {
  const thumbs = Array.prototype.slice.call(document.querySelectorAll('.gallery__thumbs button'));
  const typeOf = (index) => (thumbs[index] && thumbs[index].getAttribute('data-image-type'))
    || galleryMain.getAttribute('data-image-type')
    || 'builder_photo';
  const report = (index) => trackEvent('product_image_view', {
    product_slug: productSlug,
    image_type: typeOf(index),
    image_index: index + 1,
  }, window);
  report(0);
  thumbs.forEach((button, index) => button.addEventListener('click', () => report(index)));
}
