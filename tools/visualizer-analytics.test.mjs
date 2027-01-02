import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { sanitizeParams, trackEvent, trackTwoToneSelected } from '../src/data/analytics.mjs';
import { NATURAL_STAIN_ID } from '../src/data/table-stains.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const CARLISLE = 'carlisle-round-table';

function distFile(rel) {
  const direct = join(root, 'dist', rel);
  if (existsSync(direct)) return direct;
  const nested = join(root, 'dist/foothills-demo', rel);
  return existsSync(nested) ? nested : '';
}

function mockHost() {
  const calls = [];
  return {
    calls,
    gtag(type, name, params) {
      calls.push({ type, name, params });
    },
  };
}

function topFinishParam(top, topStain) {
  const species = String(top || '').trim();
  const stain = String(topStain || NATURAL_STAIN_ID).trim() || NATURAL_STAIN_ID;
  if (!species) return '';
  return stain === NATURAL_STAIN_ID ? species : `${species}:${stain}`;
}

test('wood_selected and two_tone_selected payloads use finish ids and no personal data', () => {
  const host = mockHost();
  assert.equal(trackEvent('wood_selected', {
    product_slug: CARLISLE,
    wood: 'cherry',
    stain: 'michaels',
    is_two_tone: false,
    email: 'pat@example.com',
    phone: '864-457-2400',
    name: 'Pat',
  }, host), true);
  assert.deepEqual(host.calls[0], {
    type: 'event',
    name: 'wood_selected',
    params: {
      product_slug: CARLISLE,
      wood: 'cherry',
      stain: 'michaels',
      is_two_tone: false,
    },
  });
  assert.equal(trackEvent('wood_selected', {
    product_slug: CARLISLE,
    wood: 'painted-two-tone',
    stain: 'natural',
    is_two_tone: true,
  }, host), true);
  assert.equal(host.calls[1].params.is_two_tone, true);
  assert.equal(host.calls[1].params.wood, 'painted-two-tone');
  assert.equal(topFinishParam('brown-maple', 'natural'), 'brown-maple');
  assert.equal(topFinishParam('cherry', 'michaels'), 'cherry:michaels');
  assert.equal(trackTwoToneSelected({
    top: topFinishParam('brown-maple', 'natural'),
    base: 'black',
    productSlug: CARLISLE,
  }, host), true);
  assert.deepEqual(host.calls[2].params, {
    top_finish: 'brown-maple',
    base_finish: 'black',
    product_slug: CARLISLE,
    is_two_tone: true,
  });
  assert.equal(trackTwoToneSelected({
    top: topFinishParam('cherry', 'michaels'),
    base: 'antique-white',
    productSlug: CARLISLE,
  }, host), true);
  assert.deepEqual(host.calls[3].params, {
    top_finish: 'cherry:michaels',
    base_finish: 'antique-white',
    product_slug: CARLISLE,
    is_two_tone: true,
  });
  const dropped = sanitizeParams({
    species: 'cherry',
    wood: 'cherry',
    email: 'pat@example.com',
    photo: 'data:image/jpeg;base64,AAAA',
  });
  assert.deepEqual(dropped, { wood: 'cherry' });
  const blob = JSON.stringify(host.calls);
  assert.equal(/@example|data:image|864-457|Pat/.test(blob), false);
});

test('mocked gtag is a no-op when gtag is missing, and the client uses the shared helper', () => {
  assert.equal(trackEvent('wood_selected', { wood: 'oak', is_two_tone: false }, {}), false);
  assert.equal(trackTwoToneSelected({ top: 'cherry', base: 'black', productSlug: CARLISLE }, {}), false);
  const client = readFileSync(join(root, 'src/scripts/visualizer-client.js'), 'utf8');
  const helper = readFileSync(join(root, 'src/data/analytics.mjs'), 'utf8');
  assert.match(client, /from '\.\.\/data\/analytics\.mjs'/);
  assert.match(client, /trackTwoToneSelected/);
  assert.match(client, /is_two_tone: isTwoToneFinish\(wood\)/);
  assert.match(client, /trackCurrentTwoTone/);
  assert.match(helper, /typeof gtag !== 'function'/);
  assert.match(helper, /gtag\('event', name, sanitizeParams\(params\)\)/);
  assert.equal(client.includes('visualizer-analytics'), false);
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

test('Playwright: mocked gtag records the default two-tone combo and a later top or base change', {
  skip: !distFile('see-it-in-my-space.html') && 'run npm run build first',
}, async () => {
  const { chromium } = await import('playwright-core');
  const server = await startStatic();
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const jpeg = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'base64');
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.addInitScript(() => {
      window.dataLayer = window.dataLayer || [];
      window.__gtagCalls = [];
      window.gtag = function () {
        window.dataLayer.push(arguments);
        window.__gtagCalls.push(Array.prototype.slice.call(arguments));
      };
    });
    await page.route('**/api/visualize-photo', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, token: 'ok', hash: 'abc' }) });
    });
    await page.route('**/api/visualize', async (route) => {
      await new Promise(() => {});
    });
    await page.goto(`${server.origin}/see-it-in-my-space?product=${CARLISLE}`, { waitUntil: 'load' });
    await page.setInputFiles('#viz-photo', { name: 'room.jpg', mimeType: 'image/jpeg', buffer: jpeg });
    await page.locator('[data-viz-thumb]').waitFor({ state: 'visible' });
    await page.locator('[data-viz-dock-primary]:visible').click();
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
    await page.locator('[data-finish-id="cherry"]').click();
    await page.locator('[data-finish-id="painted-two-tone"]').click();
    await page.locator('[data-step="wood"]').waitFor({ state: 'visible' });
    await page.locator('[data-viz-two-tone]').waitFor({ state: 'visible' });
    await page.waitForTimeout(800);
    assert.equal(await page.locator('[data-step="wood"]').isVisible(), true);
    await page.locator('[data-top-id="cherry"]').evaluate((el) => el.click());
    await page.locator('[data-top-stain-id="michaels"]').evaluate((el) => el.click());
    await page.locator('[data-base-id="gray"]').evaluate((el) => el.click());
    const calls = await page.evaluate(() => window.__gtagCalls);
    const events = calls.filter((row) => row[0] === 'event').map((row) => ({ name: row[1], params: row[2] }));
    const wood = events.filter((row) => row.name === 'wood_selected');
    const twoTone = events.filter((row) => row.name === 'two_tone_selected');
    assert.equal(wood.some((row) => row.params.is_two_tone === false && row.params.wood === 'cherry' && row.params.stain === 'natural' && row.params.product_slug === CARLISLE), true);
    assert.equal(wood.some((row) => row.params.is_two_tone === true && row.params.wood === 'painted-two-tone' && row.params.product_slug === CARLISLE), true);
    assert.deepEqual(twoTone[0].params, {
      top_finish: 'brown-maple',
      base_finish: 'black',
      product_slug: CARLISLE,
      is_two_tone: true,
    });
    assert.equal(twoTone.some((row) => row.params.top_finish === 'cherry:michaels' && row.params.base_finish === 'black'), true);
    assert.equal(twoTone.some((row) => row.params.top_finish === 'cherry:michaels' && row.params.base_finish === 'gray'), true);
    await page.locator('[data-viz-two-tone-preview]').evaluate((el) => el.click());
    let renderStarts = [];
    for (let i = 0; i < 40 && renderStarts.length === 0; i += 1) {
      await page.waitForTimeout(100);
      renderStarts = await page.evaluate(() => window.__gtagCalls.filter((row) => row[0] === 'event' && row[1] === 'render_started').map((row) => row[2]));
    }
    assert.equal(renderStarts.length, 1);
    assert.deepEqual(renderStarts[0], {
      product_slug: CARLISLE,
      wood: 'painted-two-tone',
      stain: 'michaels',
      is_two_tone: true,
      top_finish: 'cherry:michaels',
      base_finish: 'gray',
    });
    const blob = JSON.stringify(events);
    assert.equal(/@example|data:image|555-0100/.test(blob), false);
    await page.close();
  } finally {
    await browser.close();
    server.close();
  }
});
