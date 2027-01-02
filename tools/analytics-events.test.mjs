import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { join, extname } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';

const root = fileURLToPath(new URL('../', import.meta.url));
const TABLE = 'xavier-trestle-table';
const built = existsSync(join(root, 'dist/see-it-in-my-space.html')) || existsSync(join(root, 'dist/foothills-demo/see-it-in-my-space.html'));

async function startStatic() {
  const dist = existsSync(join(root, 'dist/see-it-in-my-space.html')) ? join(root, 'dist') : join(root, 'dist/foothills-demo');
  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
  const server = createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.startsWith('/foothills-demo')) p = p.slice('/foothills-demo'.length) || '/';
    let f = join(dist, p);
    if (!f.startsWith(dist)) { res.writeHead(403); res.end(); return; }
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = join(f, 'index.html');
    else if (!fs.existsSync(f) && fs.existsSync(f + '.html')) f = f + '.html';
    if (!fs.existsSync(f)) { res.writeHead(404); res.end('missing'); return; }
    res.writeHead(200, { 'content-type': types[extname(f)] || 'application/octet-stream' });
    res.end(fs.readFileSync(f));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return { origin: 'http://127.0.0.1:' + server.address().port, close: () => server.close() };
}

const jpeg = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'base64');

/** Stand in for the production gtag stub and record every gtag() call. */
async function installFakeGtag(page) {
  await page.addInitScript(() => {
    window.dataLayer = window.dataLayer || [];
    window.__gtagCalls = [];
    window.gtag = function () { window.dataLayer.push(arguments); window.__gtagCalls.push(Array.prototype.slice.call(arguments)); };
  });
}

async function gaEvents(page) {
  return page.evaluate(() => (window.__gtagCalls || []).filter((c) => c[0] === 'event').map((c) => ({ name: c[1], params: c[2] || {} })));
}

async function continueToWood(page) {
  for (const sel of ['[data-viz-card-continue]:visible', '[data-viz-table-continue]:visible', '[data-viz-next="wood"]:visible', '[data-viz-dock-primary]:visible']) {
    const loc = page.locator(sel);
    if (await loc.count()) { await loc.first().click(); return; }
  }
  throw new Error('no Continue to wood control');
}

test('Playwright: visualizer steps, renders, 429, compare, lead form, and CTAs send GA4 events without PII', {
  skip: !built && 'run npm run build first',
}, async () => {
  const { chromium } = await import('playwright-core');
  const server = await startStatic();
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const preview = jpeg.toString('base64');
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await installFakeGtag(page);
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.route('**/api/visualize-photo', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, token: 'ok', hash: 'abc' }) }));
    let renders = 0;
    await page.route('**/api/visualize', (route) => {
      renders += 1;
      if (renders === 1) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, mime: 'image/jpeg', image: preview, remaining: 0, needsLead: true }) });
      if (renders === 2) return route.fulfill({ status: 429, contentType: 'application/json', body: JSON.stringify({ ok: false, needsLead: true, error: 'Fill out the information below to receive your hi-res image and 5 more previews.' }) });
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, mime: 'image/jpeg', image: preview, remaining: 3 }) });
    });
    await page.route('**/api/visualize-lead', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, remaining: 4, needsLead: false, emailSkipped: true }) }));

    await page.goto(server.origin + '/see-it-in-my-space?product=' + TABLE, { waitUntil: 'load' });
    await page.setInputFiles('#viz-photo', { name: 'room.jpg', mimeType: 'image/jpeg', buffer: jpeg });
    await page.getByRole('button', { name: 'Continue to table' }).first().click();
    await continueToWood(page);
    await page.locator('[data-finish-id="rustic-walnut"]').click();
    await page.locator('[data-viz-preview]').waitFor({ state: 'visible', timeout: 8000 });

    // Compare slider twice, then the toggle.
    const range = page.locator('[data-viz-compare]');
    for (const v of ['30', '70']) {
      await range.evaluate((el, value) => { el.value = value; el.dispatchEvent(new Event('input', { bubbles: true })); }, v);
    }
    await page.locator('[data-viz-toggle]').click();

    // Second wood hits the mocked 429 unlock gate.
    await page.locator('[data-retry-finish="cherry"]').click();
    for (let i = 0; i < 60 && renders < 2; i += 1) await page.waitForTimeout(100);
    assert.equal(renders, 2);

    // Unlock form with personal details that must never reach GA4.
    const lead = page.locator('form').filter({ has: page.locator('#viz-email') }).first();
    await lead.waitFor({ state: 'visible', timeout: 8000 });
    await page.fill('#viz-name', 'Test Person');
    await page.fill('#viz-email', 'test.person@example.com');
    if (await page.locator('#viz-phone').count()) await page.fill('#viz-phone', '864-555-0100');
    await lead.locator('[type=submit]').click();
    await page.waitForTimeout(1500);

    // CTA clicks: stop navigation so the page stays put.
    await page.evaluate(() => {
      document.addEventListener('click', (e) => { const a = e.target.closest && e.target.closest('a[data-track]'); if (a) e.preventDefault(); }, true);
    });
    for (const sel of ['a[data-track="book_appointment_click"][data-cta-location="visualizer"]', 'a[data-track="click_to_call"][data-cta-location="visualizer"]', 'a[data-track="text_us_click"][data-cta-location="visualizer"]']) {
      const link = page.locator(sel).first();
      if (await link.count()) await link.evaluate((a) => a.click());
    }
    await page.waitForTimeout(200);

    const events = await gaEvents(page);
    const names = events.map((e) => e.name);
    const count = (n) => names.filter((x) => x === n).length;
    assert.deepEqual(events.find((e) => e.name === 'visualizer_open')?.params, { entry_source: 'product_page' });
    assert.deepEqual(events.find((e) => e.name === 'room_photo_added')?.params.method, 'upload');
    assert.ok(events.some((e) => e.name === 'product_selected' && e.params.product_slug === TABLE && e.params.category === 'dining-tables'), 'product_selected');
    assert.ok(events.some((e) => e.name === 'wood_selected' && e.params.wood === 'rustic-walnut' && e.params.is_two_tone === false), 'wood_selected walnut');
    assert.ok(events.some((e) => e.name === 'wood_selected' && e.params.wood === 'cherry'), 'wood_selected cherry');
    assert.equal(count('wood_selected'), new Set(events.filter((e) => e.name === 'wood_selected').map((e) => e.params.wood + '|' + e.params.stain)).size, 'no duplicate wood_selected');
    assert.ok(count('render_started') >= 2, 'render_started for each render');
    assert.ok(count('render_succeeded') >= 1, 'render_succeeded');
    assert.match(events.find((e) => e.name === 'render_succeeded').params.duration_bucket, /^(under_15s|15_30s|30_45s|45_60s|over_60s)$/);
    assert.ok(events.some((e) => e.name === 'render_failed' && e.params.reason === 'needs_lead'), 'render_failed needs_lead');
    assert.equal(count('preview_limit_reached'), 1);
    assert.equal(count('compare_slider_used'), 1, 'compare slider counts once per render');
    assert.ok(events.some((e) => e.name === 'show_original_toggled' && e.params.mode === 'before'), 'show_original_toggled');
    assert.equal(count('unlock_form_submitted') + count('hires_requested'), 1, 'lead form success sends one lead event');
    for (const n of ['visualizer_book_visit', 'visualizer_call', 'visualizer_text']) assert.equal(count(n), 1, n);

    const serialized = JSON.stringify(events);
    for (const secret of ['Test Person', 'test.person', 'example.com', '555', 'data:image', 'tel:']) assert.equal(serialized.includes(secret), false, 'no PII: ' + secret);
    assert.deepEqual(errors, []);
    console.log('visualizer GA4 events:', names.join(', '));
  } finally {
    await browser.close();
    server.close();
  }
});

test('Playwright: legacy lead and contact events reach gtag, and product gallery views report image_type', {
  skip: !built && 'run npm run build first',
}, async () => {
  const { chromium } = await import('playwright-core');
  const server = await startStatic();
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await installFakeGtag(page);
    await page.goto(server.origin + '/products/' + TABLE, { waitUntil: 'load' });
    await page.evaluate(() => {
      document.addEventListener('click', (e) => { const a = e.target.closest && e.target.closest('a[data-track]'); if (a) e.preventDefault(); }, true);
    });
    let events = await gaEvents(page);
    const first = events.find((e) => e.name === 'product_image_view');
    assert.deepEqual(first?.params, { product_slug: TABLE, image_type: 'builder_photo', image_index: 1 });
    const thumbs = page.locator('.gallery__thumbs button');
    if (await thumbs.count() > 1) {
      await thumbs.nth(1).click();
      events = await gaEvents(page);
      assert.ok(events.some((e) => e.name === 'product_image_view' && e.params.image_index === 2), 'second gallery image');
    }
    await page.locator('a[data-track="click_to_call"]').first().evaluate((a) => a.click());
    await page.locator('a[data-track="book_appointment_click"]').first().evaluate((a) => a.click());
    events = await gaEvents(page);
    const call = events.find((e) => e.name === 'click_to_call');
    assert.ok(call, 'click_to_call forwarded to gtag');
    assert.equal('link_url' in call.params, false, 'link_url is not forwarded');
    assert.ok(events.some((e) => e.name === 'book_appointment_click'), 'book_appointment_click forwarded');

    // Without gtag (demo/preview builds) nothing throws.
    const plain = await browser.newPage();
    const errors = [];
    plain.on('pageerror', (e) => errors.push(String(e)));
    await plain.goto(server.origin + '/see-it-in-my-space', { waitUntil: 'load' });
    await plain.locator('a[data-track]').first().evaluate((a) => { a.addEventListener('click', (e) => e.preventDefault()); a.click(); }).catch(() => {});
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    server.close();
  }
});
