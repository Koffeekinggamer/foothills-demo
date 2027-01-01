import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('desktop header keeps Shop as a disclosure and the full search field', () => {
  const base = read('src/layouts/Base.astro');
  const search = read('src/components/HeaderSearch.astro');
  assert.match(base, /data-shop-toggle/);
  assert.match(base, /aria-controls="shop-menu"/);
  assert.match(base, /aria-expanded="false"/);
  assert.match(base, /id="shop-menu"/);
  assert.match(base, />Shop</);
  assert.match(base, /Custom Cabinetry/);
  assert.match(base, /label: 'Customize'/);
  assert.match(base, /label: 'About'/);
  assert.match(base, /<HeaderSearch \/>/);
  assert.match(search, /placeholder="Search furniture\.\.\."/);
  assert.match(search, /class="header-search"/);
  assert.equal(base.includes('header__tel'), false);
  assert.match(base, /class="announce__tel"/);
  assert.match(base, /aria-label=\{`Call \$\{SITE\.telDisplay\}`\}/);
  assert.match(base, /header__call/);
});

test('Shop menu keeps every room link and the existing featured pages', () => {
  const base = read('src/layouts/Base.astro');
  assert.match(base, /ROOM_MENUS/);
  assert.match(base, /ROOMS\.map/);
  const catalog = read('tools/catalog-model.mjs');
  for (const label of ['Dining', 'Bedroom', 'Living', 'Office', 'Outdoor']) {
    assert.match(catalog, new RegExp(`'${label}'`));
  }
  assert.match(base, /See it in my space/);
  assert.match(base, /\/see-it-in-my-space/);
  assert.match(base, /January sale/);
  assert.match(base, /December Sale/);
  assert.match(base, /Shop all rooms/);
  const promo = read('src/styles/promo.css');
  assert.match(promo, /shop-mega__featured li\[data-promo-show="neutral"\]/);
  assert.match(base, /CUSTOMIZE_MENU/);
  assert.match(base, /ABOUT_MENU/);
  assert.match(base, /sheet__group/);
  assert.equal(/[\u2013\u2014]/.test(base), false);
});

test('Shop menu script is click-only and still opens from the keyboard', () => {
  const js = read('public/site.js');
  assert.match(js, /data-shop-toggle/);
  assert.match(js, /ArrowDown/);
  assert.match(js, /Escape/);
  assert.match(js, /aria-expanded/);
  assert.equal(js.includes('mouseenter'), false);
  assert.equal(js.includes('mouseleave'), false);
  assert.equal(/\b160\b/.test(js), false);
});

function distIndex() {
  const direct = join(root, 'dist/index.html');
  if (existsSync(direct)) return direct;
  const nested = join(root, 'dist/foothills-demo/index.html');
  return existsSync(nested) ? nested : '';
}

async function startStatic() {
  const dist = existsSync(join(root, 'dist/index.html')) ? join(root, 'dist') : join(root, 'dist/foothills-demo');
  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
  const server = createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.startsWith('/foothills-demo')) p = p.slice('/foothills-demo'.length) || '/';
    let f = join(dist, p);
    if (!f.startsWith(dist)) { res.writeHead(403); res.end(); return; }
    if (existsSync(f) && !f.endsWith('.html') && existsSync(join(f, 'index.html'))) f = join(f, 'index.html');
    else if (!existsSync(f) && existsSync(f + '.html')) f = f + '.html';
    else if (!existsSync(f) && (p === '/' || p === '')) f = join(dist, 'index.html');
    if (!existsSync(f)) { res.writeHead(404); res.end('missing'); return; }
    res.writeHead(200, { 'content-type': types[f.slice(f.lastIndexOf('.'))] || 'application/octet-stream' });
    res.end(readFileSync(f));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return {
    origin: `http://127.0.0.1:${port}`,
    close: () => server.close(),
  };
}

async function shopState(page) {
  return page.evaluate(() => {
    const btn = document.querySelector('[data-shop-toggle]');
    const panel = document.getElementById('shop-menu');
    const style = panel ? getComputedStyle(panel) : null;
    return {
      expanded: btn?.getAttribute('aria-expanded'),
      controls: btn?.getAttribute('aria-controls'),
      openClass: document.querySelector('[data-shop]')?.classList.contains('is-open') ?? false,
      panelVisible: Boolean(panel && style && style.display !== 'none' && style.visibility !== 'hidden' && panel.getClientRects().length),
      active: document.activeElement === btn ? 'shop' : (panel?.contains(document.activeElement) ? 'panel' : document.activeElement?.id || document.activeElement?.tagName),
    };
  });
}

test('Playwright: desktop Shop menu is click-only for mouse and keyboard', {
  skip: !distIndex() && 'run npm run build first',
}, async () => {
  const { chromium } = await import('playwright-core');
  const server = await startStatic();
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  try {
    for (const width of [1024, 1280, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      await page.goto(`${server.origin}/`, { waitUntil: 'load' });
      const shop = page.locator('[data-shop-toggle]');
      const item = page.locator('[data-shop]');
      const panel = page.locator('#shop-menu');

      let state = await shopState(page);
      assert.equal(state.expanded, 'false', `closed at ${width}`);
      assert.equal(state.controls, 'shop-menu');
      assert.equal(state.panelVisible, false);

      await item.dispatchEvent('mouseenter');
      await page.waitForTimeout(200);
      state = await shopState(page);
      assert.equal(state.expanded, 'false', `hover does not open at ${width}`);
      assert.equal(state.panelVisible, false);

      await shop.click();
      state = await shopState(page);
      assert.equal(state.expanded, 'true', `click opens after hover at ${width}`);
      assert.equal(state.panelVisible, true, `panel visible after click at ${width}`);
      assert.equal(await panel.isVisible(), true);

      await shop.click();
      state = await shopState(page);
      assert.equal(state.expanded, 'false', `second click closes at ${width}`);
      assert.equal(state.panelVisible, false);

      await shop.click();
      await page.mouse.click(Math.round(width / 2), 860);
      state = await shopState(page);
      assert.equal(state.expanded, 'false', `outside click closes at ${width}`);
      assert.equal(state.panelVisible, false);

      await shop.click();
      await page.keyboard.press('Escape');
      state = await shopState(page);
      assert.equal(state.expanded, 'false', `Escape closes at ${width}`);
      assert.equal(state.panelVisible, false);
      assert.equal(state.active, 'shop', `Escape returns focus to Shop at ${width}`);

      await shop.focus();
      await page.keyboard.press('Enter');
      state = await shopState(page);
      assert.equal(state.expanded, 'true', `Enter opens at ${width}`);
      assert.equal(state.panelVisible, true);
      assert.equal(state.active, 'panel', `Enter moves focus into the panel at ${width}`);
      await page.keyboard.press('Escape');

      await shop.focus();
      await page.keyboard.press(' ');
      state = await shopState(page);
      assert.equal(state.expanded, 'true', `Space opens at ${width}`);
      assert.equal(state.active, 'panel', `Space moves focus into the panel at ${width}`);
      await page.keyboard.press('Escape');

      await shop.focus();
      await page.keyboard.press('ArrowDown');
      state = await shopState(page);
      assert.equal(state.expanded, 'true', `ArrowDown opens at ${width}`);
      assert.equal(state.panelVisible, true);
      assert.equal(state.active, 'panel', `ArrowDown moves focus into the panel at ${width}`);

      await page.locator('.header__search input').focus();
      await page.waitForTimeout(20);
      state = await shopState(page);
      assert.equal(state.expanded, 'false', `focus leaving the header menu closes it at ${width}`);
      assert.equal(state.panelVisible, false);

      await page.close();
    }

    const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await mobile.goto(`${server.origin}/`, { waitUntil: 'load' });
    await mobile.locator('[data-menu-toggle]').first().click();
    assert.equal(await mobile.locator('#menu').isVisible(), true);
    assert.equal(await mobile.locator('.header__menu').getAttribute('aria-expanded'), 'true');
    await mobile.close();
  } finally {
    await browser.close();
    server.close();
  }
});

test('desktop header centers the nav between the logo and the search cluster', () => {
  const base = read('src/layouts/Base.astro');
  const components = read('src/styles/components.css');
  const responsive = read('src/styles/responsive.css');
  assert.match(base, /class="header__tools"/);
  assert.match(components, /grid-template-columns: auto minmax\(0, 1fr\) auto/);
  assert.match(components, /\.header__tools \{ display: contents; \}/);
  assert.match(responsive, /\.nav > ul \{ flex-wrap: nowrap; gap: 1\.5rem; \}/);
  assert.match(responsive, /\.nav > ul \{ gap: 2\.25rem; \}/);
  assert.match(responsive, /\.header__search \{ width: 13\.75rem; \}/);
  assert.match(responsive, /\.header__search \{ width: 18\.75rem; \}/);
});
