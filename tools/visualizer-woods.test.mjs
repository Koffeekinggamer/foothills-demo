import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { finishesForTable, offeredFinishIds, WOOD_FINISHES } from '../src/data/visualizer.mjs';
import { TABLE_FINISH_IDS, finishAllowed } from '../functions/_lib/table-woods.js';

const catalog = JSON.parse(readFileSync(new URL('../src/data/catalog.json', import.meta.url), 'utf8'));
const KEEP = 'as-shown';

function product(handle) {
  return catalog.products[handle];
}

test('tables with no species data only offer keep shown wood and stain', () => {
  const asheville = finishesForTable(product('asheville-leg-table'));
  assert.deepEqual(asheville.map((row) => row.id), [KEEP]);
  const berkshire = finishesForTable(product('berkshire-leg-dining-table'));
  assert.deepEqual(berkshire.map((row) => row.id), [KEEP]);
  assert.equal(finishAllowed('asheville-leg-table', 'cherry'), false);
  assert.equal(finishAllowed('asheville-leg-table', KEEP), true);
});

test('offered species come from catalog copy and pictured wood, not a guessed full list', () => {
  const arts = offeredFinishIds(product('arts-crafts-pub-table'));
  assert.deepEqual(arts, ['oak', 'cherry', 'quarter-sawn-white-oak', 'brown-maple']);
  const artsFinishes = finishesForTable(product('arts-crafts-pub-table')).map((row) => row.id);
  assert.equal(artsFinishes[0], KEEP);
  assert.equal(artsFinishes.includes('cherry'), true);
  assert.equal(artsFinishes.includes('hickory'), false);
  assert.equal(artsFinishes.includes('natural-walnut'), false);
  assert.equal(artsFinishes.includes('painted-two-tone'), false);

  const liveEdge = offeredFinishIds(product('build-your-own-live-edge-table'));
  assert.equal(liveEdge.includes('cherry'), true);
  assert.equal(liveEdge.includes('hickory'), true);
  assert.equal(liveEdge.includes('spalted-maple'), true);
  assert.equal(liveEdge.includes('natural-walnut'), true);
  assert.equal(liveEdge.includes('brown-maple'), false);

  const almanzo = offeredFinishIds(product('almanzo-amish-solid-top-reclaimed-wood-dining-table'));
  assert.deepEqual(almanzo, ['rustic-reclaimed']);
  assert.equal(finishesForTable(product('almanzo-amish-solid-top-reclaimed-wood-dining-table')).some((row) => row.id === 'cherry'), false);

  const xavier = offeredFinishIds(product('xavier-trestle-table'));
  assert.deepEqual(xavier, ['natural-walnut']);

  const maple = offeredFinishIds(product('round-single-pedestal-table'));
  assert.deepEqual(maple, ['brown-maple']);
  assert.equal(maple.includes('painted-two-tone'), false);

  const carlisle = finishesForTable(product('carlisle-round-table')).map((row) => row.id);
  assert.equal(carlisle.includes('brown-maple'), true);
  assert.equal(carlisle.includes('painted-two-tone'), true);
  assert.equal(carlisle.includes('cherry'), false);

  const traditions = offeredFinishIds(product('old-traditions-amish-table'));
  assert.equal(traditions.includes('rustic-reclaimed'), true);
  assert.equal(traditions.includes('painted-two-tone'), true);
  assert.equal(finishAllowed('arts-crafts-pub-table', 'painted-two-tone'), false);
  assert.equal(finishAllowed('carlisle-round-table', 'painted-two-tone'), true);
  assert.equal(finishAllowed('asheville-leg-table', 'painted-two-tone'), false);
});

test('server finish map matches catalog offering for every dining table', () => {
  const handles = catalog.collections['dining-tables'].products;
  for (const handle of handles) {
    const offered = offeredFinishIds(product(handle));
    assert.deepEqual(TABLE_FINISH_IDS[handle] || [], offered, handle);
    assert.equal(finishAllowed(handle, KEEP), true, handle);
    assert.equal(finishAllowed(handle, 'pine'), false, handle);
    if (!offered.includes('cherry')) assert.equal(finishAllowed(handle, 'cherry'), false, handle);
  }
});

test('finish labels stay free of em dashes and en dashes', () => {
  for (const finish of WOOD_FINISHES) {
    assert.equal(/[\u2013\u2014]/.test(finish.label), false, finish.id);
  }
});
