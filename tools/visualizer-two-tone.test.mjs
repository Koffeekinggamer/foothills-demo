import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { handleVisualize } from '../functions/api/visualize.js';
import { handleVisualizeLead } from '../functions/api/visualize-lead.js';
import { finishPrompt } from '../functions/_lib/visualize-provider.js';
import { DINING_TABLES } from '../functions/_lib/dining-tables.js';
import { shownWoodForHandle } from '../functions/_lib/shown-woods.js';
import { offeredFinishIdsForHandle } from '../functions/_lib/table-woods.js';
import {
  BASE_PAINTS,
  baseAllowed,
  baseFinishIds,
  basePaintById,
  defaultTwoToneChoice,
  finishChoiceLabel,
  resolveTwoToneChoice,
  topSpeciesAllowed,
  twoToneLine,
  twoToneRenderOptions,
} from '../src/data/visualizer-two-tone.mjs';
import { stainsForSpecies } from '../src/data/table-stains.mjs';
import {
  JPEG_B64,
  seedPreviewRecord,
  turnstileOk,
  visualizeHeaders,
  visualizerEnv,
} from './visualize-test-helpers.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const DASH = /[\u2013\u2014]/;
const CARLISLE = 'carlisle-round-table';
const TRADITIONS = 'old-traditions-amish-table';

function distFile(rel) {
  const direct = join(root, 'dist', rel);
  if (existsSync(direct)) return direct;
  const nested = join(root, 'dist/foothills-demo', rel);
  return existsSync(nested) ? nested : '';
}

function visualizeBody(extra = {}) {
  return {
    handle: CARLISLE,
    finish: 'painted-two-tone',
    image: `data:image/jpeg;base64,${JPEG_B64}`,
    imageType: 'image/jpeg',
    note: 'Replace my current table, keep my chairs',
    'cf-turnstile-response': 'ok',
    ...extra,
  };
}

async function postVisualize(fields, { ip = '198.51.100.140' } = {}) {
  const env = visualizerEnv();
  const calls = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (target, init) => {
    const href = String(target);
    calls.push(href);
    if (href === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
      return new Response(JSON.stringify(turnstileOk('room_visualizer')), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }
    if (href.includes('/catalog/') || href.includes('/swatches/') || href.includes('/stains/')) {
      return new Response(Uint8Array.from([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]), {
        status: 200,
        headers: { 'content-type': 'image/webp' },
      });
    }
    if (href === 'https://api.openai.com/v1/chat/completions') {
      return new Response(JSON.stringify({
        choices: [{ message: { role: 'assistant', content: JSON.stringify({ is_room: true, person_dominant: false, reason: 'dining room with floor visible' }) } }],
      }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    if (href === 'https://api.openai.com/v1/images/edits') {
      calls.push({ prompt: init.body.get('prompt') });
      return new Response(JSON.stringify({ data: [{ b64_json: JPEG_B64 }] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }
    throw new Error(`unexpected fetch ${href}`);
  };
  try {
    const request = new Request('https://foothillsamishfurniture.com/api/visualize', {
      method: 'POST',
      headers: visualizeHeaders({ ip }),
      body: JSON.stringify(fields),
    });
    const response = await handleVisualize({ request, env });
    return { status: response.status, payload: await response.json(), calls };
  } finally {
    globalThis.fetch = original;
  }
}

async function postLead(fields, { ip = '198.51.100.141' } = {}) {
  const env = visualizerEnv({
    RESEND_API_KEY: 'test-key',
    LEAD_FROM_EMAIL: 'leads@foothillsamishfurniture.com',
    LEAD_TO_EMAIL: 'travis@foothillsamish.com',
  });
  await seedPreviewRecord(env, ip);
  const emails = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (target, init) => {
    const href = String(target);
    if (href === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
      return new Response(JSON.stringify(turnstileOk('room_visualizer_lead')), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }
    if (href === 'https://api.resend.com/emails') {
      emails.push(JSON.parse(init.body));
      return new Response('{"id":"email_test"}', { status: 200, headers: { 'content-type': 'application/json' } });
    }
    throw new Error(`unexpected fetch ${href}`);
  };
  try {
    const request = new Request('https://foothillsamishfurniture.com/api/visualize-lead', {
      method: 'POST',
      headers: visualizeHeaders({ ip }),
      body: JSON.stringify(fields),
    });
    const response = await handleVisualizeLead({ request, env });
    return { status: response.status, payload: await response.json(), emails };
  } finally {
    globalThis.fetch = original;
  }
}

test('Pages Functions resolve shown wood without bundling catalog.json', () => {
  const catalog = JSON.parse(readFileSync(join(root, 'src/data/catalog.json'), 'utf8'));
  for (const handle of Object.keys(DINING_TABLES)) {
    assert.equal(shownWoodForHandle(handle), catalog.products[handle].wood, handle);
  }
  assert.equal(shownWoodForHandle(CARLISLE), 'Brown Maple');
  assert.equal(shownWoodForHandle(TRADITIONS), 'Reclaimed Barnwood');
  for (const rel of ['functions/api/visualize.js', 'functions/api/visualize-lead.js']) {
    const source = readFileSync(join(root, rel), 'utf8');
    assert.equal(source.includes('catalog.json'), false, rel);
    assert.equal(source.includes("with { type: 'json' }"), false, rel);
  }
});

test('two-tone defaults, labels, and allowed base finishes', () => {
  assert.deepEqual(BASE_PAINTS.map((row) => row.label), ['Black', 'Antique White', 'White', 'Gray']);
  assert.equal(baseAllowed('black'), true);
  assert.equal(baseAllowed('antique-white'), true);
  assert.equal(baseAllowed('onyx'), true);
  assert.equal(baseAllowed('pine'), false);
  assert.equal(baseFinishIds().includes('onyx'), true);
  assert.equal(baseFinishIds().includes('black'), true);
  for (const inherited of ['constructor', 'toString', '__proto__']) {
    assert.equal(baseAllowed(inherited), false, inherited);
    assert.equal(basePaintById(inherited), null, inherited);
    assert.equal(topSpeciesAllowed(offeredFinishIdsForHandle(CARLISLE), inherited), false, inherited);
    assert.match(resolveTwoToneChoice({ top: inherited, topStain: 'natural', base: 'black' }, offeredFinishIdsForHandle(CARLISLE), 'Brown Maple').error, /top wood/i);
    assert.match(resolveTwoToneChoice({ top: 'brown-maple', topStain: 'natural', base: inherited }, offeredFinishIdsForHandle(CARLISLE), 'Brown Maple').error, /base finish/i);
  }
  const carlisle = defaultTwoToneChoice(offeredFinishIdsForHandle(CARLISLE), 'Brown Maple');
  assert.deepEqual(carlisle, { top: 'brown-maple', topStain: 'natural', base: 'black' });
  const traditions = defaultTwoToneChoice(offeredFinishIdsForHandle(TRADITIONS), 'Reclaimed Barnwood');
  assert.deepEqual(traditions, { top: 'rustic-reclaimed', topStain: 'natural', base: 'black' });
  assert.equal(finishChoiceLabel('cherry', 'michaels'), 'Cherry Michaels');
  assert.equal(twoToneLine('cherry', 'michaels', 'black'), 'Top: Cherry, Michaels stain; Base: Black');
  assert.equal(DASH.test(twoToneLine('cherry', 'michaels', 'black') + BASE_PAINTS.map((row) => row.prompt).join('')), false);
  const missing = resolveTwoToneChoice({}, offeredFinishIdsForHandle(CARLISLE), 'Brown Maple');
  assert.deepEqual(missing, carlisle);
  assert.match(resolveTwoToneChoice({ top: 'natural-walnut' }, offeredFinishIdsForHandle(CARLISLE), 'Brown Maple').error, /top wood/i);
  assert.match(resolveTwoToneChoice({ top: 'brown-maple', topStain: 'michaels', base: 'pine' }, offeredFinishIdsForHandle(CARLISLE), 'Brown Maple').error, /base finish/i);
  assert.match(resolveTwoToneChoice({ top: 'natural-walnut', topStain: 'michaels', base: 'black' }, offeredFinishIdsForHandle(TRADITIONS), 'Reclaimed Barnwood').error, /stain/i);
  assert.deepEqual(stainsForSpecies('brown-maple').includes('onyx'), true);
});

test('two-tone prompt colors the top and base separately, while single wood still recolors the whole piece', () => {
  const twoTone = finishPrompt('Painted / Two-Tone', '', {
    twoTone: twoToneRenderOptions({ top: 'cherry', topStain: 'michaels', base: 'black' }),
    stainPrompt: 'Michaels OCS-113. Medium dark warm brown. Grain stays visible.',
    stainLabel: 'Michaels',
    stainType: 'stain',
    stainHasChip: true,
  });
  assert.match(twoTone, /TWO-TONE/);
  assert.match(twoTone, /tabletop surface and edges/);
  assert.match(twoTone, /Cherry Michaels/);
  assert.match(twoTone, /legs, aprons, pedestal, trestle, and stretchers/);
  assert.match(twoTone, /Black/);
  assert.match(twoTone, /Keep the exact table geometry, base type, and leg and pedestal count/);
  assert.match(twoTone, /Leave chairs, other furniture, and the room untouched/);
  assert.equal(/WHOLE PIECE/.test(twoTone), false);
  assert.equal(/every wood surface of the entire piece/.test(twoTone), false);
  assert.equal(/whole piece in that paint/.test(twoTone), false);
  assert.equal(DASH.test(twoTone), false);

  const single = finishPrompt('Cherry', '', {
    stainPrompt: 'Michaels OCS-113. Medium dark warm brown. Grain stays visible.',
    stainLabel: 'Michaels',
    stainType: 'stain',
    stainHasChip: true,
  });
  assert.match(single, /WHOLE PIECE/);
  assert.match(single, /every wood surface of the table, including the top, base, legs, aprons, trestle, pedestal, and stretchers/);
  assert.equal(/TWO-TONE/.test(single), false);
});

test('visualize accepts two-tone top and base, fills defaults, and rejects values that are not offered', async () => {
  const defaults = await postVisualize(visualizeBody(), { ip: '198.51.100.142' });
  assert.equal(defaults.status, 200);
  assert.equal(defaults.payload.ok, true);
  assert.equal(defaults.payload.top, 'brown-maple');
  assert.equal(defaults.payload.topStain, 'natural');
  assert.equal(defaults.payload.base, 'black');
  const posted = defaults.calls.find((call) => call && call.prompt);
  assert.match(posted.prompt, /TWO-TONE/);
  assert.match(posted.prompt, /Brown Maple/);
  assert.match(posted.prompt, /Black/);
  assert.equal(/WHOLE PIECE/.test(posted.prompt), false);

  const chosen = await postVisualize(visualizeBody({
    top: 'cherry',
    topStain: 'michaels',
    stain: 'michaels',
    base: 'antique-white',
  }), { ip: '198.51.100.143' });
  assert.equal(chosen.status, 200);
  assert.equal(chosen.payload.top, 'cherry');
  assert.equal(chosen.payload.topStain, 'michaels');
  assert.equal(chosen.payload.base, 'antique-white');
  const chosenPrompt = chosen.calls.find((call) => call && call.prompt);
  assert.match(chosenPrompt.prompt, /Cherry Michaels/);
  assert.match(chosenPrompt.prompt, /Antique White/);

  const badTop = await postVisualize(visualizeBody({ top: 'natural-walnut', topStain: 'natural', base: 'black' }), { ip: '198.51.100.144' });
  assert.equal(badTop.status, 400);
  assert.match(badTop.payload.error, /top wood/i);

  const badBase = await postVisualize(visualizeBody({ top: 'cherry', topStain: 'michaels', base: 'pine' }), { ip: '198.51.100.145' });
  assert.equal(badBase.status, 400);
  assert.match(badBase.payload.error, /base finish/i);

  for (const [index, inherited] of ['constructor', 'toString', '__proto__'].entries()) {
    const badInheritedBase = await postVisualize(visualizeBody({ top: 'cherry', topStain: 'michaels', base: inherited }), { ip: `198.51.100.${160 + index}` });
    assert.equal(badInheritedBase.status, 400, inherited);
    assert.match(badInheritedBase.payload.error, /base finish/i);
    const badInheritedTop = await postVisualize(visualizeBody({ top: inherited, topStain: 'natural', base: 'black' }), { ip: `198.51.100.${170 + index}` });
    assert.equal(badInheritedTop.status, 400, inherited);
    assert.match(badInheritedTop.payload.error, /top wood/i);
  }

  const badStain = await postVisualize(visualizeBody({
    handle: TRADITIONS,
    top: 'natural-walnut',
    topStain: 'michaels',
    base: 'black',
  }), { ip: '198.51.100.146' });
  assert.equal(badStain.status, 400);
  assert.match(badStain.payload.error, /stain/i);

  const single = await postVisualize(visualizeBody({ finish: 'cherry', stain: 'michaels' }), { ip: '198.51.100.147' });
  assert.equal(single.status, 200);
  const singlePrompt = single.calls.find((call) => call && call.prompt);
  assert.match(singlePrompt.prompt, /WHOLE PIECE/);
  assert.equal(/TWO-TONE/.test(singlePrompt.prompt), false);
});

test('lead email includes two-tone top and base, and rejects a base that is not offered', async () => {
  const ok = await postLead({
    name: 'Pat',
    email: 'pat@example.com',
    phone: '(864) 555-0100',
    handle: CARLISLE,
    finish: 'painted-two-tone',
    stain: 'michaels',
    top: 'cherry',
    topStain: 'michaels',
    base: 'gray',
    note: 'Replace my current table, keep my chairs',
    roomImage: `data:image/jpeg;base64,${JPEG_B64}`,
    previewImage: `data:image/jpeg;base64,${JPEG_B64}`,
    'cf-turnstile-response': 'ok',
  });
  assert.equal(ok.status, 200);
  const store = ok.emails.find((row) => row.to[0] === 'travis@foothillsamish.com');
  assert.ok(store);
  assert.match(store.text, /Finish: Two-tone/);
  assert.match(store.text, /Top: Cherry Michaels/);
  assert.match(store.text, /Base: Gray/);
  assert.match(store.html, /Top: Cherry Michaels/);
  assert.match(store.html, /Base: Gray/);
  const shopper = ok.emails.find((row) => row.to[0] === 'pat@example.com');
  assert.ok(shopper);
  assert.match(shopper.text, /Top: Cherry Michaels/);
  assert.match(shopper.text, /Base: Gray/);

  const blocked = await postLead({
    name: 'Pat',
    email: 'pat@example.com',
    handle: CARLISLE,
    finish: 'painted-two-tone',
    top: 'cherry',
    topStain: 'michaels',
    base: 'pine',
    roomImage: `data:image/jpeg;base64,${JPEG_B64}`,
    previewImage: `data:image/jpeg;base64,${JPEG_B64}`,
    'cf-turnstile-response': 'ok',
  }, { ip: '198.51.100.148' });
  assert.equal(blocked.status, 400);
  assert.match(blocked.payload.error, /base finish/i);
  assert.equal(blocked.emails.length, 0);
});

test('source Wood step markup includes Top and Base rows, summary labels, and payload fields', () => {
  const page = readFileSync(join(root, 'src/pages/see-it-in-my-space.astro'), 'utf8');
  const client = readFileSync(join(root, 'src/scripts/visualizer-client.js'), 'utf8');
  assert.match(page, /data-viz-two-tone/);
  assert.match(page, /Preview this combo/);
  assert.match(page, /data-viz-two-tone-preview/);
  assert.ok(page.indexOf('data-viz-base-grid') < page.indexOf('data-viz-two-tone-preview'), 'preview button follows the Base row');
  assert.match(page, />Top</);
  assert.match(page, />Base</);
  assert.match(page, /BASE_PAINTS/);
  assert.match(readFileSync(join(root, 'src/data/visualizer-two-tone.mjs'), 'utf8'), /Antique White/);
  assert.match(page, /data-viz-summary-top/);
  assert.match(page, /data-viz-summary-base/);
  assert.match(client, /Wood: Two-tone|Two-tone/);
  assert.match(client, /topStain/);
  assert.match(client, /twoToneFields/);
  assert.equal(DASH.test(page + client + readFileSync(join(root, 'src/data/visualizer-two-tone.mjs'), 'utf8')), false);
});

async function startStatic() {
  const { default: fs } = await import('node:fs');
  const { default: path } = await import('node:path');
  const dist = existsSync(join(root, 'dist/see-it-in-my-space.html')) ? join(root, 'dist') : join(root, 'dist/foothills-demo');
  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
  const server = createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.startsWith('/foothills-demo')) p = p.slice('/foothills-demo'.length) || '/';
    let f = path.join(dist, p);
    if (!f.startsWith(dist)) { res.writeHead(403); res.end(); return; }
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    else if (!fs.existsSync(f) && fs.existsSync(f + '.html')) f = f + '.html';
    if (!fs.existsSync(f)) { res.writeHead(404); res.end('missing'); return; }
    res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' });
    res.end(fs.readFileSync(f));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return { origin: `http://127.0.0.1:${port}`, close: () => server.close() };
}

async function openWoodStep(page, origin, jpeg, { hangRender = true, preview } = {}) {
  await page.route('**/api/visualize-photo', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, token: 'ok', hash: 'abc' }) });
  });
  await page.route('**/api/visualize', async (route) => {
    if (hangRender) {
      await new Promise(() => {});
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ok: true, mime: 'image/jpeg', image: preview, remaining: 0, needsLead: true }),
    });
  });
  await page.goto(`${origin}/see-it-in-my-space?product=${CARLISLE}`, { waitUntil: 'load' });
  await page.setInputFiles('#viz-photo', { name: 'room.jpg', mimeType: 'image/jpeg', buffer: jpeg });
  await page.locator('[data-viz-thumb]').waitFor({ state: 'visible' });
  const photoContinue = [
    page.locator('[data-viz-dock-primary]:visible'),
    page.getByRole('button', { name: 'Continue to table' }),
  ];
  for (const locator of photoContinue) {
    if (await locator.count()) { await locator.first().click(); break; }
  }
  const woodContinue = [
    page.locator('[data-viz-card-continue]:visible'),
    page.locator('[data-viz-table-continue]:visible'),
    page.locator('[data-viz-next="wood"]:visible'),
    page.locator('[data-viz-dock-primary]:visible'),
  ];
  for (const locator of woodContinue) {
    if (await locator.count()) { await locator.first().click(); break; }
  }
  await page.locator('[data-step="wood"]').waitFor({ state: 'visible' });
}

test('Playwright: two-tone Top and Base rows stay usable at 390px', {
  skip: !distFile('see-it-in-my-space.html') && 'run npm run build first',
}, async () => {
  const { chromium } = await import('playwright-core');
  const server = await startStatic();
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const jpeg = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'base64');
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await openWoodStep(page, server.origin, jpeg);
    assert.equal(await page.locator('[data-viz-two-tone]').isHidden(), true);
    await page.locator('[data-finish-id="painted-two-tone"]').click();
    await page.locator('[data-viz-two-tone]').waitFor({ state: 'visible' });
    await page.waitForTimeout(800);
    assert.equal(await page.locator('[data-step="wood"]').isVisible(), true);
    assert.equal(await page.locator('[data-viz-stain]').isHidden(), true);
    assert.equal(await page.locator('[data-viz-two-tone]').isVisible(), true);
    const legends = await page.locator('[data-viz-two-tone] legend').allTextContents();
    assert.deepEqual(legends, ['Top', 'Base']);
    const line = await page.locator('[data-viz-two-tone-line]').textContent();
    assert.equal(line, 'Top: Brown Maple, Natural stain; Base: Black');
    assert.equal(DASH.test(line || ''), false);
    assert.equal(await page.locator('input[name="top"]:checked').getAttribute('value'), 'brown-maple');
    assert.equal(await page.locator('input[name="base"]:checked').getAttribute('value'), 'black');
    const topCheck = await page.locator('[data-top-id="brown-maple"] .viz-swatch__check').evaluate((el) => getComputedStyle(el).display);
    assert.equal(topCheck, 'block');
    const boxes = await page.locator('[data-viz-two-tone] .viz-swatch:not([hidden])').evaluateAll((els) => els.map((el) => {
      const box = el.getBoundingClientRect();
      return { w: box.width, h: box.height, left: box.left, right: box.right };
    }));
    assert.ok(boxes.length >= 8, 'Top and Base swatches are visible');
    assert.ok(boxes.every((box) => box.w >= 44 && box.h >= 44), `two-tone targets stay at least 44px: ${JSON.stringify(boxes)}`);
    const view = page.viewportSize();
    assert.ok(view && boxes.every((box) => box.left >= 0 && box.right <= view.width + 1), 'two-tone swatches stay inside the 390px screen');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(overflow <= 1, `two-tone overflow ${overflow} at 390`);
    await page.locator('[data-top-id="cherry"]').evaluate((el) => el.click());
    await page.locator('[data-top-stain-id="michaels"]').evaluate((el) => el.click());
    assert.equal(await page.locator('[data-viz-two-tone-line]').textContent(), 'Top: Cherry, Michaels stain; Base: Black');
    await page.close();

    const summaryPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const bodies = [];
    await summaryPage.route('**/api/visualize-photo', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, token: 'ok', hash: 'abc' }) });
    });
    await summaryPage.route('**/api/visualize', async (route) => {
      bodies.push(route.request().postDataJSON());
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, mime: 'image/jpeg', image: jpeg.toString('base64'), remaining: 0, needsLead: true }),
      });
    });
    await summaryPage.goto(`${server.origin}/see-it-in-my-space?product=${CARLISLE}`, { waitUntil: 'load' });
    await summaryPage.setInputFiles('#viz-photo', { name: 'room.jpg', mimeType: 'image/jpeg', buffer: jpeg });
    await summaryPage.locator('[data-viz-thumb]').waitFor({ state: 'visible' });
    await summaryPage.locator('[data-viz-dock-primary]:visible').click();
    const woodContinue = [
      summaryPage.locator('[data-viz-card-continue]:visible'),
      summaryPage.locator('[data-viz-table-continue]:visible'),
      summaryPage.locator('[data-viz-next="wood"]:visible'),
      summaryPage.locator('[data-viz-dock-primary]:visible'),
    ];
    for (const locator of woodContinue) {
      if (await locator.count()) { await locator.first().click(); break; }
    }
    await summaryPage.locator('[data-step="wood"]').waitFor({ state: 'visible' });
    await summaryPage.locator('[data-finish-id="painted-two-tone"]').click();
    await summaryPage.locator('[data-viz-two-tone-preview]').click();
    await summaryPage.locator('[data-viz-preview]').waitFor({ state: 'visible', timeout: 8000 });
    assert.equal(await summaryPage.locator('[data-viz-summary-wood]').textContent(), 'Two-tone');
    assert.equal(await summaryPage.locator('[data-viz-summary-top]').textContent(), 'Brown Maple, Natural stain');
    assert.equal(await summaryPage.locator('[data-viz-summary-base]').textContent(), 'Black');
    assert.equal(bodies.length, 1);
    assert.equal(bodies[0].finish, 'painted-two-tone');
    assert.equal(bodies[0].top, 'brown-maple');
    assert.equal(bodies[0].topStain, 'natural');
    assert.equal(bodies[0].base, 'black');
    await summaryPage.close();
  } finally {
    await browser.close();
    server.close();
  }
});

async function pickerInView(page) {
  await page.waitForFunction(() => {
    const panel = document.querySelector('[data-viz-two-tone]');
    const header = document.querySelector('.header');
    const line = document.querySelector('[data-viz-two-tone-line]');
    const topRow = document.querySelector('[data-viz-top-species]');
    if (!panel || panel.hidden || !line || !topRow) return false;
    const lineBox = line.getBoundingClientRect();
    const topBox = topRow.getBoundingClientRect();
    const headerBottom = header ? header.getBoundingClientRect().bottom : 0;
    return lineBox.top >= headerBottom - 2
      && lineBox.top <= headerBottom + 24
      && lineBox.bottom <= window.innerHeight
      && topBox.top >= headerBottom - 2
      && topBox.top < window.innerHeight - 44;
  }, null, { timeout: 4000 });
}

test('Playwright: Two-Tone stays on the Wood step until Preview this combo', {
  skip: !distFile('see-it-in-my-space.html') && 'run npm run build first',
}, async () => {
  const { chromium } = await import('playwright-core');
  const server = await startStatic();
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const jpeg = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'base64');
  try {
    for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
      const page = await browser.newPage({ viewport });
      const bodies = [];
      await page.route('**/api/visualize-photo', async (route) => {
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, token: 'ok', hash: 'abc' }) });
      });
      await page.route('**/api/visualize', async (route) => {
        bodies.push(route.request().postDataJSON());
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ok: true, mime: 'image/jpeg', image: jpeg.toString('base64'), remaining: 1, needsLead: false }),
        });
      });
      await page.goto(`${server.origin}/see-it-in-my-space?product=${CARLISLE}`, { waitUntil: 'load' });
      await page.setInputFiles('#viz-photo', { name: 'room.jpg', mimeType: 'image/jpeg', buffer: jpeg });
      await page.locator('[data-viz-thumb]').waitFor({ state: 'visible' });
      const photoContinue = [
        page.locator('[data-viz-dock-primary]:visible'),
        page.getByRole('button', { name: 'Continue to table' }),
      ];
      for (const locator of photoContinue) {
        if (await locator.count()) { await locator.first().click(); break; }
      }
      const woodContinue = [
        page.locator('[data-viz-card-continue]:visible'),
        page.locator('[data-viz-table-continue]:visible'),
        page.locator('[data-viz-next="wood"]:visible'),
        page.locator('[data-viz-dock-primary]:visible'),
      ];
      for (const locator of woodContinue) {
        if (await locator.count()) { await locator.first().click(); break; }
      }
      await page.locator('[data-step="wood"]').waitFor({ state: 'visible' });
      await page.locator('[data-finish-id="painted-two-tone"]').click();
      await page.locator('[data-viz-two-tone]').waitFor({ state: 'visible' });
      await pickerInView(page);
      await page.waitForTimeout(800);
      assert.equal(await page.locator('[data-step="wood"]').isVisible(), true);
      assert.equal(bodies.length, 0, `two-tone tap sent a render at ${viewport.width}`);
      const button = page.locator('[data-viz-two-tone-preview]');
      assert.equal(await button.textContent(), 'Preview this combo');
      const order = await page.locator('[data-viz-two-tone]').evaluate((panel) => {
        const base = panel.querySelector('[data-viz-base-grid]');
        const preview = panel.querySelector('[data-viz-two-tone-preview]');
        return Boolean(base && preview && (base.compareDocumentPosition(preview) & Node.DOCUMENT_POSITION_FOLLOWING));
      });
      assert.equal(order, true, 'Preview this combo follows the Base row');
      const buttonBox = await button.evaluate((el) => {
        const box = el.getBoundingClientRect();
        return { w: box.width, h: box.height, top: box.top };
      });
      const baseBottom = await page.locator('[data-viz-base-grid]').evaluate((el) => el.getBoundingClientRect().bottom);
      assert.ok(buttonBox.top >= baseBottom - 1, 'Preview this combo sits after the Base row');
      assert.ok(buttonBox.h >= 44, `preview button height ${buttonBox.h}`);
      if (viewport.width === 390) {
        const panelWidth = await page.locator('[data-viz-two-tone]').evaluate((el) => el.getBoundingClientRect().width);
        assert.ok(buttonBox.w >= panelWidth - 1, `preview button width ${buttonBox.w} at 390`);
        assert.equal(await page.locator('[data-viz-dock]').isVisible(), true);
        assert.equal((await page.locator('[data-viz-dock-primary]').textContent() || '').trim(), 'Preview this combo');
      } else {
        assert.equal(await page.locator('[data-viz-dock]').isHidden(), true);
      }
      await page.locator('[data-top-id="cherry"]').evaluate((el) => el.click());
      await page.locator('[data-top-stain-id="michaels"]').evaluate((el) => el.click());
      await page.locator('[data-base-id="gray"]').evaluate((el) => el.click());
      await page.waitForTimeout(800);
      assert.equal(bodies.length, 0, `top or base change sent a render at ${viewport.width}`);
      assert.equal(await page.locator('[data-step="wood"]').isVisible(), true);
      assert.equal(await page.locator('[data-viz-two-tone-line]').textContent(), 'Top: Cherry, Michaels stain; Base: Gray');
      if (viewport.width === 390) await page.locator('[data-viz-dock-primary]').click();
      else await button.click();
      await page.locator('[data-viz-preview]').waitFor({ state: 'visible', timeout: 8000 });
      assert.equal(bodies.length, 1);
      assert.equal(bodies[0].finish, 'painted-two-tone');
      assert.equal(bodies[0].top, 'cherry');
      assert.equal(bodies[0].topStain, 'michaels');
      assert.equal(bodies[0].base, 'gray');

      await page.locator('[data-retry-finish="brown-maple"]').click();
      for (let i = 0; i < 40 && bodies.length < 2; i += 1) await page.waitForTimeout(100);
      const afterSingle = bodies.length;
      assert.equal(afterSingle, 2);
      const remainingBefore = await page.locator('[data-viz-remaining]').textContent();
      await page.locator('[data-retry-finish="painted-two-tone"]').click();
      await page.locator('[data-step="wood"]').waitFor({ state: 'visible' });
      await page.locator('[data-viz-two-tone]').waitFor({ state: 'visible' });
      await pickerInView(page);
      await page.waitForTimeout(800);
      assert.equal(bodies.length, afterSingle, `two-tone shortcut sent a render at ${viewport.width}`);
      assert.equal(await page.locator('[data-viz-remaining]').textContent(), remainingBefore);
      await page.locator('[data-top-id="cherry"]').evaluate((el) => el.click());
      await page.locator('[data-base-id="white"]').evaluate((el) => el.click());
      await page.waitForTimeout(800);
      assert.equal(bodies.length, afterSingle, `shortcut top or base change sent a render at ${viewport.width}`);
      if (viewport.width === 390) {
        assert.equal((await page.locator('[data-viz-dock-primary]').textContent() || '').trim(), 'Preview this combo');
        await page.locator('[data-viz-dock-primary]').click();
      } else {
        await page.locator('[data-viz-two-tone-preview]').click();
      }
      await page.locator('[data-viz-preview]').waitFor({ state: 'visible', timeout: 8000 });
      assert.equal(bodies.length, afterSingle + 1);
      assert.equal(bodies.at(-1).finish, 'painted-two-tone');
      assert.equal(bodies.at(-1).top, 'cherry');
      assert.equal(bodies.at(-1).base, 'white');
      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
});
