import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { visualizerPickerHandles } from '../src/data/visualizer.mjs';
import { DINING_TABLE_HANDLES } from '../src/data/featured-dining.mjs';
import { auditImgs } from './check-alts.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const catalog = JSON.parse(readFileSync(join(root, 'src/data/catalog.json'), 'utf8'));
const DASH = /[\u2013\u2014]/;
const TABLE = 'almanzo-amish-extendable-top-reclaimed-wood-dining-table';
const OTHER = 'xavier-trestle-table';

function read(rel) {
  return readFileSync(join(root, rel), 'utf8');
}

function distFile(rel) {
  const direct = join(root, 'dist', rel);
  if (existsSync(direct)) return direct;
  const nested = join(root, 'dist/foothills-demo', rel);
  return existsSync(nested) ? nested : '';
}

test('the visualizer picker starts with the homepage dining tables and stays within 12 pieces', () => {
  const handles = visualizerPickerHandles(catalog.collections['dining-tables'].products);
  assert.deepEqual(handles.slice(0, 4), DINING_TABLE_HANDLES);
  assert.ok(handles.length >= 8 && handles.length <= 12);
  for (const handle of handles) {
    assert.equal(catalog.collections['dining-tables'].products.includes(handle), true, handle);
  }
});

test('source pages link See It in My Space from home, nav, and dining table product pages', () => {
  const home = read('src/pages/index.astro');
  const pdp = read('src/pages/products/[handle].astro');
  const base = read('src/layouts/Base.astro');
  const customize = read('src/data/pagecfg.ts');
  const page = read('src/pages/see-it-in-my-space.astro');
  assert.match(home, /\/see-it-in-my-space/);
  assert.match(home, /See it in my space/);
  assert.match(pdp, /See It in My Space/);
  assert.match(pdp, /dining-tables/);
  assert.match(base, /\/see-it-in-my-space/);
  assert.match(customize, /See It in My Space/);
  assert.match(page, /Add your room photo/);
  assert.match(page, /Take a photo/);
  assert.match(page, /Upload a photo/);
  assert.match(page, /capture="environment"/);
  assert.match(page, /role="dialog"/);
  assert.match(page, /aria-modal="true"/);
  assert.match(page, /Generate room preview/);
  const finishes = read('src/data/visualizer.mjs');
  assert.match(finishes, /Keep table's shown wood & stain/);
  assert.match(finishes, /Natural Walnut/);
  assert.match(finishes, /Hickory/);
  assert.match(finishes, /Rustic \/ Reclaimed/);
  assert.match(page, /data-finish-ids|finishesForTable|offeredFinishIds/);
  const headers = read('public/_headers');
  assert.match(headers, /camera=\(self\)/);
  assert.equal(headers.includes('interest-cohort'), false);
  assert.equal(headers.includes('camera=()'), false);
  const client = read('public/visualizer.js');
  assert.match(client, /setCameraNote\(""\)/);
  assert.match(finishes, /Quarter-Sawn White Oak/);
  assert.match(finishes, /Painted \/ Two-Tone/);
  assert.equal(DASH.test(page + home + pdp + finishes), false);
});

test('built visualizer and dining table pages keep the entry points, with no dash or alt issues', {
  skip: !distFile('see-it-in-my-space.html') && 'run npm run build first',
}, () => {
  const viz = readFileSync(distFile('see-it-in-my-space.html'), 'utf8');
  const pdp = readFileSync(distFile(`products/${TABLE}.html`), 'utf8');
  const bench = distFile('products/west-lake-mission-amish-bench-with-back.html');
  const home = readFileSync(distFile('index.html'), 'utf8');
  assert.match(viz, /See it in my space/i);
  assert.match(viz, /Generate room preview/);
  assert.match(viz, /Keep table(?:'|&#39;)s shown wood &amp; stain|Keep table's shown wood &amp; stain/);
  assert.match(viz, /Take a photo/);
  assert.match(viz, /Upload a photo/);
  assert.match(viz, /accept="image\/jpeg,image\/png,image\/webp"/);
  assert.match(viz, /accept="image\/\*"/);
  assert.match(viz, /capture="environment"/);
  assert.match(viz, /role="dialog"/);
  assert.match(viz, /aria-modal="true"/);
  assert.match(viz, /data-viz-camera/);
  assert.match(viz, /data-viz-catalog/);
  assert.match(viz, new RegExp(OTHER));
  const catalogMatch = viz.match(/<script type="application\/json" data-viz-catalog>([\s\S]*?)<\/script>/);
  assert.ok(catalogMatch, 'visualizer catalog json');
  const vizCatalog = JSON.parse(catalogMatch[1]);
  const vizHandles = vizCatalog.map((row) => row.handle);
  for (const handle of catalog.collections['dining-tables'].products) {
    assert.equal(vizHandles.includes(handle), true, handle);
    const row = vizCatalog.find((item) => item.handle === handle);
    assert.ok(row.finishes.includes('as-shown'), handle);
    const pdpHtml = readFileSync(distFile(`products/${handle}.html`), 'utf8');
    assert.match(pdpHtml, /See It in My Space/, handle);
    assert.match(pdpHtml, new RegExp(`/see-it-in-my-space\\?product=${handle}`), handle);
  }
  assert.match(pdp, /See It in My Space/);
  assert.match(pdp, new RegExp(`/see-it-in-my-space\\?product=${TABLE}`));
  if (bench) assert.equal(readFileSync(bench, 'utf8').includes('pdp__space'), false);
  assert.match(home, /\/see-it-in-my-space/);
  assert.equal(DASH.test(viz), false);
  assert.deepEqual(auditImgs(viz), []);
  assert.deepEqual(auditImgs(pdp), []);
});

test('Playwright: product query, overflow, and nav stay intact at 360, 390, 1280, and 1440', {
  skip: !distFile('see-it-in-my-space.html') && 'run npm run build first',
}, async () => {
  const { chromium } = await import('playwright-core');
  const server = await startStatic();
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  try {
    for (const width of [360, 390, 1280, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: width < 800 ? 844 : 900 } });
      await page.goto(`${server.origin}/see-it-in-my-space?product=${OTHER}`, { waitUntil: 'load' });
      const title = await page.locator('[data-viz-title]').textContent();
      assert.match(title || '', /Xavier/i);
      assert.equal(await page.getByRole('button', { name: 'Take a photo' }).count(), 1);
      assert.equal(await page.getByRole('button', { name: 'Upload a photo' }).count(), 1);
      const takeBox = await page.getByRole('button', { name: 'Take a photo' }).boundingBox();
      const uploadBox = await page.getByRole('button', { name: 'Upload a photo' }).boundingBox();
      assert.ok(takeBox && takeBox.height >= 44, `Take a photo height at ${width}`);
      assert.ok(uploadBox && uploadBox.height >= 44, `Upload a photo height at ${width}`);
      const dialog = page.locator('[data-viz-camera]');
      assert.equal(await dialog.getAttribute('role'), 'dialog');
      assert.equal(await dialog.getAttribute('aria-modal'), 'true');
      assert.equal(await dialog.isHidden(), true);
      if (width === 1280) {
        await page.getByRole('button', { name: 'Take a photo' }).click();
        await Promise.race([
          dialog.waitFor({ state: 'visible', timeout: 4000 }).catch(() => null),
          page.locator('[data-viz-camera-note]').waitFor({ state: 'visible', timeout: 4000 }).catch(() => null),
        ]);
        const opened = await dialog.isVisible();
        const note = await page.locator('[data-viz-camera-note]').textContent();
        assert.ok(opened || /camera/i.test(note || ''), 'desktop Take a photo opens the camera or falls back');
        if (opened) {
          assert.equal(await page.getByRole('button', { name: 'Capture' }).count(), 1);
          await page.keyboard.press('Escape');
          assert.equal(await dialog.isHidden(), true);
        }
      }
      const selectedSrc = await page.locator('[data-viz-selected] img').evaluate((img) => `${img.getAttribute('src') || ''} ${img.getAttribute('srcset') || ''}`);
      assert.match(selectedSrc, /xavier-trestle-table/);
      assert.equal(selectedSrc.includes('almanzo-amish-extendable-top-reclaimed-wood-dining-table'), false);
      const visibleFinishes = async () => page.locator('[data-finish-id]:not([hidden])').evaluateAll((els) => els.map((el) => el.getAttribute('data-finish-id')));
      assert.deepEqual(await visibleFinishes(), ['as-shown', 'natural-walnut', 'cherry']);
      await page.locator('[data-handle="asheville-leg-table"]').click();
      assert.deepEqual(await visibleFinishes(), ['as-shown', 'quarter-sawn-white-oak', 'brown-maple', 'cherry', 'oak']);
      await page.locator('[data-handle="arts-crafts-pub-table"]').click();
      assert.deepEqual(await visibleFinishes(), ['as-shown', 'natural-walnut', 'quarter-sawn-white-oak', 'brown-maple', 'cherry', 'hickory', 'oak']);
      await page.locator('[data-handle="xavier-trestle-table"]').click();
      if (width === 390) {
        const cardWidths = await page.locator('.viz-pick').evaluateAll((els) => els.map((el) => el.getBoundingClientRect().width));
        assert.ok(cardWidths.length >= 8, 'featured picker cards');
        assert.ok(cardWidths.every((cardWidth) => cardWidth >= 130), `390px picker cards too narrow: ${cardWidths.join(',')}`);
        const titleWidth = await page.locator('[data-viz-title]').evaluate((el) => el.getBoundingClientRect().width);
        assert.ok(titleWidth >= 240, `390px selected title width ${titleWidth}`);
        const checked = await page.locator('input[name="finish"]:checked').getAttribute('value');
        assert.equal(checked, 'as-shown');
        await page.evaluate(() => {
          const note = document.querySelector('[data-viz-camera-note]');
          note.hidden = false;
          note.textContent = 'The camera could not start. Choose a photo from your files instead.';
        });
        const jpeg = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'base64');
        await page.setInputFiles('#viz-photo', { name: 'room.jpg', mimeType: 'image/jpeg', buffer: jpeg });
        await page.locator('[data-viz-thumb]').waitFor({ state: 'visible' });
        assert.equal(await page.locator('[data-viz-camera-note]').isHidden(), true);
      }
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(overflow <= 1, `visualizer overflow ${overflow} at ${width}`);
      const navWrap = await page.evaluate(() => {
        const nav = document.querySelector('.nav > ul');
        if (!nav || getComputedStyle(nav).display === 'none') return 0;
        return nav.scrollWidth - nav.clientWidth;
      });
      assert.ok(navWrap <= 1, `nav overflow ${navWrap} at ${width}`);
      await page.goto(`${server.origin}/products/${TABLE}`, { waitUntil: 'load' });
      const cta = page.getByRole('link', { name: 'See It in My Space' });
      assert.equal(await cta.count() > 0, true);
      const pdpOverflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(pdpOverflow <= 1, `pdp overflow ${pdpOverflow} at ${width}`);
      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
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
  return {
    origin: `http://127.0.0.1:${port}`,
    close: () => server.close(),
  };
}
