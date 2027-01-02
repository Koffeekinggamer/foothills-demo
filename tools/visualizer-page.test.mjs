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
  assert.match(page, /Use a well-lit photo with the floor visible/);
  assert.match(page, /data-viz-photo-reject/);
  assert.match(page, /role="alert"/);
  assert.match(page, /Please upload a photo of the room where the table will go, with the floor visible/);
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
  assert.match(page, /data-viz-photo-turnstile/);
  assert.match(page, /room_visualizer_photo/);
  assert.match(page, /appearance="interaction-only"/);
  assert.match(page, /Tap to confirm you're human and your preview will start/);
  assert.ok(page.indexOf('viz-progress-nav') < page.indexOf('data-viz-render-turnstile'), 'Turnstile mount sits after the step indicator');
  assert.ok(page.indexOf('data-step="generate"') < page.indexOf('data-viz-render-turnstile'), 'Turnstile mount sits in the preview step');
  assert.ok(page.indexOf('data-viz-render-copy') < page.indexOf('data-viz-render-turnstile'), 'Turnstile mount sits under Preparing your preview');
  assert.match(page, /Fill out the information below to receive your hi-res image and 5 more previews/);
  assert.match(page, /data-viz-remaining/);
  assert.equal(page.includes('This preview includes a Foothills watermark'), false);
  assert.equal(page.includes('viz-watermark-note'), false);
  assert.equal(read('src/styles/demo.css').includes('viz-watermark-note'), false);
  assert.ok(page.indexOf('viz-progress-nav') < page.indexOf('data-viz-gate'), 'gate message sits under the stepper');
  assert.ok(page.indexOf('data-viz-gate') < page.indexOf('data-viz-lead'), 'lead form sits with the gate message under the stepper');
  assert.match(read('src/scripts/visualizer-client.js'), /No previews left today/);
  assert.match(page, /data-viz-limit/);
  assert.equal(page.includes('viz-step__kicker'), false);
  assert.match(page, /35 to 40 seconds/);
  assert.match(page, /viz-progress-nav__bar/);
  assert.match(page, /id="viz-camera-capture"[^>]*accept="image\/jpeg,image\/png,image\/webp,image\/heic,image\/heif"/);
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
  assert.match(client, /previewUi\.leadGate/);
  assert.match(client, /Unlock 5 more previews/);
  assert.match(client, /Unlock my previews/);
  assert.match(client, /unlockGateActive/);
  assert.match(client, /leadFormSubstantiallyInView/);
  assert.match(read('src/styles/demo.css'), /safe-area-inset-bottom/);
  assert.match(client, /Get the full resolution photo/);
  assert.match(client, /Send my photo and quote/);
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
  assert.match(viz, /accept="image\/jpeg,image\/png,image\/webp,image\/heic,image\/heif"/);
  assert.match(viz, /id="viz-camera-capture"[^>]*accept="image\/jpeg,image\/png,image\/webp,image\/heic,image\/heif"/);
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

test('a rejected photo disables Table, Wood, and Preview until a new photo is accepted', {
  skip: !distFile('see-it-in-my-space.html') && 'run npm run build first',
}, async () => {
  const { chromium } = await import('playwright-core');
  const server = await startStatic();
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const jpeg = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'base64');
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.route('**/api/visualize-photo', async (route) => {
      await route.fulfill({
        status: 400,
        contentType: 'application/json',
        body: JSON.stringify({ ok: false, error: "Please upload a photo of the room where the table will go, with the floor visible. Photos of people can't be used." }),
      });
    });
    await page.goto(`${server.origin}/see-it-in-my-space`, { waitUntil: 'load' });
    await page.setInputFiles('#viz-photo', { name: 'face.jpg', mimeType: 'image/jpeg', buffer: jpeg });
    await page.locator('[data-viz-photo-reject]').waitFor({ state: 'visible', timeout: 10000 });
    for (const step of ['table', 'wood', 'generate']) {
      const btn = page.locator(`[data-viz-goto="${step}"]`);
      assert.equal(await btn.getAttribute('aria-disabled'), 'true', `${step} is aria-disabled after reject`);
      assert.equal(await btn.isDisabled(), true, `${step} is not clickable after reject`);
    }
    await page.locator('[data-viz-goto="table"]').click({ force: true });
    assert.equal(await page.locator('[data-step="photo"]').isVisible(), true);

    let releaseCheck;
    const held = new Promise((resolve) => { releaseCheck = resolve; });
    await page.unroute('**/api/visualize-photo');
    await page.route('**/api/visualize-photo', async (route) => {
      await held;
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, token: 'ok', hash: 'abc' }) });
    });
    await page.locator('[data-viz-change]').click();
    await page.setInputFiles('#viz-photo', { name: 'room.jpg', mimeType: 'image/jpeg', buffer: jpeg });
    await page.locator('[data-viz-thumb]').waitFor({ state: 'visible', timeout: 10000 });
    for (const step of ['table', 'wood', 'generate']) {
      const btn = page.locator(`[data-viz-goto="${step}"]`);
      assert.equal(await btn.getAttribute('aria-disabled'), 'true', `${step} stays locked until the new photo is accepted`);
      assert.equal(await btn.isDisabled(), true, `${step} stays unclickable until the new photo is accepted`);
    }
    releaseCheck();
    await page.waitForFunction(() => {
      const steps = ['table', 'wood', 'generate'];
      return steps.every((step) => {
        const btn = document.querySelector(`[data-viz-goto="${step}"]`);
        return btn && btn.getAttribute('aria-disabled') !== 'true';
      });
    });
    assert.equal(await page.getByRole('button', { name: 'Continue to table' }).first().isDisabled(), false);
    await page.close();
  } finally {
    await browser.close();
    server.close();
  }
});

test('a 429 restores the last rendered wood, and unlock shows the previews left', {
  skip: !distFile('see-it-in-my-space.html') && 'run npm run build first',
}, async () => {
  const { chromium } = await import('playwright-core');
  const server = await startStatic();
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const jpeg = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'base64');
  const preview = jpeg.toString('base64');
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    let renders = 0;
    await page.route('**/api/visualize-photo', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, token: 'ok', hash: 'abc' }) });
    });
    await page.route('**/api/visualize', async (route) => {
      renders += 1;
      if (renders === 1) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ok: true, mime: 'image/jpeg', image: preview, remaining: 0, needsLead: true }),
        });
        return;
      }
      if (renders === 2) {
        await route.fulfill({
          status: 429,
          contentType: 'application/json',
          body: JSON.stringify({ ok: false, needsLead: true, error: 'Fill out the information below to receive your hi-res image and 5 more previews.' }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, mime: 'image/jpeg', image: preview, remaining: 3, needsLead: false }),
      });
    });
    await page.route('**/api/visualize-lead', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, remaining: 4, needsLead: false, emailSkipped: true }),
      });
    });
    await page.goto(`${server.origin}/see-it-in-my-space?product=${OTHER}`, { waitUntil: 'load' });
    await page.setInputFiles('#viz-photo', { name: 'room.jpg', mimeType: 'image/jpeg', buffer: jpeg });
    await page.getByRole('button', { name: 'Continue to table' }).first().click();
    await clickContinueToWood(page);
    await page.locator('[data-finish-id="rustic-walnut"]').click();
    await page.locator('[data-viz-preview]').waitFor({ state: 'visible', timeout: 8000 });
    await page.locator('[data-retry-finish="cherry"]').click();
    await page.waitForTimeout(800);
    assert.equal(await page.locator('input[name="finish"]:checked').getAttribute('value'), 'rustic-walnut');
    assert.equal(await page.locator('[data-retry-finish="rustic-walnut"]').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('[data-retry-finish="cherry"]').getAttribute('aria-pressed'), 'false');

    await page.locator('#viz-name').fill('Pat');
    await page.locator('#viz-email').fill('pat@example.com');
    await page.locator('#visualize-lead button[type="submit"]').click();
    await page.waitForFunction(() => {
      const wood = document.querySelector('input[name="finish"]:checked');
      return wood && wood.value === 'cherry';
    });
    await page.locator('[data-viz-preview]').waitFor({ state: 'visible', timeout: 8000 });
    const remaining = page.locator('[data-viz-remaining]');
    await remaining.waitFor({ state: 'visible', timeout: 5000 });
    assert.equal((await remaining.textContent() || '').trim(), '3 previews left');
    assert.equal(await page.locator('body').innerText().then((text) => text.includes('This preview includes a Foothills watermark')), false);
    const remainingBox = await remaining.boundingBox();
    const actionsBox = await page.locator('.viz-next-actions').boundingBox();
    assert.ok(remainingBox && actionsBox && Math.abs(remainingBox.y - actionsBox.y) < 120, 'previews left sits near the result actions');
    await page.close();
  } finally {
    await browser.close();
    server.close();
  }
});

test('render 1 keeps hi-res copy, a 429 needs_lead switches to unlock copy on every step, and unlock restores hi-res copy', {
  skip: !distFile('see-it-in-my-space.html') && 'run npm run build first',
}, async () => {
  const { chromium } = await import('playwright-core');
  const server = await startStatic();
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const jpeg = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'base64');
  const preview = jpeg.toString('base64');
  const gate = 'Fill out the information below to receive your hi-res image and 5 more previews.';
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    let renders = 0;
    await page.route('**/api/visualize-photo', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, token: 'ok', hash: 'abc' }) });
    });
    await page.route('**/api/visualize', async (route) => {
      renders += 1;
      if (renders === 1) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ok: true, mime: 'image/jpeg', image: preview, remaining: 0, needsLead: true }),
        });
        return;
      }
      if (renders === 2) {
        await route.fulfill({
          status: 429,
          contentType: 'application/json',
          body: JSON.stringify({ ok: false, needsLead: true, error: gate }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, mime: 'image/jpeg', image: preview, remaining: 0, needsLead: true }),
      });
    });
    await page.route('**/api/visualize-lead', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, remaining: 5, needsLead: false, emailSkipped: true }),
      });
    });
    await page.goto(`${server.origin}/see-it-in-my-space?product=${OTHER}`, { waitUntil: 'load' });
    await page.setInputFiles('#viz-photo', { name: 'room.jpg', mimeType: 'image/jpeg', buffer: jpeg });
    await page.getByRole('button', { name: 'Continue to table' }).first().click();
    await clickContinueToWood(page);
    await page.locator('[data-finish-id="rustic-walnut"]').click();
    await page.locator('[data-viz-preview]').waitFor({ state: 'visible', timeout: 8000 });
    await page.locator('[data-viz-lead]').waitFor({ state: 'visible', timeout: 8000 });
    assert.equal((await page.locator('[data-viz-lead-title]').textContent() || '').trim(), 'Get the full resolution photo');
    assert.equal((await page.locator('[data-viz-lead-copy]').textContent() || '').trim(), gate);
    assert.equal((await page.locator('[data-viz-lead-submit]').textContent() || '').trim(), 'Send my photo and quote');
    assert.equal(await page.locator('[data-viz-remaining]').isHidden(), true);

    await page.locator('[data-retry-finish="cherry"]').click();
    await page.waitForFunction(() => {
      const title = document.querySelector('[data-viz-lead-title]');
      return title && (title.textContent || '').trim() === 'Unlock 5 more previews';
    }, null, { timeout: 8000 });
    assert.equal(await page.locator('[data-viz-lead]').isVisible(), true);
    assert.equal((await page.locator('[data-viz-lead-copy]').textContent() || '').trim(), gate);
    assert.equal((await page.locator('[data-viz-lead-submit]').textContent() || '').trim(), 'Unlock my previews');
    assert.equal(await page.locator('body').innerText().then((text) => text.split(gate).length - 1), 1);

    for (const step of ['photo', 'table', 'wood', 'generate']) {
      await page.locator(`[data-viz-goto="${step}"]`).click();
      assert.equal(await page.locator('[data-viz-lead]').isVisible(), true, `${step} keeps the lead form visible`);
      assert.equal((await page.locator('[data-viz-lead-title]').textContent() || '').trim(), 'Unlock 5 more previews', `${step} uses the unlock title`);
      assert.equal((await page.locator('[data-viz-lead-copy]').textContent() || '').trim(), gate, `${step} keeps the gate subcopy`);
      assert.equal((await page.locator('[data-viz-lead-submit]').textContent() || '').trim(), 'Unlock my previews', `${step} uses the unlock button`);
    }

    await page.locator('#viz-name').fill('Pat');
    await page.locator('#viz-email').fill('pat@example.com');
    await page.locator('#visualize-lead button[type="submit"]').click();
    for (let i = 0; i < 80 && renders < 3; i += 1) await page.waitForTimeout(100);
    await page.locator('[data-viz-preview]').waitFor({ state: 'visible', timeout: 8000 });
    if (await page.locator('[data-viz-lead]').isHidden()) {
      await page.locator('[data-retry-finish="rustic-walnut"]').click();
    }
    await page.locator('[data-viz-lead]').waitFor({ state: 'visible', timeout: 8000 });
    await page.waitForFunction(() => {
      const title = document.querySelector('[data-viz-lead-title]');
      return title && (title.textContent || '').trim() === 'Get the full resolution photo';
    }, null, { timeout: 8000 });
    assert.equal((await page.locator('[data-viz-lead-copy]').textContent() || '').trim(), gate);
    assert.equal((await page.locator('[data-viz-lead-submit]').textContent() || '').trim(), 'Send my photo and quote');
    await page.close();
  } finally {
    await browser.close();
    server.close();
  }
});

test('a returning visitor can unlock without a render and the gate copy stays put', {
  skip: !distFile('see-it-in-my-space.html') && 'run npm run build first',
}, async () => {
  const { chromium } = await import('playwright-core');
  const server = await startStatic();
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const jpeg = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'base64');
  const preview = jpeg.toString('base64');
  const gate = 'Fill out the information below to receive your hi-res image and 5 more previews.';
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    let renders = 0;
    let leadBody = null;
    await page.route('**/api/visualize-photo', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, token: 'ok', hash: 'abc' }) });
    });
    await page.route('**/api/visualize', async (route) => {
      renders += 1;
      if (renders === 1) {
        await route.fulfill({
          status: 429,
          contentType: 'application/json',
          body: JSON.stringify({ ok: false, needsLead: true, error: gate }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, mime: 'image/jpeg', image: preview, remaining: 4, needsLead: false }),
      });
    });
    await page.route('**/api/visualize-lead', async (route) => {
      leadBody = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, remaining: 5, needsLead: false, emailSkipped: true }),
      });
    });
    await page.goto(`${server.origin}/see-it-in-my-space?product=${OTHER}`, { waitUntil: 'load' });
    await page.setInputFiles('#viz-photo', { name: 'room.jpg', mimeType: 'image/jpeg', buffer: jpeg });
    await page.getByRole('button', { name: 'Continue to table' }).first().click();
    await clickContinueToWood(page);
    await page.locator('[data-finish-id="rustic-walnut"]').click();
    await page.locator('[data-viz-lead]').waitFor({ state: 'visible', timeout: 8000 });
    assert.equal(await page.locator('[data-viz-generate-hint]').isVisible(), false);
    assert.equal((await page.locator('[data-viz-lead-title]').textContent() || '').trim(), 'Unlock 5 more previews');
    assert.equal((await page.locator('[data-viz-lead-copy]').textContent() || '').trim(), gate);
    assert.equal(await page.locator('body').innerText().then((text) => text.split(gate).length - 1), 1);
    assert.equal((await page.locator('[data-viz-lead-submit]').textContent() || '').trim(), 'Unlock my previews');
    assert.equal(await page.locator('[data-viz-retry]').isVisible(), true);

    await page.locator('[data-viz-goto="wood"]').click();
    await page.locator('[data-viz-goto="generate"]').click();
    assert.equal(await page.locator('[data-viz-generate-hint]').isVisible(), false);
    assert.equal((await page.locator('[data-viz-lead-copy]').textContent() || '').trim(), gate);
    assert.equal(await page.locator('body').innerText().then((text) => text.split(gate).length - 1), 1);
    assert.equal(await page.locator('[data-viz-retry]').isVisible(), true);
    assert.equal(await page.locator('[data-viz-lead]').isVisible(), true);

    await page.locator('#viz-name').fill('Pat');
    await page.locator('#viz-email').fill('pat@example.com');
    await page.locator('#visualize-lead button[type="submit"]').click();
    await page.locator('[data-viz-preview]').waitFor({ state: 'visible', timeout: 8000 });
    assert.ok(leadBody);
    assert.equal(Boolean(leadBody.previewImage), false);
    assert.equal(renders, 2);
    assert.equal(await page.locator('input[name="finish"]:checked').getAttribute('value'), 'rustic-walnut');
    await page.close();
  } finally {
    await browser.close();
    server.close();
  }
});

test('after a successful render at 390px the preview sits above the hi-res form, the result stays in view, and the sticky button scrolls to the form', {
  skip: !distFile('see-it-in-my-space.html') && 'run npm run build first',
}, async () => {
  const { chromium } = await import('playwright-core');
  const server = await startStatic();
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const jpeg = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'base64');
  const preview = jpeg.toString('base64');
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.route('**/api/visualize-photo', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, token: 'ok', hash: 'abc' }) });
    });
    await page.route('**/api/visualize', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, mime: 'image/jpeg', image: preview, remaining: 0, needsLead: true }),
      });
    });
    await page.goto(`${server.origin}/see-it-in-my-space?product=${OTHER}`, { waitUntil: 'load' });
    await page.evaluate(() => {
      window.__vizScrollTargets = [];
      const orig = Element.prototype.scrollIntoView;
      Element.prototype.scrollIntoView = function (opts) {
        const id = this.getAttribute('data-viz-slider') != null ? 'image'
          : this.getAttribute('data-viz-preview') != null ? 'preview'
          : this.getAttribute('data-viz-lead') != null ? 'lead'
          : this.matches('.page-hero h1') ? 'title'
          : (this.getAttribute('data-step') || this.className || this.tagName);
        window.__vizScrollTargets.push(id);
        return orig.call(this, opts);
      };
    });
    await page.setInputFiles('#viz-photo', { name: 'room.jpg', mimeType: 'image/jpeg', buffer: jpeg });
    await page.locator('[data-viz-thumb]').waitFor({ state: 'visible' });
    await page.locator('[data-viz-dock-primary]').click();
    await clickContinueToWood(page);
    await page.locator('[data-finish-id="as-shown"]').click();
    await page.locator('[data-viz-preview]').waitFor({ state: 'visible', timeout: 8000 });
    await page.locator('[data-viz-lead]').waitFor({ state: 'visible', timeout: 8000 });
    await page.waitForFunction(() => {
      const image = document.querySelector('[data-viz-slider]');
      const form = document.querySelector('[data-viz-lead]');
      if (!image || !form) return false;
      return image.getBoundingClientRect().top < form.getBoundingClientRect().top;
    }, null, { timeout: 4000 });
    await page.waitForTimeout(500);
    const layout = await page.evaluate(() => {
      const image = document.querySelector('[data-viz-slider]').getBoundingClientRect();
      const form = document.querySelector('[data-viz-lead]').getBoundingClientRect();
      const panel = document.querySelector('.viz-generate__side').getBoundingClientRect();
      const dock = document.querySelector('[data-viz-dock]');
      const dockBtn = document.querySelector('[data-viz-dock-primary]');
      return {
        imageTop: image.top,
        formTop: form.top,
        panelBottom: panel.bottom,
        imageInView: image.top < window.innerHeight && image.bottom > 0,
        formTitle: (document.querySelector('[data-viz-lead-title]').textContent || '').trim(),
        dockHidden: !dock || dock.hidden,
        dockText: dockBtn ? (dockBtn.textContent || '').trim() : '',
        scrollTargets: window.__vizScrollTargets || [],
      };
    });
    assert.equal(layout.formTitle, 'Get the full resolution photo');
    assert.ok(layout.imageTop < layout.formTop, `image top ${layout.imageTop} should sit above form top ${layout.formTop}`);
    assert.ok(layout.panelBottom <= layout.formTop + 1, `form should sit below the table and wood panel, panelBottom ${layout.panelBottom} formTop ${layout.formTop}`);
    assert.equal(layout.imageInView, true, 'successful render scroll keeps the result image in view');
    assert.equal(layout.scrollTargets.includes('lead'), false, `post-render scroll should keep the result in view, got ${layout.scrollTargets.join(',')}`);
    assert.equal(layout.scrollTargets.some((id) => id === 'title' || id === 'image' || id === 'preview'), true, `post-render scroll should land on the title or result, got ${layout.scrollTargets.join(',')}`);
    assert.equal(layout.dockHidden, false, 'sticky Get the full photo button stays after render');
    assert.equal(layout.dockText, 'Get the full photo');
    await page.locator('[data-viz-dock-primary]').click();
    await page.waitForFunction(() => {
      const form = document.querySelector('[data-viz-lead]');
      if (!form) return false;
      const box = form.getBoundingClientRect();
      return box.top < window.innerHeight && box.bottom > 0;
    }, null, { timeout: 4000 });
    const formAfterClick = await page.locator('[data-viz-lead]').boundingBox();
    const view = page.viewportSize();
    assert.ok(formAfterClick && view && formAfterClick.y < view.height && formAfterClick.y + Math.min(formAfterClick.height, 48) > 0, 'sticky button scrolls to the hi-res form');
    await page.close();
  } finally {
    await browser.close();
    server.close();
  }
});

test('after a mocked render at 390 and 1440 the stepper sits below the sticky header', {
  skip: !distFile('see-it-in-my-space.html') && 'run npm run build first',
}, async () => {
  const { chromium } = await import('playwright-core');
  const server = await startStatic();
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const jpeg = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'base64');
  const preview = jpeg.toString('base64');
  try {
    for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
      const page = await browser.newPage({ viewport });
      await page.route('**/api/visualize-photo', async (route) => {
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, token: 'ok', hash: 'abc' }) });
      });
      await page.route('**/api/visualize', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ok: true, mime: 'image/jpeg', image: preview, remaining: 0, needsLead: true }),
        });
      });
      await page.goto(`${server.origin}/see-it-in-my-space?product=${OTHER}`, { waitUntil: 'load' });
      await page.setInputFiles('#viz-photo', { name: 'room.jpg', mimeType: 'image/jpeg', buffer: jpeg });
      await page.locator('[data-viz-thumb]').waitFor({ state: 'visible' });
      if (viewport.width < 768) await page.locator('[data-viz-dock-primary]').click();
      else await page.getByRole('button', { name: 'Continue to table' }).first().click();
      await clickContinueToWood(page);
      await page.locator('[data-finish-id="as-shown"]').click();
      await page.locator('[data-viz-preview]').waitFor({ state: 'visible', timeout: 8000 });
      await page.waitForFunction(() => {
        const header = document.querySelector('.header');
        const stepper = document.querySelector('.viz-progress-nav');
        const title = document.querySelector('.page-hero h1');
        const image = document.querySelector('[data-viz-slider]');
        if (!header || !stepper || !title || !image) return false;
        const headerBox = header.getBoundingClientRect();
        const stepperBox = stepper.getBoundingClientRect();
        const titleBox = title.getBoundingClientRect();
        const imageBox = image.getBoundingClientRect();
        return stepperBox.top >= headerBox.bottom - 0.5
          && titleBox.top >= headerBox.bottom - 0.5
          && titleBox.bottom <= window.innerHeight
          && stepperBox.bottom <= window.innerHeight
          && imageBox.top < window.innerHeight
          && imageBox.bottom > headerBox.bottom;
      }, null, { timeout: 4000 });
      const layout = await page.evaluate(() => {
        const header = document.querySelector('.header').getBoundingClientRect();
        const title = document.querySelector('.page-hero h1').getBoundingClientRect();
        const stepper = document.querySelector('.viz-progress-nav').getBoundingClientRect();
        const image = document.querySelector('[data-viz-slider]').getBoundingClientRect();
        return {
          headerBottom: header.bottom,
          titleTop: title.top,
          titleBottom: title.bottom,
          stepperTop: stepper.top,
          stepperBottom: stepper.bottom,
          imageTop: image.top,
          imageBottom: image.bottom,
          height: window.innerHeight,
        };
      });
      assert.ok(layout.stepperTop >= layout.headerBottom - 0.5, `${viewport.width} stepper top ${layout.stepperTop} should sit at or below sticky header bottom ${layout.headerBottom}`);
      assert.ok(layout.titleTop >= layout.headerBottom - 0.5, `${viewport.width} title top ${layout.titleTop} should sit at or below sticky header bottom ${layout.headerBottom}`);
      assert.ok(layout.titleBottom <= layout.height, `${viewport.width} title should stay fully visible`);
      assert.ok(layout.stepperBottom <= layout.height, `${viewport.width} stepper should stay fully visible`);
      assert.ok(layout.imageTop < layout.height && layout.imageBottom > layout.headerBottom, `${viewport.width} result image should stay in view`);
      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
});

test('the post-render lead form keeps the same node, typed values, and presence across step switches', {
  skip: !distFile('see-it-in-my-space.html') && 'run npm run build first',
}, async () => {
  const { chromium } = await import('playwright-core');
  const server = await startStatic();
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const jpeg = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'base64');
  const preview = jpeg.toString('base64');
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.route('**/api/visualize-photo', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, token: 'ok', hash: 'abc' }) });
    });
    await page.route('**/api/visualize', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, mime: 'image/jpeg', image: preview, remaining: 0, needsLead: true }),
      });
    });
    await page.goto(`${server.origin}/see-it-in-my-space?product=${OTHER}`, { waitUntil: 'load' });
    await page.setInputFiles('#viz-photo', { name: 'room.jpg', mimeType: 'image/jpeg', buffer: jpeg });
    await page.locator('[data-viz-thumb]').waitFor({ state: 'visible' });
    await page.locator('[data-viz-dock-primary]').click();
    await clickContinueToWood(page);
    await page.locator('[data-finish-id="as-shown"]').click();
    await page.locator('[data-viz-preview]').waitFor({ state: 'visible', timeout: 8000 });
    await page.locator('[data-viz-lead]').waitFor({ state: 'visible', timeout: 8000 });
    await page.locator('#viz-name').fill('Pat');
    await page.locator('#viz-email').fill('pat@example.com');
    await page.locator('#viz-name').focus();
    const before = await page.evaluate(() => {
      const form = document.querySelector('[data-viz-lead]');
      window.__vizLeadNode = form;
      const widget = form.querySelector('[data-turnstile]');
      return {
        widgetId: widget ? widget.getAttribute('data-widget-id') : '',
        name: document.querySelector('#viz-name').value,
        email: document.querySelector('#viz-email').value,
      };
    });
    assert.equal(before.name, 'Pat');
    assert.equal(before.email, 'pat@example.com');

    for (const step of ['wood', 'table', 'photo', 'generate']) {
      await page.locator(`[data-viz-goto="${step}"]`).click();
      const state = await page.evaluate(() => {
        const form = document.querySelector('[data-viz-lead]');
        const widget = form && form.querySelector('[data-turnstile]');
        return {
          sameNode: form === window.__vizLeadNode,
          visible: !!(form && !form.hidden && (form.offsetWidth || form.offsetHeight || form.getClientRects().length)),
          name: document.querySelector('#viz-name').value,
          email: document.querySelector('#viz-email').value,
          widgetId: widget ? widget.getAttribute('data-widget-id') : '',
        };
      });
      assert.equal(state.sameNode, true, `${step} keeps the same lead form node`);
      assert.equal(state.visible, true, `${step} keeps the lead form present after a successful render`);
      assert.equal(state.name, 'Pat', `${step} keeps the typed name`);
      assert.equal(state.email, 'pat@example.com', `${step} keeps the typed email`);
      assert.equal(state.widgetId, before.widgetId, `${step} keeps the same Turnstile widget`);
    }

    await page.locator('[data-viz-goto="wood"]').click();
    assert.equal(await page.locator('[data-viz-lead]').isVisible(), true, 'wood step keeps the hi-res form available');
    await page.locator('[data-viz-goto="generate"]').click();
    assert.equal(await page.locator('[data-viz-lead]').isVisible(), true, 'returning to preview keeps the hi-res form');
    assert.equal(await page.locator('#viz-name').inputValue(), 'Pat');
    assert.equal(await page.evaluate(() => document.querySelector('[data-viz-lead]') === window.__vizLeadNode), true);
    await page.close();
  } finally {
    await browser.close();
    server.close();
  }
});

test('after a mocked 429 at 390px the sticky button unlocks previews, scrolls to the form, and the submit clears the bottom bars', {
  skip: !distFile('see-it-in-my-space.html') && 'run npm run build first',
}, async () => {
  const { chromium } = await import('playwright-core');
  const server = await startStatic();
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const jpeg = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'base64');
  const gate = 'Fill out the information below to receive your hi-res image and 5 more previews.';
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.route('**/api/visualize-photo', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, token: 'ok', hash: 'abc' }) });
    });
    await page.route('**/api/visualize', async (route) => {
      await route.fulfill({
        status: 429,
        contentType: 'application/json',
        body: JSON.stringify({ ok: false, needsLead: true, error: gate }),
      });
    });
    await page.goto(`${server.origin}/see-it-in-my-space?product=${OTHER}`, { waitUntil: 'load' });
    await page.setInputFiles('#viz-photo', { name: 'room.jpg', mimeType: 'image/jpeg', buffer: jpeg });
    await page.locator('[data-viz-thumb]').waitFor({ state: 'visible' });
    await page.locator('[data-viz-dock-primary]').click();
    await clickContinueToWood(page);
    await page.locator('[data-finish-id="rustic-walnut"]').click();
    await page.locator('[data-viz-lead]').waitFor({ state: 'visible', timeout: 8000 });
    await page.waitForTimeout(500);
    const afterGate = await page.evaluate(() => {
      const dock = document.querySelector('[data-viz-dock]');
      const btn = document.querySelector('[data-viz-dock-primary]');
      const form = document.querySelector('[data-viz-lead]');
      const box = form.getBoundingClientRect();
      const header = document.querySelector('.header').getBoundingClientRect();
      const visible = Math.max(0, Math.min(box.bottom, window.innerHeight) - Math.max(box.top, header.bottom));
      return {
        dockHidden: !dock || dock.hidden,
        dockText: btn ? (btn.textContent || '').trim() : '',
        formInView: visible >= Math.min(box.height, window.innerHeight - header.bottom) * 0.4,
        preparing: (document.body.innerText || '').includes('Preparing your preview'),
      };
    });
    assert.equal(afterGate.preparing, false, '429 does not leave Preparing your preview on screen');
    if (afterGate.formInView) {
      assert.equal(afterGate.dockHidden, true, 'sticky button hides while the unlock form is in view');
      await page.evaluate(() => {
        const preview = document.querySelector('[data-step="generate"] h2') || document.querySelector('[data-viz-preview-wait]');
        if (preview) preview.scrollIntoView({ block: 'start' });
        else window.scrollTo(0, document.documentElement.scrollHeight);
      });
      await page.waitForTimeout(300);
    }
    await page.locator('[data-viz-dock]').waitFor({ state: 'visible', timeout: 4000 });
    assert.equal((await page.locator('[data-viz-dock-primary]').textContent() || '').trim(), 'Unlock my previews');
    await page.locator('[data-viz-dock-primary]').click();
    await page.waitForFunction(() => {
      const form = document.querySelector('[data-viz-lead]');
      const header = document.querySelector('.header');
      if (!form || !header) return false;
      const box = form.getBoundingClientRect();
      const headerBottom = header.getBoundingClientRect().bottom;
      return box.top >= headerBottom - 1 && box.top < window.innerHeight && box.bottom > headerBottom;
    }, null, { timeout: 4000 });
    const formAfterClick = await page.locator('[data-viz-lead]').boundingBox();
    const headerBox = await page.locator('.header').boundingBox();
    const view = page.viewportSize();
    assert.ok(formAfterClick && view && formAfterClick.y < view.height && formAfterClick.y + Math.min(formAfterClick.height, 48) > 0, 'sticky Unlock my previews scrolls to the unlock form');
    assert.ok(formAfterClick && headerBox && formAfterClick.y >= headerBox.y + headerBox.height - 1, 'unlock form sits below the measured sticky header');
    await page.locator('[data-viz-lead-submit]').scrollIntoViewIfNeeded();
    await page.evaluate(() => {
      const submit = document.querySelector('[data-viz-lead-submit]');
      if (submit) submit.scrollIntoView({ block: 'end', inline: 'nearest' });
    });
    await page.waitForTimeout(300);
    const clear = await page.evaluate(() => {
      const submit = document.querySelector('[data-viz-lead-submit]').getBoundingClientRect();
      const nodes = Array.from(document.querySelectorAll('body *')).filter((el) => {
        const style = getComputedStyle(el);
        if (style.position !== 'fixed' && style.position !== 'sticky') return false;
        if (style.display === 'none' || style.visibility === 'hidden' || el.hidden) return false;
        const box = el.getBoundingClientRect();
        if (box.width < 1 || box.height < 1) return false;
        return box.bottom > window.innerHeight * 0.55;
      });
      const overlaps = nodes.filter((el) => {
        const box = el.getBoundingClientRect();
        return submit.bottom > box.top + 0.5 && submit.top < box.bottom - 0.5 && submit.right > box.left + 0.5 && submit.left < box.right - 0.5;
      }).map((el) => el.className || el.tagName);
      return {
        submitTop: submit.top,
        submitBottom: submit.bottom,
        overlaps,
        dockHidden: document.querySelector('[data-viz-dock]').hidden,
      };
    });
    assert.deepEqual(clear.overlaps, [], `submit overlaps fixed or sticky bottom elements: ${clear.overlaps.join(', ')}`);
    await page.close();
  } finally {
    await browser.close();
    server.close();
  }
});

test('a gate 429 puts the gate message and lead form above the fold', {
  skip: !distFile('see-it-in-my-space.html') && 'run npm run build first',
}, async () => {
  const { chromium } = await import('playwright-core');
  const server = await startStatic();
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const jpeg = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'base64');
  const gate = 'Fill out the information below to receive your hi-res image and 5 more previews.';
  try {
    for (const viewport of [{ width: 1920, height: 1072 }, { width: 1440, height: 900 }]) {
      const page = await browser.newPage({ viewport });
      await page.route('**/api/visualize-photo', async (route) => {
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, token: 'ok', hash: 'abc' }) });
      });
      await page.route('**/api/visualize', async (route) => {
        await route.fulfill({
          status: 429,
          contentType: 'application/json',
          body: JSON.stringify({ ok: false, needsLead: true, error: gate }),
        });
      });
      await page.goto(`${server.origin}/see-it-in-my-space?product=${OTHER}`, { waitUntil: 'load' });
      await page.setInputFiles('#viz-photo', { name: 'room.jpg', mimeType: 'image/jpeg', buffer: jpeg });
      await page.getByRole('button', { name: 'Continue to table' }).first().click();
      await clickContinueToWood(page);
      await page.locator('[data-finish-id="rustic-walnut"]').click();
      await page.locator('[data-viz-lead]').waitFor({ state: 'visible', timeout: 8000 });
      await page.waitForTimeout(400);
      const fold = await page.evaluate((gate) => {
        const stepper = document.querySelector('.viz-progress-nav').getBoundingClientRect();
        const lead = document.querySelector('[data-viz-lead]');
        const copy = document.querySelector('[data-viz-lead-copy]');
        const hint = document.querySelector('[data-viz-generate-hint]');
        const gatePanel = document.querySelector('[data-viz-gate]');
        const copyBox = copy.getBoundingClientRect();
        const leadBox = lead.getBoundingClientRect();
        const visible = document.body.innerText || '';
        return {
          title: (document.querySelector('[data-viz-lead-title]').textContent || '').trim(),
          message: (copy.textContent || '').trim(),
          copies: visible.split(gate).length - 1,
          hintVisible: !!(hint && !hint.hidden && getComputedStyle(hint).display !== 'none' && getComputedStyle(hint).visibility !== 'hidden'),
          gateHidden: !gatePanel || gatePanel.hidden,
          messageTop: copyBox.top,
          messageBottom: copyBox.bottom,
          leadTop: leadBox.top,
          leadBottom: leadBox.bottom,
          stepperBottom: stepper.bottom,
          height: window.innerHeight,
        };
      }, gate);
      assert.equal(fold.title, 'Unlock 5 more previews');
      assert.equal(fold.message, gate);
      assert.equal(fold.copies, 1, `${viewport.width} gate line shows once`);
      assert.equal(fold.hintVisible, false, `${viewport.width} preview hint does not repeat the gate line`);
      assert.equal(fold.gateHidden, true, `${viewport.width} standalone gate line is hidden`);
      assert.ok(fold.leadTop >= fold.stepperBottom - 1, `${viewport.width} lead form sits under the stepper`);
      assert.ok(fold.messageBottom <= fold.height + 1, `${viewport.width}x${viewport.height} gate message is above the fold, bottom ${fold.messageBottom}`);
      assert.ok(fold.leadBottom <= fold.height + 1, `${viewport.width}x${viewport.height} lead form is above the fold, bottom ${fold.leadBottom}`);
      assert.equal(await page.locator('body').innerText().then((text) => text.includes('This preview includes a Foothills watermark')), false);
      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
});

test('the sixth preview says no previews left, and the daily limit notice stays on each step', {
  skip: !distFile('see-it-in-my-space.html') && 'run npm run build first',
}, async () => {
  const { chromium } = await import('playwright-core');
  const server = await startStatic();
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const jpeg = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'base64');
  const preview = jpeg.toString('base64');
  const limit = "You have reached today's preview limit. Please try again tomorrow, or call (864) 457-2400.";
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1072 } });
    let renders = 0;
    await page.route('**/api/visualize-photo', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, token: 'ok', hash: 'abc' }) });
    });
    await page.route('**/api/visualize', async (route) => {
      renders += 1;
      if (renders === 1) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ok: true, mime: 'image/jpeg', image: preview, remaining: 0, needsLead: false }),
        });
        return;
      }
      await route.fulfill({
        status: 429,
        contentType: 'application/json',
        body: JSON.stringify({ ok: false, needsLead: false, remaining: 0, error: limit }),
      });
    });
    await page.goto(`${server.origin}/see-it-in-my-space?product=${OTHER}`, { waitUntil: 'load' });
    await page.setInputFiles('#viz-photo', { name: 'room.jpg', mimeType: 'image/jpeg', buffer: jpeg });
    await page.getByRole('button', { name: 'Continue to table' }).first().click();
    await clickContinueToWood(page);
    await page.locator('[data-finish-id="rustic-walnut"]').click();
    await page.locator('[data-viz-preview]').waitFor({ state: 'visible', timeout: 8000 });
    const remaining = page.locator('[data-viz-remaining]');
    await remaining.waitFor({ state: 'visible', timeout: 5000 });
    assert.equal((await remaining.textContent() || '').trim(), 'No previews left today');
    assert.equal(await page.locator('body').innerText().then((text) => text.includes('This preview includes a Foothills watermark')), false);

    await page.locator('[data-retry-finish="cherry"]').click();
    await page.locator('[data-viz-limit]').waitFor({ state: 'visible', timeout: 8000 });
    assert.equal(await page.locator('[data-viz-retry]').isVisible(), false);
    assert.match((await page.locator('[data-viz-limit]').innerText()) || '', /preview limit/);
    const limitBox = await page.locator('[data-viz-limit]').boundingBox();
    assert.ok(limitBox && limitBox.y >= 0 && limitBox.y + limitBox.height <= 1073, 'limit notice is in view');

    for (const step of ['wood', 'table', 'photo']) {
      await page.locator(`[data-viz-goto="${step}"]`).click();
      const notice = page.locator('[data-viz-limit]');
      assert.equal(await notice.isVisible(), true, `${step} shows the limit notice`);
      if (step === 'wood') {
        const cherry = page.locator('[data-finish-id="cherry"]');
        assert.equal(await cherry.getAttribute('aria-disabled'), 'true');
        assert.equal(await cherry.locator('input').isDisabled(), true);
        const opacity = await cherry.evaluate((el) => Number(getComputedStyle(el).opacity));
        assert.ok(opacity < 0.7, `wood option is dimmed, opacity ${opacity}`);
        const stainInputs = page.locator('input[name="stain"]');
        const stainCount = await stainInputs.count();
        for (let i = 0; i < stainCount; i += 1) {
          assert.equal(await stainInputs.nth(i).isDisabled(), true, 'stain inputs stay disabled at the daily limit');
        }
        const before = renders;
        await cherry.click({ force: true });
        await page.locator('[data-stain-id="michaels"]').click({ force: true });
        await page.waitForTimeout(400);
        assert.equal(renders, before, 'a disabled wood option does not start a render');
      }
      if (step === 'table') {
        const pick = page.locator('.viz-pick[data-handle]').first();
        assert.equal(await pick.getAttribute('aria-disabled'), 'true');
        assert.equal(await pick.isDisabled(), true);
      }
      if (step === 'photo') {
        const next = page.locator('[data-step="photo"] [data-viz-next="table"]');
        assert.equal(await next.getAttribute('aria-disabled'), 'true');
      }
      assert.equal(await notice.locator('a[href^="tel:"]').getAttribute('href'), 'tel:+18644572400');
      assert.match(await notice.locator('a[href^="tel:"]').innerText(), /\(864\) 457-2400/);
      const book = notice.locator('a[href*="/pages/book"]');
      assert.equal(await book.count(), 1);
      assert.match(await book.innerText(), /Book a visit/);
    }
    await page.close();
  } finally {
    await browser.close();
    server.close();
  }
});

test('daily_cap and quota_paused show the limit notice and lock preview actions', {
  skip: !distFile('see-it-in-my-space.html') && 'run npm run build first',
}, async () => {
  const { chromium } = await import('playwright-core');
  const server = await startStatic();
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const jpeg = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'base64');
  const preview = jpeg.toString('base64');
  const cases = [
    {
      code: 'daily_cap',
      status: 429,
      error: "Today's preview limit is reached. Please try again tomorrow, or call (864) 457-2400.",
    },
    {
      code: 'quota_paused',
      status: 503,
      error: 'Room previews are paused after an OpenAI quota or billing error. Please try again later, or call (864) 457-2400.',
    },
  ];
  try {
    for (const failure of cases) {
      const page = await browser.newPage({ viewport: { width: 1920, height: 1072 } });
      let renders = 0;
      await page.route('**/api/visualize-photo', async (route) => {
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, token: 'ok', hash: 'abc' }) });
      });
      await page.route('**/api/visualize', async (route) => {
        renders += 1;
        if (renders === 1) {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ ok: true, mime: 'image/jpeg', image: preview, remaining: 0, needsLead: false }),
          });
          return;
        }
        await route.fulfill({
          status: failure.status,
          contentType: 'application/json',
          body: JSON.stringify({ ok: false, needsLead: false, remaining: 0, code: failure.code, error: failure.error }),
        });
      });
      await page.goto(`${server.origin}/see-it-in-my-space?product=${OTHER}`, { waitUntil: 'load' });
      await page.setInputFiles('#viz-photo', { name: 'room.jpg', mimeType: 'image/jpeg', buffer: jpeg });
      await page.getByRole('button', { name: 'Continue to table' }).first().click();
      await clickContinueToWood(page);
      await page.locator('[data-finish-id="rustic-walnut"]').click();
      await page.locator('[data-viz-preview]').waitFor({ state: 'visible', timeout: 8000 });
      await page.locator('[data-retry-finish="cherry"]').click();
      await page.locator('[data-viz-limit]').waitFor({ state: 'visible', timeout: 8000 });
      assert.equal(await page.locator('[data-viz-retry]').isVisible(), false, `${failure.code} hides Try again`);
      assert.match((await page.locator('[data-viz-limit]').innerText()) || '', /preview limit|paused/i);
      await page.locator('[data-viz-goto="wood"]').click();
      assert.equal(await page.locator('[data-viz-limit]').isVisible(), true, `${failure.code} keeps the limit notice on wood`);
      const cherry = page.locator('[data-finish-id="cherry"]');
      assert.equal(await cherry.getAttribute('aria-disabled'), 'true', `${failure.code} disables wood options`);
      assert.equal(await cherry.locator('input').isDisabled(), true, `${failure.code} disables wood inputs`);
      const before = renders;
      await cherry.click({ force: true });
      await page.waitForTimeout(400);
      assert.equal(renders, before, `${failure.code} does not start another render`);
      await page.locator('[data-viz-goto="table"]').click();
      const pick = page.locator('.viz-pick[data-handle]').first();
      assert.equal(await pick.getAttribute('aria-disabled'), 'true', `${failure.code} disables table picks`);
      assert.equal(await pick.isDisabled(), true);
      await page.locator('[data-viz-goto="photo"]').click();
      const next = page.locator('[data-step="photo"] [data-viz-next="table"]');
      assert.equal(await next.getAttribute('aria-disabled'), 'true', `${failure.code} disables photo continue`);
      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
});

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
