import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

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

test('Shop menu script opens from keyboard and closes on Escape', () => {
  const js = read('public/site.js');
  assert.match(js, /data-shop-toggle/);
  assert.match(js, /ArrowDown/);
  assert.match(js, /Escape/);
  assert.match(js, /aria-expanded/);
  assert.match(js, /mouseenter/);
  assert.match(js, /160/);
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
