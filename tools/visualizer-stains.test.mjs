import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  SPECIES_STAINS,
  STAIN_ORDER,
  TABLE_STAINS,
  stainAllowed,
  stainById,
  stainPromptFor,
  stainsForSpecies,
} from '../src/data/table-stains.mjs';
import { createStainRenderGate } from '../src/data/visualizer-stain.mjs';
import { WOOD_FINISHES } from '../src/data/visualizer.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const DASH = /[\u2013\u2014]/;

test('stain order, walnut Natural only, and Black is paint', () => {
  assert.deepEqual(TABLE_STAINS.map((row) => row.id), STAIN_ORDER);
  assert.deepEqual(STAIN_ORDER, [
    'natural',
    'michaels',
    'almond',
    'antique-mahogany',
    'weatherwood',
    'onyx',
    'provincial',
    'manchester',
    'black',
    'cappuccino',
  ]);
  assert.equal(stainById('michaels').code, 'OCS-113');
  assert.equal(stainById('almond').code, 'FC-42000');
  assert.equal(stainById('onyx').code, 'OCS-230');
  assert.equal(stainById('provincial').code, 'OCS-112');
  assert.equal(stainById('manchester').code, 'FC-42633');
  assert.equal(stainById('cappuccino').code, 'OCS-119');
  assert.equal(stainById('black').type, 'paint');
  assert.equal(stainById('black').label, 'Black (paint)');
  assert.deepEqual(stainsForSpecies('natural-walnut'), ['natural']);
  assert.deepEqual(stainsForSpecies('rustic-walnut'), ['natural']);
  assert.equal(stainAllowed('natural-walnut', 'onyx'), false);
  for (const finish of WOOD_FINISHES) {
    if (finish.id === 'as-shown') continue;
    const offered = stainsForSpecies(finish.id);
    assert.equal(offered[0], 'natural', finish.id);
    if (/walnut/i.test(finish.id)) assert.deepEqual(offered, ['natural'], finish.id);
    else assert.deepEqual(offered, STAIN_ORDER, finish.id);
    assert.ok(SPECIES_STAINS[finish.id], finish.id);
    assert.ok(SPECIES_STAINS[finish.id].source, finish.id);
  }
});

test('stain chips exist as WebP, and poly stains are marked approximate', () => {
  for (const stain of TABLE_STAINS) {
    assert.ok(stain.color, stain.id);
    assert.ok(stain.undertone, stain.id);
    assert.ok(stain.speciesNotes?.['brown-maple'], stain.id);
    assert.ok(Array.isArray(stain.sources) && stain.sources.length, stain.id);
    assert.ok(stain.chipSource, stain.id);
    assert.equal(DASH.test(stain.label + stain.prompt + stain.chipSource + stain.color + stain.undertone), false, stain.id);
    assert.equal(existsSync(`${root}public/${stain.chip}`), true, stain.id);
    assert.match(stain.chip, /\.webp$/);
    assert.match(stain.avgHex, /^#[0-9a-f]{6}$/);
    assert.notEqual(stain.chipKind, 'generated');
    if (stain.id === 'antique-mahogany' || stain.id === 'weatherwood') {
      assert.equal(stain.verified, false);
      assert.equal(stain.approximate, true);
      assert.equal(stain.chipKind, 'poly');
      assert.match(stain.chipSource, /outdoorretreatllc\.com/);
      assert.match(stain.color, /Approximate/);
      assert.match(stain.prompt, /approximate/i);
    } else {
      assert.equal(stain.verified, true);
      assert.notEqual(stain.approximate, true);
    }
  }
});

test('Michaels on cherry reads differently from Cappuccino on brown maple', () => {
  const michaelsCherry = stainPromptFor('cherry', 'michaels');
  const cappuccinoMaple = stainPromptFor('brown-maple', 'cappuccino');
  const onyx = stainPromptFor('cherry', 'onyx');
  const black = stainPromptFor('cherry', 'black');
  const weatherwood = stainPromptFor('brown-maple', 'weatherwood');
  assert.match(michaelsCherry, /red/i);
  assert.match(michaelsCherry, /rustic cherry/i);
  assert.match(cappuccinoMaple, /gray brown/i);
  assert.match(cappuccinoMaple, /less red/i);
  assert.notEqual(michaelsCherry, cappuccinoMaple);
  assert.match(onyx, /near black/i);
  assert.match(onyx, /grain.*visible|visible.*grain/i);
  assert.match(black, /opaque/i);
  assert.match(black, /hides the grain/i);
  assert.match(weatherwood, /approximate/i);
  assert.match(weatherwood, /muted gray brown/i);
  assert.match(weatherwood, /#695c43/);
  assert.match(stainPromptFor('cherry', 'antique-mahogany'), /#6a4a2c/);
  const qswoNatural = stainById('natural').speciesNotes['quarter-sawn-white-oak'];
  assert.match(qswoNatural, /golden honey/i);
  assert.match(qswoNatural, /ray fleck/i);
  assert.equal(/medium gray brown/i.test(qswoNatural), false);
  assert.equal(DASH.test(michaelsCherry + cappuccinoMaple + onyx + black + weatherwood + qswoNatural), false);
});

test('species then stain taps produce one render', async () => {
  const renders = [];
  const gate = createStainRenderGate({
    delay: 30,
    render: (choice) => { renders.push(choice); },
  });
  gate.schedule({ finish: 'cherry', stain: 'natural' });
  gate.schedule({ finish: 'cherry', stain: 'michaels' });
  await new Promise((resolve) => setTimeout(resolve, 80));
  assert.equal(renders.length, 1);
  assert.deepEqual(renders[0], { finish: 'cherry', stain: 'michaels' });
});

test('the visualizer client sends stain and keeps one in-flight render', () => {
  const client = readFileSync(`${root}src/scripts/visualizer-client.js`, 'utf8');
  assert.match(client, /stain: currentStain\(\) \|\| NATURAL_STAIN_ID/);
  assert.match(client, /scheduleChoiceRender/);
  assert.match(client, /choiceKey/);
  assert.match(client, /WOOD_PICK_DEBOUNCE_MS/);
  assert.match(client, /waitForStain/);
  assert.match(client, /scrollIntoView/);
});
