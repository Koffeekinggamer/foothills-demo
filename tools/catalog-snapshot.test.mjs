import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { collectionPageCount, collectionPagePath } from '../src/data/paging.mjs';

const catalog = JSON.parse(readFileSync(new URL('../src/data/catalog.json', import.meta.url), 'utf8'));
const meta = JSON.parse(readFileSync(new URL('../src/data/catalog-meta.json', import.meta.url), 'utf8'));
const products = catalog.products;
const excluded = [
  'appointment',
  '60-minute-foothills-cabinetry-appointment',
  'mbc-60-minute-cabinetry-appointment',
];

const discontinued = [
  'asheville-leg-table',
  'paris-trestle-dining-table-w-2-self-storing-leaves',
  'timber-ridge-trestle-dining-table-w-2-self-storing-leaves',
  'kingsley-pedestal-table',
  'kingsley-solid-wood-amish-dining-collection',
  'west-lake-mission-swivel-amish-barstool',
  'west-lake-mission-amish-dining-chair',
  'west-lake-mission-amish-bench-with-back',
  'west-lake-mission-amish-barstool',
  'roosevelt-side-amish-chair',
  'mill-valley-mission-amish-barstool',
  'mill-valley-amish-dining-chair',
  'mesa-swivel-amish-barstool',
  'mesa-mission-amish-dining-chair',
  'mesa-amish-barstool',
  'lavega-mission-amish-barstool',
  'lavega-amish-dining-chair',
  'kensington-mission-amish-dining-chair',
  'katana-amish-dining-chair',
  'jumbo-bent-paddle-amish-dining-chair',
  'heritage-mission-amish-dining-chair',
  'heritage-mission-amish-barstool',
  'haven-amish-bar-chair',
  'harvest-highback-amish-dining-chair',
  'harvest-french-country-amish-barstool',
  'harvest-backless-amish-barstool',
  'harvest-amish-dining-chair',
  'escalon-amish-dining-chair',
  'elridge-mission-amish-dining-chair',
  'elridge-amish-barstool',
  'douglas-mission-amish-dining-chair',
  'douglas-mission-amish-barstool',
  'courthouse-amish-dining-chair',
  'country-sheaf-amish-dining-chair',
  'country-sheaf-amish-barstool-with-swivel',
  'chesapeake-stationary-amish-barstool',
  'chesapeake-mission-amish-dining-chair',
  'benjamin-amish-dining-chair',
  'arlington-amish-dining-chair',
  'smith-brothers-chair-961',
  'smith-brothers-ottoman-961',
  'smith-brothers-stationary-chair-259',
  'smith-brothers-ottoman-259',
];

test('snapshot matches the public product list, with appointment URLs redirected', () => {
  assert.equal(meta.live_products, 1973);
  assert.equal(Object.keys(products).length, 1927);
  assert.equal(Object.keys(catalog.collections).length, 51);
  for (const c of Object.values(catalog.collections)) {
    assert.equal(c.products.length, c.total, c.handle);
  }
  assert.equal(catalog.collections.appointment, undefined);
  for (const handle of excluded) assert.equal(products[handle], undefined, handle);
  for (const handle of discontinued) {
    assert.equal(products[handle], undefined, handle);
    for (const collection of Object.values(catalog.collections)) {
      assert.equal(collection.products.includes(handle), false, `${collection.handle} ${handle}`);
    }
  }
  assert.equal(JSON.stringify(products).includes('cdn.shopify.com'), false);
  const routes = new Set(Object.keys(products).map((handle) => `/products/${handle}`));
  for (const [handle, collection] of Object.entries(catalog.collections)) {
    const pages = collectionPageCount(collection.products.length);
    for (let page = 1; page <= pages; page += 1) routes.add(collectionPagePath(handle, page));
  }
  for (const handle of discontinued) {
    assert.equal(routes.has(`/products/${handle}`), false, handle);
  }
  for (const handle of [
    'smith-brothers-sectional-259',
    'smith-brothers-large-sofa-259',
    'smith-brothers-259-c-fabric-sectional-559-fabric-swivel-chair',
  ]) {
    assert.equal(products[handle] !== undefined, true, handle);
    assert.equal(routes.has(`/products/${handle}`), true, handle);
  }
  assert.equal(routes.has('/collections/amish-hardwood-furniture/page/34'), false);
  assert.equal(routes.has('/collections/amish-hardwood-furniture/page/33'), true);
});

test('every product image has alt text and a file on this site', () => {
  let shopify = 0;
  let generated = 0;
  for (const p of Object.values(products)) {
    assert.equal(p.price, undefined, p.handle);
    if (!p.image) continue;
    assert.equal(p.image.startsWith('catalog/'), true, p.handle);
    assert.equal(existsSync(new URL('../public/' + p.image, import.meta.url)), true, p.image);
    if (p.thumb) assert.equal(existsSync(new URL('../public/' + p.image.replace(/\.webp$/, '-480.webp'), import.meta.url)), true, p.handle);
    assert.ok(p.alt && p.alt.trim(), p.handle);
    assert.ok(p.alt.length <= 125, p.handle + ' ' + p.alt.length);
    assert.equal(/^(image|photo|picture) of\b/i.test(p.alt), false, p.alt);
    if (p.alt_source === 'shopify') shopify += 1;
    else if (p.alt_source === 'generated') {
      generated += 1;
      assert.equal(/[\u2013\u2014-]/.test(p.alt), false, p.handle + ' ' + p.alt);
    } else assert.fail(p.handle + ' ' + p.alt_source);
  }
  assert.equal(shopify, 0);
  assert.equal(generated, 1927);
  console.log(`alt from Shopify ${shopify}, generated ${generated}`);
});
