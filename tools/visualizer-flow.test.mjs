import assert from 'node:assert/strict';
import test from 'node:test';
import {
  STEPS,
  canAdvance,
  classifyVisualizerError,
  visualizerFailureUi,
  createFlowState,
  goToStep,
  markPhotoReady,
  markRenderFailed,
  markRenderReady,
  progressCopy,
  selectFinish,
  selectTable,
  startRender,
  tryAnotherWood,
} from '../src/data/visualizer-flow.mjs';
import { tableFacets, tableMatchesQuery, visualizerAlt, visualizerDisplayName } from '../src/data/visualizer.mjs';

const TABLES = [
  'almanzo-amish-extendable-top-reclaimed-wood-dining-table',
  'xavier-trestle-table',
  'arts-crafts-pub-table',
];

test('the flow starts on Photo, and a PDP product query preselects the table', () => {
  const blank = createFlowState({ handles: TABLES });
  assert.equal(blank.step, 'photo');
  assert.equal(blank.table, '');
  assert.equal(blank.finish, 'as-shown');
  const deep = createFlowState({ handles: TABLES, product: 'Xavier-Trestle-Table' });
  assert.equal(deep.step, 'photo');
  assert.equal(deep.table, 'xavier-trestle-table');
  assert.deepEqual(STEPS, ['photo', 'table', 'wood', 'generate']);
});

test('a shopper moves Photo to Table to Wood to Generate only after each choice is ready', () => {
  let state = createFlowState({ handles: TABLES, product: 'xavier-trestle-table' });
  assert.equal(canAdvance(state), false);
  state = markPhotoReady(state);
  assert.equal(canAdvance(state), true);
  assert.equal(goToStep(state, 'generate').step, 'photo');
  assert.equal(goToStep(state, 'wood').step, 'photo');
  state = goToStep(state, 'table');
  assert.equal(state.step, 'table');
  assert.equal(goToStep(state, 'generate').step, 'table');
  state = selectTable(state, 'arts-crafts-pub-table');
  state = goToStep(state, 'wood');
  assert.equal(state.step, 'wood');
  assert.equal(state.finish, 'as-shown');
  state = selectFinish(state, 'oak', ['as-shown', 'oak', 'cherry']);
  state = goToStep(state, 'generate');
  assert.equal(state.step, 'generate');
  assert.equal(state.finish, 'oak');
  state = goToStep(state, 'photo');
  assert.equal(state.step, 'photo');
  state = goToStep(state, 'generate');
  assert.equal(state.step, 'generate');
});

test('Generate reuses the photo and table, and Try another wood keeps both for a new finish', () => {
  let state = createFlowState({ handles: TABLES, product: 'xavier-trestle-table' });
  state = markPhotoReady(state);
  state = goToStep(state, 'table');
  state = goToStep(state, 'wood');
  state = goToStep(state, 'generate');
  state = startRender(state);
  assert.equal(state.rendering, true);
  state = markRenderReady(state);
  assert.equal(state.rendering, false);
  assert.equal(state.hasPreview, true);
  state = tryAnotherWood(state, 'natural-walnut', ['as-shown', 'natural-walnut']);
  assert.equal(state.finish, 'natural-walnut');
  assert.equal(state.table, 'xavier-trestle-table');
  assert.equal(state.photoReady, true);
  assert.equal(state.rendering, true);
  assert.equal(state.step, 'generate');
});

test('progress copy is honest about 35 to 40 seconds, shows elapsed time, and never a fake percent', () => {
  const start = progressCopy(0);
  const mid = progressCopy(12_000);
  const late = progressCopy(38_000);
  for (const copy of [start, mid, late]) {
    assert.match(copy, /35 to 40 seconds/);
    assert.equal(/%/.test(copy), false);
    assert.equal(/15 to 20/.test(copy), false);
    assert.equal(/[\u2013\u2014]/.test(copy), false);
  }
  assert.match(mid, /12 seconds/);
  assert.match(late, /38 seconds/);
  assert.notEqual(start, mid);
});

test('timeout, upstream, Turnstile, type, and size errors map to friendly retry copy', () => {
  const timeout = classifyVisualizerError({ timedOut: true });
  const upstream = classifyVisualizerError({ status: 502, error: 'upstream' });
  const turnstile = classifyVisualizerError({ status: 400, error: 'We could not verify that submission. Please try again, or call the store at (864) 457-2400.' });
  const type = classifyVisualizerError({ kind: 'type' });
  const size = classifyVisualizerError({ kind: 'size' });
  const room = classifyVisualizerError({ status: 400, error: "Please upload a photo of the room where the table will go, with the floor visible. Photos of people can't be used." });
  assert.equal(timeout.retry, true);
  assert.match(timeout.message, /too long|try again/i);
  assert.equal(upstream.retry, true);
  assert.match(upstream.message, /could not generate|try again/i);
  assert.equal(turnstile.retry, true);
  assert.match(turnstile.message, /verify|try again/i);
  assert.match(type.message, /JPEG, PNG, WebP, or HEIC/);
  assert.match(size.message, /too large|smaller/i);
  assert.equal(room.retry, false);
  assert.equal(room.message, "Please upload a photo of the room where the table will go, with the floor visible. Photos of people can't be used.");
  for (const row of [timeout, upstream, turnstile, type, size, room]) {
    assert.equal(/[\u2013\u2014]/.test(row.message), false);
  }
});

test('daily_cap and quota_paused use the limit notice, and needs_lead stays gated', () => {
  assert.deepEqual(visualizerFailureUi({ status: 429, code: 'daily_cap' }), { phase: 'limited', retry: false });
  assert.deepEqual(visualizerFailureUi({ status: 503, code: 'quota_paused' }), { phase: 'limited', retry: false });
  assert.deepEqual(visualizerFailureUi({ status: 429, needsLead: true, code: 'needs_lead' }), { phase: 'gated', retry: false });
  assert.deepEqual(visualizerFailureUi({ status: 429 }), { phase: 'limited', retry: false });
  assert.deepEqual(visualizerFailureUi({ status: 429, code: 'concurrent_cap' }), { phase: 'error', retry: true });
  const paused = classifyVisualizerError({
    status: 503,
    code: 'quota_paused',
    error: 'Room previews are paused after an OpenAI quota or billing error. Please try again later, or call (864) 457-2400.',
  });
  assert.equal(paused.retry, false);
  assert.match(paused.message, /paused|quota/i);
  const daily = classifyVisualizerError({
    status: 429,
    code: 'daily_cap',
    error: "Today's preview limit is reached. Please try again tomorrow, or call (864) 457-2400.",
  });
  assert.equal(daily.retry, false);
  assert.match(daily.message, /preview limit/);
});

test('a failed render can retry without dropping the photo or table', () => {
  let state = createFlowState({ handles: TABLES, product: 'xavier-trestle-table' });
  state = markPhotoReady(state);
  state = goToStep(state, 'table');
  state = goToStep(state, 'wood');
  state = goToStep(state, 'generate');
  state = startRender(state);
  state = markRenderFailed(state, classifyVisualizerError({ timedOut: true }));
  assert.equal(state.rendering, false);
  assert.equal(state.error.retry, true);
  assert.equal(state.photoReady, true);
  assert.equal(state.table, 'xavier-trestle-table');
  state = startRender(state);
  assert.equal(state.rendering, true);
  assert.equal(state.error, null);
});

test('table search and facets use title, tags, and type already on the catalog record', () => {
  const xavier = {
    handle: 'xavier-trestle-table',
    title: 'Xavier Live Edge Amish Dining Table',
    type: 'Dining Table',
    tags: ['Live Edge', 'Trestle', 'Table'],
  };
  const round = {
    handle: 'round-single-pedestal-table',
    title: 'Amish Single Pedestal Solid Top Round Table',
    type: 'Dining Table',
    tags: ['Table'],
  };
  const pub = {
    handle: 'arts-crafts-pub-table',
    title: 'Amish Arts and Crafts Pub Table',
    type: 'Pub Table',
    tags: ['Pub Table', 'Arts & Crafts'],
  };
  assert.equal(tableMatchesQuery(xavier, 'xavier'), true);
  assert.equal(tableMatchesQuery(xavier, 'walnut trestle'), false);
  assert.equal(tableMatchesQuery(round, 'pedestal'), true);
  const xavierFacets = tableFacets(xavier);
  assert.equal(xavierFacets.base, 'trestle');
  assert.equal(xavierFacets.styles.includes('live-edge'), true);
  assert.equal(tableFacets(round).shape, 'round');
  assert.equal(tableFacets(round).base, 'pedestal');
  assert.equal(tableFacets(pub).styles.includes('pub'), true);
});

test('visualizer names stay consistent and catalog alts drop SKU fragments', () => {
  assert.equal(visualizerDisplayName('Amish Arts and Crafts Pub Table'), 'Arts and Crafts Pub Table');
  assert.equal(visualizerDisplayName('WestinAmish Pedestal Table'), 'Westin Amish Pedestal Table');
  assert.equal(visualizerDisplayName('Almanzo Amish Extendable Top Reclaimed Wood Dining Table'), 'Almanzo Amish Extendable Top Reclaimed Wood Dining Table');
  assert.equal(visualizerAlt('Amish Single Pedestal Solid Top Round Table in Brown Maple with Wood with Antique Slate stain SKU', 'Amish Single Pedestal Solid Top Round Table'), 'Amish Single Pedestal Solid Top Round Table in Brown Maple with Wood with Antique Slate stain');
  assert.equal(visualizerAlt('Old Traditions Amish Table in Reclaimed Barnwood with Top', 'Old Traditions Amish Table'), 'Old Traditions Amish Table in Reclaimed Barnwood');
  assert.match(visualizerAlt('Frontier Amish Shaker Leg Table in Rustic Cherry with Wood, Sealy Low Sheen Finish Dimensions', ''), /Shaker Leg Table/);
  assert.equal(/SKU|Dimensions|with Top/i.test(visualizerAlt('Harvest Amish Solid Wood Leg Table in Oak with Wood with Asbury stain Dimensions', '')), false);
});
