import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import {
  DECEMBER_ENDS_AT,
  JANUARY_COPY,
  JANUARY_ENDED_COPY,
  JANUARY_ENDS_AT,
  PROMOS,
  promoBootScript,
  promoCopyBlob,
  promoPhase,
  saleRedirect,
} from '../src/data/promo.mjs';
import {
  DECEMBER_ENDS_AT as CF_DECEMBER_ENDS_AT,
  JANUARY_ENDS_AT as CF_JANUARY_ENDS_AT,
  promoPhase as cfPromoPhase,
  rewriteSitemap,
  saleRedirect as cfSaleRedirect,
} from '../functions/_lib/promo.js';

/**
 * Seam: promoPhase(now, search), saleRedirect, and the boot script that
 * decide the December, January, and neutral states on the live site.
 * Catches: December still showing after midnight Eastern on January 1,
 * January still showing after midnight Eastern on February 1, a December
 * deploy that already advertises January, and a broken ?promo= override.
 * Misses: visual wrapping, which screenshots cover.
 */

test('December 31 evening Eastern still shows the December sale', () => {
  const evening = new Date('2026-12-31T20:00:00-05:00');
  const lastSecond = new Date('2026-12-31T23:59:59-05:00');
  assert.equal(promoPhase(evening), 'december');
  assert.equal(promoPhase(lastSecond), 'december');
  assert.equal(cfPromoPhase(evening), 'december');
  assert.equal(saleRedirect('/pages/december-sale', 'december'), null);
  assert.equal(saleRedirect('/pages/january-sale', 'december'), '/pages/december-sale');
});

test('January 1 midnight Eastern switches to the January promotion', () => {
  assert.equal(DECEMBER_ENDS_AT, '2027-01-01T00:00:00-05:00');
  assert.equal(CF_DECEMBER_ENDS_AT, DECEMBER_ENDS_AT);
  const midnight = new Date('2027-01-01T00:00:00-05:00');
  assert.equal(promoPhase(midnight), 'january');
  assert.equal(cfPromoPhase(midnight), 'january');
  assert.equal(promoPhase(new Date('2027-01-01T00:00:01-05:00')), 'january');
  assert.equal(promoPhase(new Date('2027-01-31T23:59:59-05:00')), 'january');
  assert.equal(saleRedirect('/pages/december-sale', 'january'), '/pages/january-sale');
  assert.equal(saleRedirect('/pages/21st-anniversary-sale', 'january'), '/pages/january-sale');
  assert.equal(saleRedirect('/pages/promotions', 'january'), '/pages/january-sale');
  assert.equal(cfSaleRedirect('/pages/december-sale', 'january'), '/pages/january-sale');
});

test('February 1 midnight Eastern falls back to the neutral banner', () => {
  assert.equal(JANUARY_ENDS_AT, '2027-02-01T00:00:00-05:00');
  assert.equal(CF_JANUARY_ENDS_AT, JANUARY_ENDS_AT);
  const midnight = new Date('2027-02-01T00:00:00-05:00');
  assert.equal(promoPhase(midnight), 'neutral');
  assert.equal(cfPromoPhase(midnight), 'neutral');
  assert.equal(promoPhase(new Date('2027-02-01T00:00:01-05:00')), 'neutral');
  assert.equal(saleRedirect('/pages/december-sale', 'neutral'), '/pages/january-sale');
  assert.equal(saleRedirect('/pages/january-sale', 'neutral'), null);
});

test('query promo overrides force each preview state', () => {
  const december = new Date('2026-12-31T20:00:00-05:00');
  const january = new Date('2027-01-15T12:00:00-05:00');
  assert.equal(promoPhase(december, '?promo=january'), 'january');
  assert.equal(promoPhase(january, '?promo=december'), 'december');
  assert.equal(promoPhase(january, 'promo=neutral'), 'neutral');
  assert.equal(promoPhase(december, '?promo=yes'), 'december');
  assert.equal(saleRedirect('/pages/january-sale', 'december', '?promo=january'), null);
});

test('banner and January page copy match the approved wording', () => {
  assert.equal(PROMOS.december.label, 'December Sale: 20% off storewide. Through December 31.');
  assert.equal(PROMOS.december.short, 'December Sale: 20% off');
  assert.equal(PROMOS.december.href, '/pages/december-sale');
  assert.equal(PROMOS.january.label, 'January: Buy more, save more. Plus 30% to 50% off select pieces.');
  assert.equal(PROMOS.january.short, 'January: Buy more, save more');
  assert.equal(PROMOS.january.href, '/pages/january-sale');
  assert.equal(PROMOS.neutral.label, 'Landrum showroom: Monday to Saturday, 10 a.m. to 5 p.m. Book a visit');
  assert.equal(PROMOS.neutral.short, 'Book a showroom visit');
  assert.equal(PROMOS.neutral.href, '/pages/book');
  assert.equal(JANUARY_COPY.heading, 'New year, bigger savings.');
  assert.equal(JANUARY_COPY.body, 'This January, the more you buy, the more you save. Plus, enjoy 30% to 50% off select pieces during our Inventory Reduction Sale, through January 31, 2027. Visit our showroom in Landrum, SC or book a visit.');
  assert.equal(JANUARY_COPY.finePrint, 'See showroom for details.');
  assert.match(JANUARY_ENDED_COPY.heading, /ended/i);
  assert.match(JANUARY_ENDED_COPY.body, /book a visit/i);
});

test('promo copy has no em dashes, en dashes, cart language, or Pennsylvania', () => {
  const blob = promoCopyBlob();
  const page = readFileSync(new URL('../src/pages/pages/january-sale.astro', import.meta.url), 'utf8');
  const boot = promoBootScript();
  assert.equal(/[—–]/.test(blob + page + boot), false);
  assert.equal(/approx/i.test(blob + page), false);
  assert.equal(/Pennsylvania/i.test(blob + page), false);
  assert.equal(/\bcart\b|\bcheckout\b/i.test(blob + page), false);
  assert.equal(/combin/i.test(JANUARY_COPY.body), false);
});

test('the boot script uses the same Eastern cutoffs and query override', () => {
  const boot = promoBootScript();
  assert.match(boot, /2027-01-01T00:00:00-05:00/);
  assert.match(boot, /2027-02-01T00:00:00-05:00/);
  assert.match(boot, /promo/);
  assert.match(boot, /data-promo/);
  assert.match(boot, /january-sale/);
});

test('layout, CSS, and Cloudflare middleware share the promo gate', () => {
  const base = readFileSync(new URL('../src/layouts/Base.astro', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../src/styles/promo.css', import.meta.url), 'utf8');
  const middleware = readFileSync(new URL('../functions/_middleware.js', import.meta.url), 'utf8');
  const sitemap = readFileSync(new URL('../src/pages/sitemap.astro', import.meta.url), 'utf8');
  assert.match(base, /promoBootScript/);
  assert.match(base, /data-promo=\{promoOn\}/);
  assert.match(base, /data-promo-show=\{phase\}/);
  assert.match(css, /\[data-promo-show\]/);
  assert.match(css, /html\[data-promo="january"\]/);
  assert.match(middleware, /HTMLRewriter/);
  assert.match(middleware, /saleRedirect/);
  assert.match(sitemap, /january-sale/);
  assert.equal(rewriteSitemap('<loc>/pages/december-sale</loc>', 'december'), '<loc>/pages/december-sale</loc>');
  assert.equal(rewriteSitemap('<loc>/pages/december-sale</loc>', 'january'), '<loc>/pages/january-sale</loc>');
});

test('holiday hours and holiday accents stay on their own modules', () => {
  const holiday = readFileSync(new URL('../src/data/holiday.mjs', import.meta.url), 'utf8');
  const hours = readFileSync(new URL('../src/data/store-hours.mjs', import.meta.url), 'utf8');
  assert.match(holiday, /HOLIDAY_ENDS_AT/);
  assert.match(hours, /America\/New_York/);
  assert.equal(holiday.includes('promoPhase'), false);
  assert.equal(hours.includes('january-sale'), false);
});
