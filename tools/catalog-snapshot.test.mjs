import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';

const catalog = JSON.parse(readFileSync(new URL('../src/data/catalog.json', import.meta.url), 'utf8'));
const meta = JSON.parse(readFileSync(new URL('../src/data/catalog-meta.json', import.meta.url), 'utf8'));
const products = catalog.products;
const excluded = [
  'appointment',
  '60-minute-foothills-cabinetry-appointment',
  'mbc-60-minute-cabinetry-appointment',
];

test('snapshot matches the public product list, with appointment URLs redirected', () => {
  assert.equal(meta.live_products, 1973);
  assert.equal(Object.keys(products).length, 1970);
  assert.equal(Object.keys(catalog.collections).length, 51);
  for (const c of Object.values(catalog.collections)) {
    assert.equal(c.products.length, c.total, c.handle);
  }
  assert.equal(catalog.collections.appointment, undefined);
  for (const handle of excluded) assert.equal(products[handle], undefined, handle);
  assert.equal(JSON.stringify(products).includes('cdn.shopify.com'), false);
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
  assert.equal(generated, 1970);
  console.log(`alt from Shopify ${shopify}, generated ${generated}`);
});
