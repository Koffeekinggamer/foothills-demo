/** Empty alt is allowed only for these ids, via data-decorative on the img. */
export const DECORATIVE_IMAGES = [
  { id: 'mega-menu', reason: 'Room photo in the header menu. The links beside it name the room.' },
  { id: 'menu-logo', reason: 'Logo in the mobile menu. The header logo already uses the store name as its alt text.' },
  { id: 'gallery-thumb', reason: 'Small copy of a gallery photo. The button names it and the large photo carries the alt text.' },
  { id: 'inquiry-prefill', reason: 'Tiny product photo in the inquiry form, next to the product name.' },
  { id: 'collection-index-card', reason: 'Collection card photo. The heading names the collection and the image link is hidden from assistive tech.' },
  { id: 'tracking-pixel', reason: 'Single tracking pixel, not a content image. It is present only on the production build.' },
];

export const DECORATIVE_IDS = DECORATIVE_IMAGES.map((d) => d.id);
