import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  topFinishParam,
  trackGa4Event,
  trackTwoToneSelected,
  trackWoodSelected,
  twoToneSelectedParams,
  woodSelectedParams,
} from '../src/data/visualizer-analytics.mjs';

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

test('wood_selected and two_tone_selected payloads use finish ids and no personal data', () => {
  assert.deepEqual(woodSelectedParams({
    species: 'cherry',
    stain: 'michaels',
    productSlug: CARLISLE,
  }), {
    species: 'cherry',
    stain: 'michaels',
    product_slug: CARLISLE,
    is_two_tone: false,
  });
  assert.deepEqual(woodSelectedParams({
    species: 'as-shown',
    stain: 'natural',
    productSlug: CARLISLE,
  }), {
    species: 'as-shown',
    stain: '',
    product_slug: CARLISLE,
    is_two_tone: false,
  });
  assert.deepEqual(woodSelectedParams({
    species: 'painted-two-tone',
    stain: 'natural',
    productSlug: CARLISLE,
  }), {
    species: 'painted-two-tone',
    stain: 'natural',
    product_slug: CARLISLE,
    is_two_tone: true,
  });
  assert.equal(topFinishParam('brown-maple', 'natural'), 'brown-maple');
  assert.equal(topFinishParam('cherry', 'michaels'), 'cherry:michaels');
  assert.deepEqual(twoToneSelectedParams({
    top: 'cherry',
    topStain: 'michaels',
    base: 'black',
    productSlug: CARLISLE,
  }), {
    top_finish: 'cherry:michaels',
    base_finish: 'black',
    product_slug: CARLISLE,
  });
  const blob = JSON.stringify([
    woodSelectedParams({ species: 'cherry', stain: 'michaels', productSlug: CARLISLE }),
    twoToneSelectedParams({ top: 'cherry', topStain: 'michaels', base: 'black', productSlug: CARLISLE }),
  ]);
  assert.equal(/@|data:image|555-|Pat|photo/i.test(blob), false);
});

test('mocked gtag receives wood_selected and two_tone_selected, and a missing gtag is a no-op', () => {
  const host = mockHost();
  assert.equal(trackWoodSelected({
    species: 'painted-two-tone',
    stain: 'natural',
    productSlug: CARLISLE,
  }, host), true);
  assert.equal(trackTwoToneSelected({
    top: 'brown-maple',
    topStain: 'natural',
    base: 'black',
    productSlug: CARLISLE,
  }, host), true);
  assert.equal(trackTwoToneSelected({
    top: 'cherry',
    topStain: 'michaels',
    base: 'antique-white',
    productSlug: CARLISLE,
  }, host), true);
  assert.deepEqual(host.calls, [
    {
      type: 'event',
      name: 'wood_selected',
      params: {
        species: 'painted-two-tone',
        stain: 'natural',
        product_slug: CARLISLE,
        is_two_tone: true,
      },
    },
    {
      type: 'event',
      name: 'two_tone_selected',
      params: {
        top_finish: 'brown-maple',
        base_finish: 'black',
        product_slug: CARLISLE,
      },
    },
    {
      type: 'event',
      name: 'two_tone_selected',
      params: {
        top_finish: 'cherry:michaels',
        base_finish: 'antique-white',
        product_slug: CARLISLE,
      },
    },
  ]);
  assert.equal(trackGa4Event('wood_selected', { species: 'oak' }, {}), false);
  assert.equal(trackTwoToneSelected({ top: 'cherry', base: '' }, host), false);
});

test('the visualizer client fires wood_selected and two_tone_selected through the guarded helper', () => {
  const client = readFileSync(join(root, 'src/scripts/visualizer-client.js'), 'utf8');
  const helper = readFileSync(join(root, 'src/data/visualizer-analytics.mjs'), 'utf8');
  assert.match(client, /trackWoodSelected/);
  assert.match(client, /trackTwoToneSelected/);
  assert.match(client, /trackCurrentTwoTone/);
  assert.match(helper, /typeof gtag !== 'function'/);
  assert.match(helper, /gtag\('event', name, params\)/);
  assert.equal(/\b(email|phone|firstName|lastName|photo)\b/.test(helper.replace(/\/\*[\s\S]*?\*\//g, '')), false);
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
    await page.route('**/api/visualize-photo', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, token: 'ok', hash: 'abc' }) });
    });
    await page.route('**/api/visualize', async (route) => {
      await new Promise(() => {});
    });
    await page.goto(`${server.origin}/see-it-in-my-space?product=${CARLISLE}`, { waitUntil: 'load' });
    await page.evaluate(() => {
      window.__gtagCalls = window.__gtagCalls || [];
      const previous = window.gtag;
      window.gtag = function () {
        window.__gtagCalls.push(Array.prototype.slice.call(arguments));
        if (typeof previous === 'function' && previous !== window.gtag) {
          return previous.apply(this, arguments);
        }
      };
    });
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
    await page.waitForTimeout(800);
    if (await page.locator('[data-step="wood"]').isHidden()) {
      const change = page.locator('[data-viz-change-wood]');
      if (await change.isVisible()) await change.click();
      else await page.locator('[data-viz-goto="wood"]').click();
      await page.locator('[data-step="wood"]').waitFor({ state: 'visible' });
    }
    await page.locator('[data-top-id="cherry"]').evaluate((el) => el.click());
    await page.locator('[data-top-stain-id="michaels"]').evaluate((el) => el.click());
    await page.locator('[data-base-id="gray"]').evaluate((el) => el.click());
    const calls = await page.evaluate(() => window.__gtagCalls);
    const events = calls.filter((row) => row[0] === 'event').map((row) => ({ name: row[1], params: row[2] }));
    const wood = events.filter((row) => row.name === 'wood_selected');
    const twoTone = events.filter((row) => row.name === 'two_tone_selected');
    assert.equal(wood.some((row) => row.params.is_two_tone === false && row.params.species === 'cherry' && row.params.stain === 'natural' && row.params.product_slug === CARLISLE), true);
    assert.equal(wood.some((row) => row.params.is_two_tone === true && row.params.species === 'painted-two-tone' && row.params.product_slug === CARLISLE), true);
    assert.deepEqual(twoTone[0].params, {
      top_finish: 'brown-maple',
      base_finish: 'black',
      product_slug: CARLISLE,
    });
    assert.equal(twoTone.some((row) => row.params.top_finish === 'cherry:michaels' && row.params.base_finish === 'black'), true);
    assert.equal(twoTone.some((row) => row.params.top_finish === 'cherry:michaels' && row.params.base_finish === 'gray'), true);
    const blob = JSON.stringify(events);
    assert.equal(/@example|data:image|555-0100/.test(blob), false);
    await page.close();
  } finally {
    await browser.close();
    server.close();
  }
});
