import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import sharp from 'sharp';
import { finishesForTable, offeredFinishIds, WOOD_FINISHES } from '../src/data/visualizer.mjs';
import { TABLE_SPECIES, speciesRecord } from '../src/data/table-species.mjs';
import { TABLE_FINISH_IDS, finishAllowed } from '../functions/_lib/table-woods.js';
import { FINISH_SWATCH } from '../functions/_lib/visualize-validate.js';

const catalog = JSON.parse(readFileSync(new URL('../src/data/catalog.json', import.meta.url), 'utf8'));
const KEEP = 'as-shown';
const SUPPORTED = new Set(WOOD_FINISHES.map((row) => row.id).filter((id) => id !== KEEP));
const DASH = /[\u2013\u2014]/;
const WP_STANDARD = ['natural-walnut', 'rustic-walnut', 'quarter-sawn-white-oak', 'brown-maple', 'cherry', 'hickory', 'oak'];
const CVO_STANDARD = ['natural-walnut', 'quarter-sawn-white-oak', 'brown-maple', 'cherry', 'hickory', 'oak'];
const YODER_STANDARD = ['natural-walnut', 'quarter-sawn-white-oak', 'brown-maple', 'cherry', 'hickory', 'oak'];
const ARISTA_STANDARD = ['rustic-walnut', 'brown-maple', 'hickory', 'oak', 'rustic-reclaimed'];

function product(handle) {
  return catalog.products[handle];
}

test('every dining table has a sourced species record and only visualizer woods', () => {
  const handles = catalog.collections['dining-tables'].products;
  assert.equal(handles.length, 84);
  assert.deepEqual(Object.keys(TABLE_SPECIES).sort(), [...handles].sort());
  for (const handle of handles) {
    const record = speciesRecord(handle);
    assert.ok(record, handle);
    assert.equal(typeof record.speciesSource, 'string', handle);
    assert.ok(record.speciesSource.length > 20, handle);
    assert.equal(DASH.test(record.speciesSource), false, handle);
    assert.equal(Array.isArray(record.finishes), true, handle);
    assert.equal(Array.isArray(record.unsupportedWoods), true, handle);
    for (const id of record.finishes) assert.equal(SUPPORTED.has(id), true, `${handle} ${id}`);
    if (!record.finishes.length) {
      assert.equal(typeof record.keepOnlyReason, 'string', handle);
      assert.ok(record.keepOnlyReason.length > 10, handle);
    }
    assert.deepEqual(offeredFinishIds(product(handle)), record.finishes, handle);
  }
});

test('confirmed builder woods replace keep only and pictured single species', () => {
  assert.deepEqual(offeredFinishIds(product('baytown-double-pedestal-dining-table')), WP_STANDARD);
  assert.deepEqual(offeredFinishIds(product('berkshire-leg-dining-table')), WP_STANDARD);
  assert.deepEqual(offeredFinishIds(product('hampton-trestle-table-w-2-self-storing-leaves')), WP_STANDARD);
  assert.deepEqual(offeredFinishIds(product('burlington-table')), WP_STANDARD);
  assert.deepEqual(offeredFinishIds(product('imperial-pedestal-table')), WP_STANDARD);
  assert.match(speciesRecord('baytown-double-pedestal-dining-table').speciesSource, /BAYTOWN DOUBLE PEDESTAL/);

  assert.equal(product('asheville-leg-table'), undefined);
  assert.equal(product('paris-trestle-dining-table-w-2-self-storing-leaves'), undefined);
  assert.equal(product('timber-ridge-trestle-dining-table-w-2-self-storing-leaves'), undefined);
  assert.equal(product('kingsley-pedestal-table'), undefined);
  assert.equal(TABLE_SPECIES['asheville-leg-table'], undefined);
  assert.equal(TABLE_SPECIES['paris-trestle-dining-table-w-2-self-storing-leaves'], undefined);
  assert.equal(TABLE_SPECIES['timber-ridge-trestle-dining-table-w-2-self-storing-leaves'], undefined);
  assert.equal(TABLE_SPECIES['kingsley-pedestal-table'], undefined);

  assert.deepEqual(offeredFinishIds(product('wellington-trestle-table')), ['natural-walnut', 'rustic-walnut', 'quarter-sawn-white-oak', 'brown-maple', 'cherry', 'oak']);
  assert.equal(offeredFinishIds(product('wellington-trestle-table')).includes('hickory'), false);
  assert.deepEqual(offeredFinishIds(product('westin-pedestal-table')), ['rustic-walnut', 'quarter-sawn-white-oak', 'brown-maple', 'cherry', 'oak']);
  assert.equal(offeredFinishIds(product('westin-pedestal-table')).includes('hickory'), false);
  assert.equal(offeredFinishIds(product('westin-pedestal-table')).includes('natural-walnut'), false);
  assert.equal(offeredFinishIds(product('westin-pedestal-table')).includes('rustic-walnut'), true);
  assert.match(speciesRecord('westin-pedestal-table').speciesSource, /Rustic Walnut stays offered/);

  assert.deepEqual(offeredFinishIds(product('arts-crafts-pub-table')), WP_STANDARD);
  assert.deepEqual(offeredFinishIds(product('xavier-trestle-table')), ['rustic-walnut', 'cherry']);
  assert.equal(speciesRecord('xavier-trestle-table').unsupportedWoods.includes('Wormy Maple'), true);

  assert.deepEqual(offeredFinishIds(product('galveston-round-pub-table')), CVO_STANDARD);
  assert.deepEqual(offeredFinishIds(product('jackson-dining-table-1')), CVO_STANDARD);
  assert.deepEqual(offeredFinishIds(product('round-single-pedestal-table')), CVO_STANDARD);
  assert.deepEqual(offeredFinishIds(product('frontier-shaker-leg-table')), ['cherry', 'oak']);
  assert.equal(speciesRecord('round-single-pedestal-table').unsupportedWoods.includes('Hard Maple'), true);

  assert.deepEqual(offeredFinishIds(product('bronson-pub-table-1')), ['quarter-sawn-white-oak', 'brown-maple', 'cherry', 'hickory', 'oak']);
  assert.deepEqual(offeredFinishIds(product('madison-bar-table-1')), ['quarter-sawn-white-oak', 'brown-maple', 'cherry', 'hickory', 'oak', 'rustic-reclaimed']);
  assert.equal(speciesRecord('bronson-pub-table-1').unsupportedWoods.includes('Elm'), true);

  assert.deepEqual(offeredFinishIds(product('brogan-round-amish-dining-table')), YODER_STANDARD);
  assert.deepEqual(offeredFinishIds(product('tifton-amish-dining-table-with-live-edge')), ['natural-walnut', 'brown-maple', 'cherry']);
  assert.deepEqual(offeredFinishIds(product('iron-forge-amish-dining-table')), YODER_STANDARD);

  const traditions = offeredFinishIds(product('old-traditions-amish-table'));
  assert.equal(traditions.includes('rustic-reclaimed'), true);
  assert.equal(traditions.includes('painted-two-tone'), true);
  assert.equal(traditions.includes('oak'), true);
  assert.equal(traditions.includes('natural-walnut'), true);

  const carlisle = offeredFinishIds(product('carlisle-round-table'));
  assert.equal(carlisle.includes('brown-maple'), true);
  assert.equal(carlisle.includes('painted-two-tone'), true);
  assert.equal(carlisle.includes('cherry'), true);
  assert.equal(carlisle.includes('hickory'), true);
  assert.equal(speciesRecord('carlisle-round-table').unsupportedWoods.includes('Elm'), true);

  assert.deepEqual(offeredFinishIds(product('almanzo-amish-solid-top-reclaimed-wood-dining-table')), ARISTA_STANDARD);
  assert.deepEqual(offeredFinishIds(product('manchester-solid-top-reclaimed-wood-dining-table')), ['rustic-reclaimed']);
  assert.deepEqual(offeredFinishIds(product('davinci-amish-solid-round-top-reclaimed-wood-dining-table')), ['rustic-reclaimed']);
  assert.match(speciesRecord('manchester-solid-top-reclaimed-wood-dining-table').speciesSource, /156/);

  assert.deepEqual(offeredFinishIds(product('build-your-own-live-edge-table')), ['rustic-walnut', 'cherry', 'hickory', 'spalted-maple']);
  assert.deepEqual(offeredFinishIds(product('barrel-table')), ['quarter-sawn-white-oak', 'hickory']);
  assert.deepEqual(offeredFinishIds(product('settlers-trestle-live-edge-table')), ['rustic-walnut', 'brown-maple', 'cherry']);
  assert.match(speciesRecord('almanzo-amish-solid-top-reclaimed-wood-dining-table').speciesSource, /Rustic Walnut Is Not Listed/);
  assert.equal(offeredFinishIds(product('carlisle-round-table')).some((id) => /walnut/i.test(id)), false);
  assert.equal(offeredFinishIds(product('bronson-pub-table-1')).some((id) => /walnut/i.test(id)), false);
  assert.equal(offeredFinishIds(product('frontier-shaker-leg-table')).some((id) => /walnut/i.test(id)), false);
  assert.equal(offeredFinishIds(product('manchester-solid-top-reclaimed-wood-dining-table')).some((id) => /walnut/i.test(id)), false);
  assert.equal(offeredFinishIds(product('davinci-amish-solid-round-top-reclaimed-wood-dining-table')).some((id) => /walnut/i.test(id)), false);
  assert.equal(speciesRecord('settlers-trestle-live-edge-table').unsupportedWoods.includes('Wormy Maple'), true);

  assert.equal(finishAllowed('baytown-double-pedestal-dining-table', 'cherry'), true);
  assert.equal(finishAllowed('baytown-double-pedestal-dining-table', 'painted-two-tone'), false);
  assert.equal(finishAllowed('westin-pedestal-table', 'natural-walnut'), false);
  assert.equal(finishAllowed('westin-pedestal-table', 'rustic-walnut'), true);
  assert.equal(finishAllowed('xavier-trestle-table', 'rustic-walnut'), true);
  assert.equal(finishAllowed('xavier-trestle-table', 'natural-walnut'), false);
  assert.equal(finishAllowed('carlisle-round-table', 'rustic-walnut'), false);
  assert.equal(finishAllowed('carlisle-round-table', 'painted-two-tone'), true);
  assert.equal(finishAllowed('westin-pedestal-table', KEEP), true);
  assert.equal(finishAllowed('asheville-leg-table', KEEP), false);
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

async function swatchLumaSpread(finishId) {
  const file = FINISH_SWATCH[finishId];
  const path = fileURLToPath(new URL(`../public/${file}`, import.meta.url));
  const { data, info } = await sharp(path).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const lum = [];
  for (let i = 0; i < data.length; i += info.channels) {
    lum.push(0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]);
  }
  lum.sort((a, b) => a - b);
  return lum[Math.floor(lum.length * 0.9)] - lum[Math.floor(lum.length * 0.1)];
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

  const rusticWalnut = await swatchAverage('rustic-walnut');
  assert.ok(walnut.r >= 90 && walnut.r <= 150 && walnut.g >= 55 && walnut.g <= 110 && walnut.b >= 25 && walnut.b <= 70, `walnut should be medium golden brown, got ${walnut.hex}`);
  assert.ok(walnut.r > walnut.g && walnut.g > walnut.b, `walnut should stay brown, got ${walnut.hex}`);
  assert.ok(rusticWalnut.r >= 55 && rusticWalnut.r <= 110 && rusticWalnut.g <= 70 && rusticWalnut.b <= 40, `rustic walnut should be brown with character, got ${rusticWalnut.hex}`);
  assert.ok(oak.r > walnut.r, `oak should be lighter than walnut, got oak ${oak.hex} walnut ${walnut.hex}`);
  assert.ok(oak.r >= 170 && oak.g >= 130, `oak should be light tan, got ${oak.hex}`);
  assert.ok(spalted.r >= 190 && spalted.g >= 175, `spalted maple should be pale cream, got ${spalted.hex}`);
  assert.ok(hickory.r >= 150 && hickory.r <= 190 && hickory.g >= 110 && hickory.b >= 80, `hickory should stay pale cream to light honey, got ${hickory.hex}`);
  assert.ok(hickory.r - hickory.b < 90, `hickory should not read dark orange brown, got ${hickory.hex}`);
  assert.ok(hickory.r > hickory.g && hickory.g > hickory.b, `hickory should stay honey, got ${hickory.hex}`);
  const hickorySpread = await swatchLumaSpread('hickory');
  assert.ok(hickorySpread >= 40, `hickory should keep pale sapwood and tan heartwood contrast, spread ${hickorySpread.toFixed(1)}`);
});
