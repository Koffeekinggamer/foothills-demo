import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';

const catalog = JSON.parse(readFileSync(new URL('../src/data/catalog.json', import.meta.url), 'utf8'));
const heroSrc = readFileSync(new URL('../src/data/collhero.ts', import.meta.url), 'utf8');
const block = heroSrc.split('export const HERO')[1].split('export function')[0];
const heroes = new Map();
for (const m of block.matchAll(/'([^']+)': \['([^']+)', '([^']+)'\]/g)) heroes.set(m[1], [m[2], m[3]]);

/** Storefront-visible counts from the foothillsamish.com audit (not Shopify admin totals). */
const VISIBLE = {
  "bedroom-accent-furniture": 26,
  "bedroom-armoires-wardrobes": 24,
  "amish-bedroom-furniture": 399,
  "bedroom-sets": 28,
  "beds": 57,
  "bookcases-book-cabinets": 68,
  "chest-of-drawers": 83,
  "chests-trunks": 9,
  "office-tables": 10,
  "curio-cabinets": 13,
  "desks": 81,
  "dining-benches": 37,
  "buffets": 56,
  "dining-chairs": 328,
  "hutches": 32,
  "amish-dining-room-furniture": 593,
  "dining-sets": 40,
  "dining-tables": 88,
  "dressers": 59,
  "entertainment-centers": 20,
  "file-cabinets": 28,
  "amish-hardwood-furniture": 1592,
  "islands": 4,
  "mattresses": 16,
  "nightstands": 74,
  "occasional-tables": 129,
  "office-chairs": 24,
  "credenzas": 24,
  "amish-office-furniture": 255,
  "office-furniture-collections": 18,
  "office-hutches": 10,
  "amish-outdoor-furniture": 86,
  "poly-outdoor-benches": 7,
  "poly-outdoor-chairs": 15,
  "poly-outdoor-furniture-accessories": 9,
  "poly-outdoor-rockers-gliders": 26,
  "poly-outdoor-swings": 10,
  "poly-outdoor-tables": 15,
  "tv-stands-media-consoles": 74,
  "amish-upholstery": 17,
  "wine-cabinets": 16,
  "living-room-chairs-recliners": 83,
  "living-room-accent-furniture": 109,
  "living-room-furniture": 627,
  "living-room-collections": 40,
  "ottomans": 96,
  "reclaimed-wood-dining-furniture": 133,
  "rockers-gliders": 17,
  "smith-brothers-upholstery": 247,
  "sofas-loveseats": 45,
  "mckinley-upholstery": 0
};

test('each collection has its own hero image, alt text, and visible product count', () => {
  const cols = catalog.collections;
  assert.equal(Object.keys(cols).length, 51);
  assert.equal(heroes.size, 51);
  assert.equal(heroSrc.includes('% pool'), false);
  const seen = new Map();
  for (const [handle, c] of Object.entries(cols)) {
    assert.equal(c.total, VISIBLE[handle], handle + ' total');
    const hit = heroes.get(handle);
    assert.ok(hit, 'missing hero ' + handle);
    const [name, alt] = hit;
    assert.equal(name, 'coll-' + handle, handle);
    assert.ok(alt.trim().length > 20, handle + ' alt');
    const file = new URL('../src/assets/img/' + name + '.jpg', import.meta.url);
    assert.equal(existsSync(file), true, name);
    const hash = createHash('sha256').update(readFileSync(file)).digest('hex');
    assert.equal(seen.has(hash), false, handle + ' reuses ' + seen.get(hash));
    seen.set(hash, handle);
  }
  assert.equal(cols['amish-hardwood-furniture'].title, 'Amish Hardwood Furniture');
  assert.equal(cols['amish-hardwood-furniture'].total, 1592);
  assert.equal(cols['smith-brothers-upholstery'].title, 'Smith Brothers Upholstery');
  assert.equal(cols['smith-brothers-upholstery'].total, 247);
  assert.equal(cols['amish-upholstery'].title, 'Amish Upholstery');
  assert.equal(cols['amish-upholstery'].total, 17);
  for (const h of ['amish-hardwood-furniture', 'smith-brothers-upholstery', 'amish-upholstery']) {
    assert.equal(cols[h].parent, null);
    assert.ok(cols[h].products.length >= 5, h);
    assert.match(cols[h].description, /<p[\s>]/, h);
    for (const ph of cols[h].products) {
      const prod = catalog.products[ph];
      assert.ok(prod, ph);
      const img = new URL('../public/' + prod.image, import.meta.url);
      assert.equal(existsSync(img), true, prod.image);
      assert.ok(prod.alt && prod.alt.trim(), ph);
    }
  }
  assert.equal(cols.appointment, undefined);
  assert.equal(cols['mckinley-upholstery'].title, 'McKinley Upholstery');
  assert.equal(cols['mckinley-upholstery'].total, 0);
  assert.equal(cols['mckinley-upholstery'].products.length, 0);
  assert.equal(cols['mckinley-upholstery'].parent, null);
  assert.doesNotMatch(heroes.get('mckinley-upholstery')[1], /[\u2013\u2014-]/);
});
