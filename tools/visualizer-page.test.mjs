import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { visualizerPickerHandles, visualizerTableHandles } from '../src/data/visualizer.mjs';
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

test('the visualizer lists every dining table, with the homepage pieces first', () => {
  const collection = catalog.collections['dining-tables'].products;
  const featured = visualizerPickerHandles(collection);
  const handles = visualizerTableHandles(collection);
  assert.deepEqual(handles.slice(0, 4), DINING_TABLE_HANDLES);
  assert.equal(handles.length, collection.length);
  assert.equal(collection.length, 84);
  assert.equal(featured.length, 12);
  assert.equal(collection.includes('asheville-leg-table'), false);
  assert.equal(featured.includes('asheville-leg-table'), false);
  assert.equal(featured.includes('westin-pedestal-table'), true);
  assert.deepEqual(featured.slice(0, 4), DINING_TABLE_HANDLES);
  for (const handle of handles) {
    assert.equal(collection.includes(handle), true, handle);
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
  assert.equal(page.includes('viz-step__kicker'), false);
  assert.match(page, /35 to 40 seconds/);
  assert.match(page, /viz-progress-nav__bar/);
  assert.match(page, /id="viz-camera-capture"[^>]*accept="image\/jpeg,image\/png,image\/webp"/);
  assert.match(page, /viz-pick__check/);
  assert.match(page, /data-viz-render/);
  assert.match(page, /Book a visit/);
  assert.match(page, /Text us/);
  assert.match(page, /tel:\$\{SITE\.tel\}|tel:\+18644572400/);
  assert.equal(/beta|Phase 1|We fix orientation/i.test(page), false);
  assert.match(read('src/styles/demo.css'), /prefers-reduced-motion/);
  assert.match(read('src/scripts/visualizer-client.js'), /mockLoading/);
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
  const client = read('src/scripts/visualizer-client.js');
  assert.match(client, /setCameraNote\(''\)/);
  assert.match(client, /Getting ready/);
  assert.match(page, /visualizerDisplayName|Arts and Crafts/);
  assert.match(client, /35 to 40 seconds|progressCopy/);
  assert.match(read('src/styles/demo.css'), /is-rerendering[\s\S]*viz-compare__bar/);
  assert.match(read('src/styles/demo.css'), /scroll-margin-bottom/);
  assert.equal(/15 to 20/.test(client), false);
  assert.match(finishes, /Quarter-Sawn White Oak/);
  assert.match(finishes, /Painted \/ Two-Tone/);
  assert.equal(DASH.test(page + home + pdp + finishes + client), false);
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
  assert.match(viz, /id="viz-camera-capture"[^>]*accept="image\/jpeg,image\/png,image\/webp"/);
  assert.equal(viz.includes('accept="image/*"'), false);
  assert.match(viz, /capture="environment"/);
  assert.match(viz, /role="dialog"/);
  assert.match(viz, /aria-modal="true"/);
  assert.match(viz, /data-viz-camera/);
  assert.match(viz, /data-viz-catalog/);
  assert.match(viz, /35 to 40 seconds/);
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
  const jpeg = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'base64');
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
      await page.setInputFiles('#viz-photo', { name: 'room.jpg', mimeType: 'image/jpeg', buffer: jpeg });
      await page.locator('[data-viz-thumb]').waitFor({ state: 'visible' });
      if (width >= 1280) {
        await page.evaluate(() => window.scrollTo(0, 0));
        const continueBox = await page.getByRole('button', { name: 'Continue to table' }).boundingBox();
        const viewport = page.viewportSize();
        assert.ok(continueBox && viewport && continueBox.y + continueBox.height <= viewport.height + 1, `desktop Continue stays in the first screen at ${width}`);
      }
      await page.getByRole('button', { name: 'Continue to table' }).first().click();
      const selectedSrc = await page.locator('[data-viz-selected] img').evaluate((img) => `${img.getAttribute('src') || ''} ${img.getAttribute('srcset') || ''}`);
      assert.match(selectedSrc, /xavier-trestle-table/);
      assert.equal(selectedSrc.includes('almanzo-amish-extendable-top-reclaimed-wood-dining-table'), false);
      const visibleFinishes = async () => page.locator('[data-finish-id]:not([hidden])').evaluateAll((els) => els.map((el) => el.getAttribute('data-finish-id')));
      await page.getByRole('button', { name: 'Continue to wood' }).first().click();
      assert.deepEqual(await visibleFinishes(), ['as-shown', 'natural-walnut', 'cherry']);
      await page.getByRole('button', { name: 'Back to table' }).click();
      await page.locator('.viz-pick[data-handle="westin-pedestal-table"]').click();
      await page.getByRole('button', { name: 'Continue to wood' }).first().click();
      assert.deepEqual(await visibleFinishes(), ['as-shown', 'quarter-sawn-white-oak', 'brown-maple', 'cherry', 'oak']);
      await page.getByRole('button', { name: 'Back to table' }).click();
      await page.locator('.viz-pick[data-handle="arts-crafts-pub-table"]').click();
      await page.getByRole('button', { name: 'Continue to wood' }).first().click();
      assert.deepEqual(await visibleFinishes(), ['as-shown', 'natural-walnut', 'quarter-sawn-white-oak', 'brown-maple', 'cherry', 'hickory', 'oak']);
      await page.getByRole('button', { name: 'Back to table' }).click();
      await page.locator('.viz-pick[data-handle="baytown-double-pedestal-dining-table"]').click();
      await page.getByRole('button', { name: 'Continue to wood' }).first().click();
      assert.deepEqual(await visibleFinishes(), ['as-shown', 'natural-walnut', 'quarter-sawn-white-oak', 'brown-maple', 'cherry', 'hickory', 'oak']);
      await page.getByRole('button', { name: 'Back to table' }).click();
      await page.locator('.viz-pick[data-handle="xavier-trestle-table"]').click();
      if (width === 390) {
        const cardWidths = await page.locator('.viz-pick').evaluateAll((els) => els.filter((el) => !el.closest('li')?.hidden).map((el) => el.getBoundingClientRect().width));
        assert.ok(cardWidths.length >= 8, 'featured picker cards');
        assert.ok(cardWidths.every((cardWidth) => cardWidth >= 130), `390px picker cards too narrow: ${cardWidths.join(',')}`);
        await page.evaluate(() => window.scrollTo(0, 0));
        const actionHidden = await page.locator('.actionbar').evaluate((el) => getComputedStyle(el).display === 'none');
        assert.equal(actionHidden, true, '390px table step hides the site action bar');
        const filterBoxes = await page.locator('[data-viz-filters] .chip').evaluateAll((els) => els.map((el) => {
          const box = el.getBoundingClientRect();
          return { text: el.textContent, left: box.left, right: box.right };
        }));
        const view = page.viewportSize();
        assert.ok(filterBoxes.length >= 4, 'shape filters and More filters are present');
        assert.ok(view && filterBoxes.every((box) => box.left >= 0 && box.right <= view.width + 1), `filter chips stay inside the 390px screen: ${JSON.stringify(filterBoxes)}`);
        const dockBox = await page.locator('[data-viz-dock]').boundingBox();
        const firstCard = await page.locator('.viz-pick').first().boundingBox();
        assert.ok(firstCard && dockBox && firstCard.y >= 0 && firstCard.y + firstCard.height <= dockBox.y + 1, `390px first table card row sits above the sticky button, card=${firstCard && firstCard.y}+${firstCard && firstCard.height} dock=${dockBox && dockBox.y}`);
        await page.locator('.viz-pick[data-handle="arts-crafts-pub-table"]').click();
        await page.getByRole('button', { name: 'Continue to wood' }).first().click();
        await page.evaluate(() => window.scrollTo(0, 0));
        const woodDock = await page.locator('[data-viz-dock]').boundingBox();
        const firstSwatches = await page.locator('[data-finish-id]:not([hidden])').evaluateAll((els) => els.slice(0, 3).map((el) => {
          const box = el.getBoundingClientRect();
          const label = el.querySelector('span');
          const labelBox = label.getBoundingClientRect();
          return { bottom: box.bottom, labelBottom: labelBox.bottom, labelHeight: labelBox.height, text: label.textContent };
        }));
        assert.equal(firstSwatches.length, 3, 'wood step shows a first row of three swatches');
        assert.ok(woodDock && firstSwatches.every((row) => row.labelBottom <= woodDock.y + 1), `390px first wood swatch row sits above the sticky button: ${JSON.stringify(firstSwatches)} dock=${woodDock && woodDock.y}`);
        const oakFit = await page.locator('[data-finish-id="quarter-sawn-white-oak"] span').evaluate((el) => {
          const style = getComputedStyle(el);
          return { text: el.textContent, height: el.getBoundingClientRect().height, line: parseFloat(style.lineHeight) || 16, clip: el.scrollHeight - el.clientHeight };
        });
        assert.equal(oakFit.text, 'Quarter-Sawn White Oak');
        assert.ok(oakFit.height <= oakFit.line * 2 + 2, `Quarter-Sawn White Oak stays within 2 lines, height=${oakFit.height}`);
        assert.ok(oakFit.clip <= 1, 'Quarter-Sawn White Oak is not truncated');
        const checked = await page.locator('input[name="finish"]:checked').getAttribute('value');
        assert.equal(checked, 'as-shown');
        await page.locator('[data-viz-goto="photo"]').click();
        await page.evaluate(() => {
          const note = document.querySelector('[data-viz-camera-note]');
          note.hidden = false;
          note.textContent = 'The camera could not start. Choose a photo from your files instead.';
        });
        await page.locator('#viz-photo').evaluate((el) => { el.value = ''; });
        await page.setInputFiles('#viz-photo', { name: 'room-2.jpg', mimeType: 'image/jpeg', buffer: jpeg });
        await page.locator('[data-viz-camera-note]').waitFor({ state: 'hidden' });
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

test('loading and result keep one primary action and the preview controls reachable', {
  skip: !distFile('see-it-in-my-space.html') && 'run npm run build first',
}, async () => {
  const { chromium } = await import('playwright-core');
  const server = await startStatic();
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  try {
    const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await mobile.goto(`${server.origin}/see-it-in-my-space?product=${OTHER}&mockLoading=1`, { waitUntil: 'load' });
    await mobile.locator('[data-viz-render]').waitFor({ state: 'visible' });
    const visibleCancels = await mobile.getByRole('button', { name: 'Cancel' }).evaluateAll((els) => els.filter((el) => {
      const box = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      return box.width > 0 && box.height > 0 && style.visibility !== 'hidden' && style.display !== 'none';
    }).length);
    assert.equal(visibleCancels, 1, 'mobile loading shows one Cancel action');
    const statusBox = await mobile.locator('[data-viz-status]').boundingBox();
    assert.ok(!statusBox || statusBox.height <= 2, 'mobile loading does not repeat the status sentence');
    const hintVisible = await mobile.locator('[data-step="generate"] > .muted').evaluate((el) => {
      const style = getComputedStyle(el);
      return style.display !== 'none' && style.visibility !== 'hidden' && /35 to 40 seconds/.test(el.textContent || '');
    });
    assert.equal(hintVisible, true, 'loading keeps the 35 to 40 seconds hint visible');
    await mobile.close();

    const blank = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await blank.goto(`${server.origin}/see-it-in-my-space`, { waitUntil: 'load' });
    await blank.setInputFiles('#viz-photo', { name: 'room.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'base64') });
    await blank.getByRole('button', { name: 'Continue to table' }).click();
    const pressed = await blank.locator('.viz-pick[aria-pressed="true"]').count();
    assert.equal(pressed, 0, 'no table is preselected without a product query');
    assert.equal(await blank.getByRole('button', { name: 'Continue to wood' }).first().isDisabled(), true);
    await blank.close();

    const desktop = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await desktop.goto(`${server.origin}/see-it-in-my-space?product=${OTHER}&mockLoading=1`, { waitUntil: 'load' });
    await desktop.locator('[data-viz-render]').waitFor({ state: 'visible' });
    await desktop.locator('[data-step="generate"] h2').evaluate((el) => el.scrollIntoView({ block: 'start' }));
    const loadingCopy = await desktop.locator('[data-viz-render-copy]').boundingBox();
    assert.ok(loadingCopy && loadingCopy.y + loadingCopy.height <= 900, 'desktop loading message stays in the first screen');
    await desktop.close();

    const result = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await result.goto(`${server.origin}/see-it-in-my-space?product=${OTHER}&mockResult=1`, { waitUntil: 'load' });
    await result.locator('[data-viz-preview]').waitFor({ state: 'visible' });
    await result.locator('[data-step="generate"] h2').evaluate((el) => el.scrollIntoView({ block: 'start' }));
    const slider = await result.locator('[data-viz-slider]').boundingBox();
    assert.ok(slider && slider.y + Math.min(slider.height, 48) <= 900, 'desktop result keeps the compare control on the first screen');
    await result.close();

    const lead = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await lead.goto(`${server.origin}/see-it-in-my-space?product=${OTHER}&mockResult=1`, { waitUntil: 'load' });
    await lead.locator('[data-viz-lead]').waitFor({ state: 'visible' });
    const resultAction = await lead.locator('.actionbar').evaluate((el) => getComputedStyle(el).display !== 'none');
    assert.equal(resultAction, true, 'result step brings the site action bar back');
    const nameField = await lead.locator('#viz-name').boundingBox();
    assert.ok(nameField && nameField.height > 20, 'lead name field stays visible on the result step');
    await lead.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const submit = await lead.getByRole('button', { name: 'Send my photo and quote' }).boundingBox();
    const dockHidden = await lead.locator('[data-viz-dock]').isHidden();
    const dock = await lead.locator('[data-viz-dock]').boundingBox();
    const actionBar = await lead.locator('.actionbar').boundingBox();
    assert.ok(submit && submit.height > 20, 'lead submit stays visible');
    assert.ok(dockHidden || (dock && submit.y + submit.height <= dock.y + 1), 'lead submit stays above the mobile dock');
    assert.ok(!actionBar || submit.y + submit.height <= actionBar.y + 1, 'lead submit stays above the mobile action bar');
    await lead.close();
  } finally {
    await browser.close();
    server.close();
  }
});

test('result re-render keeps one smooth scroll, hides compare controls, and shows the wait hint', {
  skip: !distFile('see-it-in-my-space.html') && 'run npm run build first',
}, async () => {
  const { chromium } = await import('playwright-core');
  const server = await startStatic();
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const jpeg = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'base64');
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.route('**/api/visualize', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 8000));
      await route.fulfill({ status: 502, contentType: 'application/json', body: JSON.stringify({ ok: false, error: 'hold' }) });
    });
    await page.goto(`${server.origin}/see-it-in-my-space?product=${OTHER}&mockResult=1`, { waitUntil: 'load' });
    await page.locator('[data-viz-preview]').waitFor({ state: 'visible' });

    const chipClear = await page.evaluate(() => {
      const chip = document.querySelector('[data-retry-finish][aria-pressed="true"]');
      const label = chip.querySelector('span');
      const dock = document.querySelector('[data-viz-dock]');
      const action = document.querySelector('.actionbar');
      const dockBox = dock.getBoundingClientRect();
      const actionBox = action.getBoundingClientRect();
      const barHeight = Math.ceil(dockBox.height + actionBox.height);
      const margin = parseFloat(getComputedStyle(chip).scrollMarginBottom) || 0;
      const labelBox = label.getBoundingClientRect();
      window.scrollBy(0, labelBox.bottom - dockBox.top + 28);
      chip.focus();
      const focusedLabel = label.getBoundingClientRect();
      const focusedDock = dock.getBoundingClientRect();
      return {
        margin,
        barHeight,
        labelBottom: focusedLabel.bottom,
        dockTop: focusedDock.top,
        clear: focusedLabel.bottom <= focusedDock.top + 1,
      };
    });
    assert.ok(chipClear.margin + 1 >= chipClear.barHeight, `selected wood chip scroll-margin-bottom ${chipClear.margin} clears bar height ${chipClear.barHeight}`);
    assert.equal(chipClear.clear, true, `selected wood chip label stays above the bottom bar, label=${chipClear.labelBottom} dock=${chipClear.dockTop}`);

    await page.evaluate(() => {
      document.querySelector('[data-viz-retry-woods]').scrollIntoView({ block: 'start' });
      window.__vizScrollIntoView = [];
      const orig = Element.prototype.scrollIntoView;
      Element.prototype.scrollIntoView = function (opts) {
        window.__vizScrollIntoView.push({
          preview: this.hasAttribute('data-viz-preview') || this.hasAttribute('data-viz-slider') || (this.matches('[data-step="generate"] h2')),
          behavior: opts && opts.behavior,
        });
        return orig.call(this, opts);
      };
      window.__vizScrollSamples = [];
      const sample = () => {
        window.__vizScrollSamples.push(Math.round(window.scrollY));
        if (window.__vizScrollSamples.length < 70) requestAnimationFrame(sample);
      };
      requestAnimationFrame(sample);
    });
    await page.locator('[data-retry-finish="natural-walnut"]').click({ force: true });
    await page.locator('.viz.is-rerendering').waitFor({ timeout: 4000 });
    await page.waitForTimeout(900);

    const rerender = await page.evaluate(() => {
      const hint = document.querySelector('[data-step="generate"] > .muted');
      const hintStyle = hint ? getComputedStyle(hint) : null;
      const bar = document.querySelector('.viz-compare__bar');
      const barStyle = bar ? getComputedStyle(bar) : null;
      const toggle = document.querySelector('[data-viz-toggle]');
      const toggleBox = toggle ? toggle.getBoundingClientRect() : null;
      const samples = window.__vizScrollSamples || [];
      let reversals = 0;
      let dir = 0;
      for (let i = 1; i < samples.length; i++) {
        const delta = samples[i] - samples[i - 1];
        if (Math.abs(delta) < 2) continue;
        const nextDir = delta > 0 ? 1 : -1;
        if (dir && nextDir !== dir) reversals += 1;
        dir = nextDir;
      }
      const previewCalls = (window.__vizScrollIntoView || []).filter((row) => row.preview);
      return {
        hintVisible: !!(hint && hintStyle.display !== 'none' && hintStyle.visibility !== 'hidden' && /35 to 40 seconds/.test(hint.textContent || '')),
        compareHidden: !barStyle || barStyle.display === 'none' || barStyle.visibility === 'hidden' || !(toggleBox && toggleBox.height > 0),
        previewCalls,
        reversals,
        samples,
      };
    });
    assert.equal(rerender.hintVisible, true, 're-render shows the 35 to 40 seconds hint');
    const hintBox = await page.locator('[data-step="generate"] > .muted').boundingBox();
    const view = page.viewportSize();
    assert.ok(hintBox && view && hintBox.y >= 0 && hintBox.y + hintBox.height <= view.height, 're-render keeps the 35 to 40 seconds hint on screen');
    assert.equal(rerender.compareHidden, true, 're-render hides the previous compare slider controls');
    assert.equal(rerender.previewCalls.length, 1, `result frame scrollIntoView runs once, got ${rerender.previewCalls.length}`);
    assert.equal(rerender.previewCalls[0] && rerender.previewCalls[0].behavior, 'smooth', 'result frame scroll is smooth');
    assert.equal(rerender.reversals, 0, `result scroll does not jump back, samples=${rerender.samples.join(',')}`);
    const selectedAfterScroll = await page.evaluate(() => {
      const label = document.querySelector('[data-retry-finish][aria-pressed="true"] span');
      const dock = document.querySelector('[data-viz-dock]');
      return {
        labelBottom: label.getBoundingClientRect().bottom,
        dockTop: dock.getBoundingClientRect().top,
      };
    });
    assert.ok(selectedAfterScroll.labelBottom <= selectedAfterScroll.dockTop + 1, `selected wood chip label stays above the bottom bar after the result scroll, label=${selectedAfterScroll.labelBottom} dock=${selectedAfterScroll.dockTop}`);
    await page.close();

    const reduced = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await reduced.emulateMedia({ reducedMotion: 'reduce' });
    await reduced.route('**/api/visualize', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 4000));
      await route.fulfill({ status: 502, contentType: 'application/json', body: JSON.stringify({ ok: false, error: 'hold' }) });
    });
    await reduced.goto(`${server.origin}/see-it-in-my-space?product=${OTHER}&mockResult=1`, { waitUntil: 'load' });
    await reduced.locator('[data-viz-preview]').waitFor({ state: 'visible' });
    await reduced.evaluate(() => {
      window.__vizScrollIntoView = [];
      const orig = Element.prototype.scrollIntoView;
      Element.prototype.scrollIntoView = function (opts) {
        window.__vizScrollIntoView.push({
          preview: this.hasAttribute('data-viz-preview') || this.hasAttribute('data-viz-slider') || (this.matches('[data-step="generate"] h2')),
          behavior: opts && opts.behavior,
        });
        return orig.call(this, opts);
      };
    });
    await reduced.locator('[data-retry-finish="natural-walnut"]').click({ force: true });
    await reduced.locator('.viz.is-rerendering').waitFor({ timeout: 4000 });
    const reducedCalls = await reduced.evaluate(() => (window.__vizScrollIntoView || []).filter((row) => row.preview));
    assert.equal(reducedCalls.length, 1, 'reduced motion still scrolls the result frame once');
    assert.equal(reducedCalls[0] && reducedCalls[0].behavior, 'auto', 'reduced motion uses an instant result scroll');
    await reduced.close();

    const timers = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await timers.route('**/api/visualize', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 8000));
      await route.fulfill({ status: 502, contentType: 'application/json', body: JSON.stringify({ ok: false, error: 'hold' }) });
    });
    await timers.goto(`${server.origin}/see-it-in-my-space?product=${OTHER}`, { waitUntil: 'load' });
    await timers.setInputFiles('#viz-photo', { name: 'room.jpg', mimeType: 'image/jpeg', buffer: jpeg });
    await timers.locator('[data-viz-thumb]').waitFor({ state: 'visible' });
    await timers.getByRole('button', { name: 'Continue to table' }).click();
    await timers.getByRole('button', { name: 'Continue to wood' }).click();
    await timers.getByRole('button', { name: 'Continue to preview' }).click();
    await timers.locator('[data-viz-dock-primary]').click();
    await timers.locator('[data-viz-render]').waitFor({ state: 'visible' });
    await timers.waitForTimeout(3200);
    const clocks = await timers.evaluate(() => {
      const visible = document.querySelector('[data-viz-elapsed]')?.textContent || '';
      const status = document.querySelector('[data-viz-status]')?.textContent || '';
      const visSec = Number((visible.match(/(\d+) seconds? elapsed/) || [])[1]);
      const liveSec = Number((status.match(/(\d+) seconds? elapsed/) || [])[1]);
      return { visible, status, visSec, liveSec };
    });
    assert.equal(Number.isFinite(clocks.visSec), true, `visible timer is present: ${clocks.visible}`);
    assert.equal(clocks.liveSec, clocks.visSec, `live region timer matches the visible timer, live=${clocks.status} visible=${clocks.visible}`);
    await timers.close();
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
