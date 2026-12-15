import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { DINING_TABLE_HANDLES, featuredDiningTables } from '../src/data/featured-dining.mjs';

const catalog = JSON.parse(readFileSync(new URL('../src/data/catalog.json', import.meta.url), 'utf8'));
const PRODUCTS = catalog.products;
const COLLECTIONS = catalog.collections;

const TABLES = [
  'almanzo-amish-extendable-top-reclaimed-wood-dining-table',
  'build-your-own-live-edge-table',
  'amish-reclaimed-barnwood-1869-solid-top-dining-table',
  'arts-crafts-pub-table',
];

test('the home page highlights four dining tables from that collection', () => {
  assert.deepEqual(DINING_TABLE_HANDLES, TABLES);
  const feat = featuredDiningTables(PRODUCTS, COLLECTIONS['dining-tables'].products);
  assert.deepEqual(feat.map((piece) => piece.handle), TABLES);
  for (const piece of feat) {
    assert.equal(COLLECTIONS['dining-tables'].products.includes(piece.handle), true, piece.handle);
  }
  const handles = COLLECTIONS['dining-tables'].products;
  const only = Object.fromEntries(handles.slice(0, 4).map((handle) => [handle, PRODUCTS[handle]]));
  const fallback = featuredDiningTables(only, handles);
  assert.deepEqual(fallback.map((piece) => piece.handle), handles.slice(0, 4));

  const home = readFileSync(new URL('../src/pages/index.astro', import.meta.url), 'utf8');
  const section = home.slice(home.indexOf('aria-labelledby="feat-h"'), home.indexOf('<Reviews'));
  assert.match(section, /Gather around the table/);
  assert.match(section, /Dining tables/);
  assert.match(section, /All dining tables/);
  assert.match(section, /\/collections\/dining-tables/);
  assert.match(home, /featuredDiningTables\(PRODUCTS, COLLECTIONS\['dining-tables'\]\.products\)/);
  assert.equal(/[—–]/.test(section), false);
  assert.equal(section.includes('dining-benches'), false);
  assert.equal(section.includes('Pull up a bench'), false);
});
