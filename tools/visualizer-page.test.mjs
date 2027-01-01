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
  assert.equal(page.includes('Generate room preview'), false);
  assert.equal(page.includes('Continue to preview'), false);
  assert.match(page, /Change wood/);
  assert.match(page, /Preparing your preview/);
  assert.match(page, /data-viz-render-turnstile/);
  assert.match(page, /appearance="interaction-only"/);
  assert.equal(page.includes('viz-step__kicker'), false);
  assert.match(page, /35 to 40 seconds/);
  assert.match(page, /viz-progress-nav__bar/);
  assert.match(page, /id="viz-camera-capture"[^>]*accept="image\/jpeg,image\/png,image\/webp"/);
  assert.match(page, /viz-pick__check/);
  assert.match(page, /data-viz-card-continue/);
  assert.match(page, /data-viz-table-continue/);
  assert.match(page, /Continue to wood/);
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
  assert.match(finishes, /Rustic Walnut/);
  assert.match(finishes, /Hickory/);
  assert.match(finishes, /pale cream to light honey/);
  assert.match(finishes, /OCS-100 Natural Hickory chip/);
  assert.match(finishes, /not a dark brown stain/);
  assert.match(read('src/styles/demo.css'), /\.viz:has\(\[data-viz-preview\]:not\(\[hidden\]\)\) \.viz-generate \{\s*grid-template-columns: minmax\(0, 1\.35fr\) minmax\(16rem, 22rem\);/);
  assert.match(finishes, /Rustic \/ Reclaimed/);
  assert.match(page, /data-finish-ids|finishesForTable|offeredFinishIds/);
  assert.match(page, /Choose wood & stain/);
  assert.match(page, /Keep the finish shown, or pick a wood species and then a stain\./);
  assert.match(page, /data-viz-stain/);
  assert.match(read('src/data/table-stains.mjs'), /Black \(paint\)/);
  assert.equal(page.includes('No chip'), false);
  assert.match(page, /data-viz-stain-chip/);
  assert.match(read('src/data/table-stains.mjs'), /stains\/antique-mahogany\.webp/);
  assert.match(read('src/data/table-stains.mjs'), /stains\/weatherwood\.webp/);
  assert.match(read('docs/stain-reference.md'), /Antique Mahogany/);
  assert.match(read('docs/stain-reference.md'), /Weatherwood/);
  assert.match(read('docs/stain-reference.md'), /Approximate: yes/);
  assert.match(read('docs/stain-reference.html'), /Approximate/);
  assert.match(read('docs/stain-reference.md'), /Chip: stains\/antique-mahogany\.webp/);
  assert.match(read('docs/stain-reference.md'), /Chip: stains\/weatherwood\.webp/);
  assert.equal(read('docs/stain-reference.md').includes('Chip: none'), false);
  assert.match(read('docs/stain-reference.html'), /Owner sheet/);
  assert.equal(existsSync(join(root, 'docs/stain-reference.png')), true);
  assert.equal(DASH.test(read('docs/stain-reference.md') + read('docs/stain-reference.html')), false);
  const headers = read('public/_headers');
  assert.match(headers, /camera=\(self\)/);
  assert.equal(headers.includes('interest-cohort'), false);
  assert.equal(headers.includes('camera=()'), false);
  const client = read('src/scripts/visualizer-client.js');
  assert.match(client, /stain: currentStain\(\)/);
  assert.match(client, /scheduleChoiceRender/);
  assert.match(client, /setCameraNote\(''\)/);
  assert.match(client, /PREPARING_COPY/);
  assert.match(read('src/data/visualizer-render.mjs'), /Preparing your preview/);
  assert.match(client, /AbortController/);
  assert.match(client, /WOOD_PICK_DEBOUNCE_MS|noteWoodPick/);
  assert.match(client, /tokenIsFresh|TURNSTILE_TOKEN_TTL_MS/);
  assert.match(page, /visualizerDisplayName|Arts and Crafts/);
  assert.match(client, /35 to 40 seconds|progressCopy/);
  assert.equal(/15 to 20/.test(client), false);
  assert.match(finishes, /Quarter-Sawn White Oak/);
  assert.match(finishes, /Painted \/ Two-Tone/);
  assert.equal(DASH.test(page + home + pdp + finishes + client + read('src/data/table-stains.mjs')), false);
});

test('built visualizer and dining table pages keep the entry points, with no dash or alt issues', {
  skip: !distFile('see-it-in-my-space.html') && 'run npm run build first',
}, () => {
  const viz = readFileSync(distFile('see-it-in-my-space.html'), 'utf8');
  const pdp = readFileSync(distFile(`products/${TABLE}.html`), 'utf8');
  const bench = distFile('products/west-lake-mission-amish-bench-with-back.html');
  const home = readFileSync(distFile('index.html'), 'utf8');
  assert.match(viz, /See it in my space/i);
  assert.equal(viz.includes('Generate room preview'), false);
  assert.equal(viz.includes('Continue to preview'), false);
  assert.match(viz, /Change wood/);
  assert.match(viz, /Preparing your preview/);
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
  assert.equal(viz.includes('No chip'), false);
  assert.match(viz, /stains\/antique-mahogany\.webp/);
  assert.match(viz, /stains\/weatherwood\.webp/);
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
      await clickContinueToWood(page);
      assert.deepEqual(await visibleFinishes(), ['as-shown', 'rustic-walnut', 'cherry']);
      await page.getByRole('button', { name: 'Back to table' }).click();
      await page.locator('.viz-pick[data-handle="westin-pedestal-table"]').click();
      await clickContinueToWood(page);
      assert.deepEqual(await visibleFinishes(), ['as-shown', 'rustic-walnut', 'quarter-sawn-white-oak', 'brown-maple', 'cherry', 'oak']);
      await page.getByRole('button', { name: 'Back to table' }).click();
      await page.locator('.viz-pick[data-handle="arts-crafts-pub-table"]').click();
      await clickContinueToWood(page);
      assert.deepEqual(await visibleFinishes(), ['as-shown', 'natural-walnut', 'rustic-walnut', 'quarter-sawn-white-oak', 'brown-maple', 'cherry', 'hickory', 'oak']);
      await page.getByRole('button', { name: 'Back to table' }).click();
      await page.locator('.viz-pick[data-handle="baytown-double-pedestal-dining-table"]').click();
      await clickContinueToWood(page);
      assert.deepEqual(await visibleFinishes(), ['as-shown', 'natural-walnut', 'rustic-walnut', 'quarter-sawn-white-oak', 'brown-maple', 'cherry', 'hickory', 'oak']);
      await page.getByRole('button', { name: 'Back to table' }).click();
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
        const stickyContinue = page.locator('[data-viz-table-continue]');
        const stickyBox = await stickyContinue.boundingBox();
        const firstCard = await page.locator('.viz-pick').first().boundingBox();
        const view390 = page.viewportSize();
        assert.ok(stickyBox && view390 && stickyBox.y >= 0 && stickyBox.y + stickyBox.height <= view390.height + 1, `390px sticky Continue stays on screen, y=${stickyBox && stickyBox.y}`);
        assert.ok(firstCard && stickyBox && firstCard.y >= stickyBox.y + stickyBox.height - 1, `390px first table card row sits below the sticky Continue, card=${firstCard && firstCard.y} sticky=${stickyBox && stickyBox.y}+${stickyBox && stickyBox.height}`);
        await page.locator('.viz-pick[data-handle="arts-crafts-pub-table"]').click();
        await clickContinueToWood(page);
        await page.evaluate(() => window.scrollTo(0, 0));
        assert.equal(await page.locator('[data-viz-dock]').isHidden(), true, 'wood step has no Continue dock because picking a chip starts the preview');
        const firstSwatches = await page.locator('[data-finish-id]:not([hidden])').evaluateAll((els) => els.slice(0, 3).map((el) => {
          const box = el.getBoundingClientRect();
          const label = el.querySelector('span');
          const labelBox = label.getBoundingClientRect();
          return { bottom: box.bottom, labelBottom: labelBox.bottom, labelHeight: labelBox.height, text: label.textContent };
        }));
        assert.equal(firstSwatches.length, 3, 'wood step shows a first row of three swatches');
        const viewWood = page.viewportSize();
        assert.ok(viewWood && firstSwatches.every((row) => row.labelBottom <= viewWood.height + 1), `390px first wood swatch row stays on screen: ${JSON.stringify(firstSwatches)}`);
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
    assert.equal(await blank.locator('[data-viz-table-continue]').isDisabled(), true);
    await blank.close();

    const desktop = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await desktop.goto(`${server.origin}/see-it-in-my-space?product=${OTHER}&mockLoading=1`, { waitUntil: 'load' });
    await desktop.locator('[data-viz-render]').waitFor({ state: 'visible' });
    await desktop.locator('[data-step="generate"] h2').evaluate((el) => el.scrollIntoView({ block: 'start' }));
    const loadingCopy = await desktop.locator('[data-viz-render-copy]').boundingBox();
    assert.ok(loadingCopy && loadingCopy.y + loadingCopy.height <= 900, 'desktop loading message stays in the first screen');
    await assertSummaryBesidePreview(desktop, '.viz-render__frame', 'loading');
    await desktop.close();

    const result = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await result.goto(`${server.origin}/see-it-in-my-space?product=${OTHER}&mockResult=1`, { waitUntil: 'load' });
    await result.locator('[data-viz-preview]').waitFor({ state: 'visible' });
    await result.locator('[data-step="generate"] h2').evaluate((el) => el.scrollIntoView({ block: 'start' }));
    const slider = await result.locator('[data-viz-slider]').boundingBox();
    assert.ok(slider && slider.y + Math.min(slider.height, 48) <= 900, 'desktop result keeps the compare control on the first screen');
    await assertSummaryBesidePreview(result, '[data-viz-slider]', 'result');
    const resultPreview = await result.locator('[data-viz-slider]').boundingBox();
    await result.evaluate(() => {
      window.fetch = () => new Promise(() => {});
    });
    await result.locator('[data-retry-finish="cherry"]').click();
    await result.locator('.viz.is-rerendering').waitFor({ state: 'attached' });
    await assertSummaryBesidePreview(result, '[data-viz-slider]', 're-render');
    const rerenderPreview = await result.locator('[data-viz-slider]').boundingBox();
    assert.ok(resultPreview && rerenderPreview, 're-render keeps the preview frame');
    assert.ok(Math.abs(resultPreview.width - rerenderPreview.width) <= 1, 're-render keeps the preview width');
    assert.ok(Math.abs(resultPreview.height - rerenderPreview.height) <= 1, 're-render keeps the preview height');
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

test('picking a wood chip starts the preview, ignores a double tap, and refreshes after render', {
  skip: !distFile('see-it-in-my-space.html') && 'run npm run build first',
}, async () => {
  const { chromium } = await import('playwright-core');
  const server = await startStatic();
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const jpeg = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'base64');
  const preview = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'base64').toString('base64');
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const posts = [];
    await page.route('**/api/visualize', async (route) => {
      posts.push(route.request().postDataJSON());
      await new Promise((resolve) => setTimeout(resolve, 700));
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, mime: 'image/jpeg', image: preview }),
      });
    });
    await page.goto(`${server.origin}/see-it-in-my-space?product=${OTHER}`, { waitUntil: 'load' });
    await page.setInputFiles('#viz-photo', { name: 'room.jpg', mimeType: 'image/jpeg', buffer: jpeg });
    await page.getByRole('button', { name: 'Continue to table' }).first().click();
    await clickContinueToWood(page);
    await page.locator('[data-step="wood"]').waitFor({ state: 'visible' });
    assert.equal(await page.getByRole('button', { name: 'Generate room preview' }).count(), 0);
    assert.equal(await page.getByRole('button', { name: 'Continue to preview' }).count(), 0);
    await page.locator('[data-finish-id="as-shown"]').evaluate((el) => {
      el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    await page.locator('[data-viz-render]').waitFor({ state: 'visible' });
    await page.locator('[data-viz-preview]').waitFor({ state: 'visible', timeout: 8000 });
    assert.equal(posts.length, 1, `double tap should send one render, got ${posts.length}`);
    assert.equal(posts[0].finish, 'as-shown');
    assert.equal(await page.getByRole('button', { name: 'Change wood' }).isVisible(), true);
    await page.getByRole('button', { name: 'Change wood' }).click();
    await page.locator('[data-step="wood"]').waitFor({ state: 'visible' });
    await page.locator('[data-finish-id="rustic-walnut"]').click();
    assert.equal(await page.locator('[data-viz-stain]').isHidden(), true, 'walnut shows no stain row');
    for (let i = 0; i < 40 && posts.length < 2; i += 1) await page.waitForTimeout(100);
    assert.equal(posts.length, 2, 'a new wood after Change wood starts one more render');
    assert.equal(posts[1].finish, 'rustic-walnut');
    assert.equal(posts[1].stain, 'natural');
    await page.locator('[data-viz-preview]').waitFor({ state: 'visible', timeout: 8000 });
    const retryIds = await page.locator('[data-retry-finish]').evaluateAll((els) => els.map((el) => el.getAttribute('data-retry-finish')));
    assert.equal(retryIds.includes('rustic-walnut'), true, 'walnut tables offer walnut in Try another wood');
    assert.equal(retryIds.includes('natural-walnut'), false, 'Xavier offers Rustic Walnut only');
    const retrySrc = await page.locator('[data-retry-finish="rustic-walnut"] img').getAttribute('src');
    assert.match(retrySrc || '', /swatches\/rustic-walnut\.webp/);
    await page.getByRole('button', { name: 'Change wood' }).click();
    await page.locator('[data-step="wood"]').waitFor({ state: 'visible' });
    await page.locator('[data-finish-id="cherry"]').click();
    await page.locator('[data-viz-stain]').waitFor({ state: 'visible' });
    assert.equal(await page.locator('[data-stain-id="natural"] input').isChecked(), true);
    assert.equal(await page.getByText('No chip').count(), 0);
    assert.match(await page.locator('[data-stain-id="antique-mahogany"] img').getAttribute('src') || '', /stains\/antique-mahogany\.webp/);
    assert.match(await page.locator('[data-stain-id="weatherwood"] img').getAttribute('src') || '', /stains\/weatherwood\.webp/);
    assert.equal(await page.locator('[data-stain-id="weatherwood"] img').evaluate((img) => img.naturalWidth > 0), true);
    await page.waitForTimeout(700);
    assert.equal(posts.length, 2, 'picking a stainable wood waits for a stain before rendering');
    await page.locator('[data-stain-id="michaels"]').click();
    for (let i = 0; i < 40 && posts.length < 3; i += 1) await page.waitForTimeout(100);
    assert.equal(posts.length, 3, `species then stain should send one render, got ${posts.length}`);
    assert.equal(posts[2].finish, 'cherry');
    assert.equal(posts[2].stain, 'michaels');
    await page.locator('[data-viz-preview]').waitFor({ state: 'visible', timeout: 8000 });
    await page.close();
  } finally {
    await browser.close();
    server.close();
  }
});

test('Try another wood offers walnut only on tables whose builder lists walnut', {
  skip: !distFile('see-it-in-my-space.html') && 'run npm run build first',
}, async () => {
  const { chromium } = await import('playwright-core');
  const server = await startStatic();
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const jpeg = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'base64');
  const preview = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'base64').toString('base64');
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.route('**/api/visualize', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, mime: 'image/jpeg', image: preview }),
      });
    });

    await page.goto(`${server.origin}/see-it-in-my-space?product=arts-crafts-pub-table`, { waitUntil: 'load' });
    await page.setInputFiles('#viz-photo', { name: 'room.jpg', mimeType: 'image/jpeg', buffer: jpeg });
    await page.getByRole('button', { name: 'Continue to table' }).first().click();
    await clickContinueToWood(page);
    await page.locator('[data-finish-id="natural-walnut"]').click();
    assert.equal(await page.locator('[data-viz-stain]').isHidden(), true, 'walnut shows no stain row');
    await page.locator('[data-viz-preview]').waitFor({ state: 'visible', timeout: 8000 });
    const walnutRetry = await page.locator('[data-retry-finish]').evaluateAll((els) => els.map((el) => el.getAttribute('data-retry-finish')));
    assert.equal(walnutRetry.includes('natural-walnut'), true);
    assert.equal(walnutRetry.includes('rustic-walnut'), true);
    assert.match(await page.locator('[data-retry-finish="natural-walnut"] img').getAttribute('src') || '', /swatches\/natural-walnut\.webp/);

    await page.goto(`${server.origin}/see-it-in-my-space?product=frontier-shaker-leg-table`, { waitUntil: 'load' });
    await page.setInputFiles('#viz-photo', { name: 'room.jpg', mimeType: 'image/jpeg', buffer: jpeg });
    await page.getByRole('button', { name: 'Continue to table' }).first().click();
    await clickContinueToWood(page);
    const frontierFinishes = await page.locator('[data-finish-id]:not([hidden])').evaluateAll((els) => els.map((el) => el.getAttribute('data-finish-id')));
    assert.equal(frontierFinishes.some((id) => /walnut/i.test(id || '')), false);
    await page.locator('[data-finish-id="as-shown"]').click();
    await page.locator('[data-viz-preview]').waitFor({ state: 'visible', timeout: 8000 });
    const frontierRetry = await page.locator('[data-retry-finish]').evaluateAll((els) => els.map((el) => el.getAttribute('data-retry-finish')));
    assert.equal(frontierRetry.some((id) => /walnut/i.test(id || '')), false, 'tables without walnut omit walnut from Try another wood');
    await page.close();
  } finally {
    await browser.close();
    server.close();
  }
});

test('Table step keeps Continue visible on the selected card and in a sticky bar', {
  skip: !distFile('see-it-in-my-space.html') && 'run npm run build first',
}, async () => {
  const { chromium } = await import('playwright-core');
  const server = await startStatic();
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const jpeg = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'base64');
  try {
    for (const width of [390, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: width < 800 ? 844 : 900 } });
      await page.goto(`${server.origin}/see-it-in-my-space`, { waitUntil: 'load' });
      await page.setInputFiles('#viz-photo', { name: 'room.jpg', mimeType: 'image/jpeg', buffer: jpeg });
      await page.getByRole('button', { name: 'Continue to table' }).first().click();
      const card = page.locator('[data-viz-card][data-handle="xavier-trestle-table"]');
      const pick = card.locator('.viz-pick');
      const before = await card.boundingBox();
      await pick.click();
      const after = await card.boundingBox();
      assert.ok(before && after && Math.abs(before.height - after.height) <= 1, `selecting a table does not shift card height at ${width}: ${before && before.height} -> ${after && after.height}`);
      const cardContinue = card.locator('[data-viz-card-continue]');
      assert.equal(await cardContinue.isVisible(), true, `selected card shows Continue to wood at ${width}`);
      assert.equal(await cardContinue.evaluate((el) => el.tagName), 'BUTTON');
      const cardContinueBox = await cardContinue.boundingBox();
      const pickBox = await pick.boundingBox();
      const imgBox = await pick.locator('img').boundingBox();
      assert.ok(cardContinueBox && cardContinueBox.height >= 44, `card Continue is at least 44px at ${width}`);
      if (width === 390) {
        assert.ok(cardContinueBox && pickBox && Math.abs(cardContinueBox.width - pickBox.width) <= 2, `card Continue is full width of the card at 390`);
      }
      assert.ok(cardContinueBox && imgBox && cardContinueBox.y + 1 >= imgBox.y && cardContinueBox.y + cardContinueBox.height <= imgBox.y + imgBox.height + 2, `card Continue overlays the image bottom at ${width}`);
      const sticky = page.locator('[data-viz-table-continue]');
      const stickyName = page.locator('[data-viz-title]');
      assert.equal(await sticky.isVisible(), true, `sticky Continue is visible at ${width}`);
      assert.match((await stickyName.textContent()) || '', /Xavier/i);
      const view = page.viewportSize();
      let stickyBox = await sticky.boundingBox();
      assert.ok(stickyBox && view && stickyBox.y >= 0 && stickyBox.y + stickyBox.height <= view.height + 1, `sticky Continue is on screen before scroll at ${width}`);
      await page.locator('.viz-picker li:not([hidden])').last().scrollIntoViewIfNeeded();
      stickyBox = await sticky.boundingBox();
      const nameBox = await stickyName.boundingBox();
      assert.ok(stickyBox && view && stickyBox.y >= 0 && stickyBox.y + stickyBox.height <= view.height + 1, `sticky Continue stays on screen after scroll at ${width}, y=${stickyBox && stickyBox.y}`);
      assert.ok(nameBox && stickyBox && Math.abs((nameBox.y + nameBox.height / 2) - (stickyBox.y + stickyBox.height / 2)) <= 28, `sticky Continue sits next to the selected table name at ${width}`);
      if (width === 390) {
        assert.equal(await page.locator('[data-viz-dock]').isHidden(), true, 'table step uses one sticky Continue, not the bottom dock');
      }
      await pick.click({ position: { x: 16, y: 16 } });
      await page.locator('[data-step="wood"]').waitFor({ state: 'visible' });
      assert.equal(await page.locator('[data-step="wood"]').isVisible(), true, `tapping the selected card again opens Wood at ${width}`);
      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
});

async function assertSummaryBesidePreview(page, previewSelector, state) {
  const preview = await page.locator(previewSelector).first().boundingBox();
  const summary = await page.locator('[data-viz-summary]').boundingBox();
  assert.ok(preview && summary, `${state} shows the preview and the table summary`);
  assert.ok(summary.x >= preview.x + preview.width - 2, `${state} keeps the summary in the right column beside the preview`);
  assert.ok(summary.y < preview.y + preview.height, `${state} keeps the summary beside the preview, not below it`);
}

async function clickContinueToWood(page) {
  const candidates = [
    page.locator('[data-viz-card-continue]:visible'),
    page.locator('[data-viz-table-continue]:visible'),
    page.locator('[data-viz-next="wood"]:visible'),
    page.locator('[data-viz-dock-primary]:visible'),
  ];
  for (const locator of candidates) {
    if (await locator.count()) {
      await locator.first().click();
      return;
    }
  }
  throw new Error('no visible Continue to wood control');
}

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
