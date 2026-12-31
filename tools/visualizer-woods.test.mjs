import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import sharp from 'sharp';
import { finishesForTable, offeredFinishIds, WOOD_FINISHES } from '../src/data/visualizer.mjs';
import { TABLE_FINISH_IDS, finishAllowed } from '../functions/_lib/table-woods.js';
import { FINISH_SWATCH } from '../functions/_lib/visualize-validate.js';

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

async function swatchAverage(finishId) {
  const file = FINISH_SWATCH[finishId];
  const path = fileURLToPath(new URL(`../public/${file}`, import.meta.url));
  const { data, info } = await sharp(path).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let r = 0;
  let g = 0;
  let b = 0;
  const n = info.width * info.height;
  for (let i = 0; i < data.length; i += info.channels) {
    r += data[i];
    g += data[i + 1];
    b += data[i + 2];
  }
  return { r: r / n, g: g / n, b: b / n, hex: `#${[r, g, b].map((v) => Math.round(v / n).toString(16).padStart(2, '0')).join('')}` };
}

test('swatch average colors match natural species tones, and Brown Maple differs from Cherry', async () => {
  const maple = await swatchAverage('brown-maple');
  const cherry = await swatchAverage('cherry');
  const qswo = await swatchAverage('quarter-sawn-white-oak');
  const walnut = await swatchAverage('natural-walnut');
  const oak = await swatchAverage('oak');
  const spalted = await swatchAverage('spalted-maple');
  const hickory = await swatchAverage('hickory');

  assert.ok(maple.r >= 160 && maple.r <= 210, `brown maple R ${maple.r.toFixed(1)} ${maple.hex}`);
  assert.ok(maple.g >= 140 && maple.g <= 190, `brown maple G ${maple.g.toFixed(1)} ${maple.hex}`);
  assert.ok(maple.b >= 110 && maple.b <= 170, `brown maple B ${maple.b.toFixed(1)} ${maple.hex}`);
  assert.ok(maple.r - maple.g < 35, `brown maple red cast ${maple.hex}`);
  assert.ok(maple.r + maple.g + maple.b > cherry.r + cherry.g + cherry.b, 'brown maple should be lighter than cherry');

  assert.ok(cherry.r >= 160 && cherry.r <= 215, `cherry R ${cherry.r.toFixed(1)} ${cherry.hex}`);
  assert.ok(cherry.g >= 90 && cherry.g <= 155, `cherry G ${cherry.g.toFixed(1)} ${cherry.hex}`);
  assert.ok(cherry.b >= 55 && cherry.b <= 125, `cherry B ${cherry.b.toFixed(1)} ${cherry.hex}`);
  assert.ok(cherry.r - cherry.g >= 40, `cherry should read warm reddish ${cherry.hex}`);

  const mapleCherryGap = Math.hypot(maple.r - cherry.r, maple.g - cherry.g, maple.b - cherry.b);
  assert.ok(mapleCherryGap >= 40, `brown maple and cherry averages too close: ${maple.hex} vs ${cherry.hex}`);

  assert.ok(qswo.r >= 180 && qswo.g >= 150 && qswo.b >= 100, `QSWO should be golden light tan to honey, got ${qswo.hex}`);
  assert.ok(qswo.r - qswo.b < 110, `QSWO should not be orange-brown, got ${qswo.hex}`);

  assert.ok(walnut.r <= 120 && walnut.g <= 90 && walnut.b <= 70, `walnut should be chocolate brown, got ${walnut.hex}`);
  assert.ok(oak.r >= 170 && oak.g >= 130, `oak should be light tan, got ${oak.hex}`);
  assert.ok(spalted.r >= 190 && spalted.g >= 175, `spalted maple should be pale cream, got ${spalted.hex}`);
  assert.ok(hickory.r >= 160, `hickory should keep light cream contrast, got ${hickory.hex}`);
});
