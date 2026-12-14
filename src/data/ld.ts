import { SITE } from './site';
import { woodLabel, homeOf, type Piece } from './catalog';
import { productIsAmish } from './seo.mjs';

/** Town or hub page. The showroom FurnitureStore is emitted once, in the base layout. */
export function townPageLd(page: { path: string; name: string; description: string; city?: string; region?: string }) {
  const url = `${SITE.origin}${page.path}`;
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${url}#webpage`,
    name: page.name,
    url,
    description: page.description,
    about: { '@id': `${SITE.origin}/#store` },
    ...(page.city ? { spatialCoverage: { '@type': 'City', name: `${page.city}, ${page.region}` } } : {}),
  };
}

export function productLd(p: Piece, image?: string) {
  const blurb = (p.paras.find((t) => t.length > 60 && !/^(call or visit|sku)/i.test(t)) || p.paras[0] || p.title).slice(0, 280);
  return {
    '@type': 'Product', name: p.title, url: `${SITE.origin}/products/${p.handle}`,
    // Local built asset only. Never the Shopify CDN URL in img_src.
    ...(image ? { image } : {}),
    description: productIsAmish(p) ? blurb : `${blurb} This piece is not Amish made.`.slice(0, 320),
    brand: { '@type': 'Brand', name: p.vendor },
    manufacturer: { '@type': 'Organization', name: p.vendor },
    ...(p.wood === 'Your choice' || p.wood === 'Mattress' ? {} : { material: woodLabel(p.wood) }),
    category: `Furniture > ${homeOf(p).label}`,
    // Built-to-order pricing: live site shows "call for price", so no Offer price is published.
    offers: { '@type': 'Offer', availability: 'https://schema.org/MadeToOrder', seller: { '@id': `${SITE.origin}/#store` }, url: `${SITE.origin}/products/${p.handle}` },
  };
}
