import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync, readFileSync } from 'node:fs';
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
import { pageTitle } from '../src/data/seo.mjs';
import {
  DECEMBER_ENDS_AT as CF_DECEMBER_ENDS_AT,
  JANUARY_ENDS_AT as CF_JANUARY_ENDS_AT,
  januaryTitle,
  promoPhase as cfPromoPhase,
  rewriteSitemap,
  saleRedirect as cfSaleRedirect,
} from '../functions/_lib/promo.js';
import { handleSaleRequest, handleSitemapRequest, rewriteJanuaryHtmlString } from '../functions/_lib/promo-route.js';

/**
 * Seam: promoPhase(now, search, hostname), saleRedirect, route Functions,
 * and the boot script that decide the December, January, and neutral states.
 * Catches: December still showing after midnight Eastern on January 1,
 * January still showing after midnight Eastern on February 1, a December
 * deploy that already advertises January, production ?promo=december
 * bringing back an expired sale, and a sitewide Function on every request.
 * Misses: visual wrapping, which screenshots cover.
 */

const PREVIEW = 'preview.foothills-site.pages.dev';
const PRODUCTION = 'foothillsamishfurniture.com';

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
  assert.equal(cfSaleRedirect('/pages/promotions', 'january'), '/pages/january-sale');
  assert.equal(cfSaleRedirect('/pages/21st-anniversary-sale', 'january'), '/pages/january-sale');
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

test('query promo overrides stay on preview hosts and cannot revive an expired sale on production', () => {
  const december = new Date('2026-12-31T20:00:00-05:00');
  const january = new Date('2027-01-15T12:00:00-05:00');
  const february = new Date('2027-02-01T00:00:00-05:00');
  assert.equal(promoPhase(december, '?promo=january', PREVIEW), 'january');
  assert.equal(promoPhase(january, '?promo=december', PREVIEW), 'december');
  assert.equal(promoPhase(january, 'promo=neutral', PREVIEW), 'neutral');
  assert.equal(promoPhase(december, '?promo=yes', PREVIEW), 'december');
  assert.equal(saleRedirect('/pages/january-sale', 'december', '?promo=january', PREVIEW), null);
  assert.equal(promoPhase(january, '?promo=december', PRODUCTION), 'january');
  assert.equal(promoPhase(february, '?promo=january', PRODUCTION), 'neutral');
  assert.equal(promoPhase(february, '?promo=december', 'www.foothillsamishfurniture.com'), 'neutral');
  assert.equal(cfPromoPhase(january, '?promo=december', PRODUCTION), 'january');
  assert.equal(saleRedirect('/pages/december-sale', 'january', '?promo=december', PRODUCTION), '/pages/january-sale');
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
  assert.equal(pageTitle(JANUARY_COPY.title), 'January sale: buy more, save more | Foothills');
  assert.equal(pageTitle(JANUARY_ENDED_COPY.title), 'January promotion ended | Foothills Amish Furniture');
  assert.equal(januaryTitle('january'), pageTitle(JANUARY_COPY.title));
  assert.equal(januaryTitle('neutral'), pageTitle(JANUARY_ENDED_COPY.title));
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

test('the boot script uses the same Eastern cutoffs and ignores production query overrides', () => {
  const boot = promoBootScript();
  assert.match(boot, /2027-01-01T00:00:00-05:00/);
  assert.match(boot, /2027-02-01T00:00:00-05:00/);
  assert.match(boot, /promo/);
  assert.match(boot, /data-promo/);
  assert.match(boot, /january-sale/);
  assert.match(boot, /foothillsamishfurniture\.com/);
  assert.match(boot, /January sale: buy more, save more \| Foothills/);
});

test('promo Functions stay on sale routes and sitemap, and /api stays included', () => {
  const base = readFileSync(new URL('../src/layouts/Base.astro', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../src/styles/promo.css', import.meta.url), 'utf8');
  const sitemap = readFileSync(new URL('../src/pages/sitemap.astro', import.meta.url), 'utf8');
  const routes = JSON.parse(readFileSync(new URL('../public/_routes.json', import.meta.url), 'utf8'));
  const redirects = readFileSync(new URL('../public/_redirects', import.meta.url), 'utf8');
  assert.match(base, /promoBootScript/);
  assert.match(base, /data-promo=\{promoOn\}/);
  assert.match(base, /data-promo-show=\{phase\}/);
  assert.match(css, /\[data-promo-show\]/);
  assert.match(css, /html\[data-promo="january"\]/);
  assert.equal(existsSync(new URL('../functions/_middleware.js', import.meta.url)), false);
  assert.equal(existsSync(new URL('../functions/pages/december-sale.js', import.meta.url)), true);
  assert.equal(existsSync(new URL('../functions/pages/january-sale.js', import.meta.url)), true);
  assert.equal(existsSync(new URL('../functions/pages/promotions.js', import.meta.url)), true);
  assert.equal(existsSync(new URL('../functions/pages/21st-anniversary-sale.js', import.meta.url)), true);
  assert.equal(existsSync(new URL('../functions/sitemap.xml.js', import.meta.url)), true);
  assert.equal(routes.include.includes('/*'), false);
  assert.equal(routes.include.includes('/api/*'), true);
  assert.equal(routes.include.includes('/pages/january-sale'), true);
  assert.equal(routes.include.includes('/sitemap.xml'), true);
  assert.match(sitemap, /january-sale/);
  assert.match(redirects, /\/pages\/promotions\s+\/pages\/december-sale\s+301/);
  assert.match(redirects, /\/pages\/21st-anniversary-sale\s+\/pages\/december-sale\s+301/);
  assert.equal(rewriteSitemap('<loc>/pages/december-sale</loc>', 'december'), '<loc>/pages/december-sale</loc>');
  assert.equal(rewriteSitemap('<loc>/pages/december-sale</loc>', 'january'), '<loc>/pages/january-sale</loc>');
  assert.equal(
    rewriteSitemap('<url><loc>https://foothillsamishfurniture.com/pages/december-sale</loc></url><url><loc>https://foothillsamishfurniture.com/</loc></url>', 'neutral'),
    '<url><loc>https://foothillsamishfurniture.com/</loc></url>',
  );
});

test('sale route Functions fail open and keep query strings on redirects', async () => {
  const decemberNow = new Date('2026-12-31T20:00:00-05:00');
  const januaryNow = new Date('2027-01-15T12:00:00-05:00');
  const februaryNow = new Date('2027-02-01T00:00:00-05:00');
  const januaryHtml = `<!doctype html><html data-promo="december" data-robots="index,follow"><head><title>January sale: buy more, save more | Foothills</title><meta name="description" content="${JANUARY_COPY.description}"><meta name="robots" content="noindex,nofollow"><meta property="og:title" content="January sale: buy more, save more | Foothills"><meta property="og:description" content="${JANUARY_COPY.description}"><meta name="twitter:title" content="January sale: buy more, save more | Foothills"><meta name="twitter:description" content="${JANUARY_COPY.description}"></head><body><div data-promo-show="january">January copy</div></body></html>`;
  const nextHtml = async () => new Response(januaryHtml, { headers: { 'content-type': 'text/html; charset=utf-8' } });

  const december = await handleSaleRequest({
    request: new Request('https://foothillsamishfurniture.com/pages/january-sale'),
    next: nextHtml,
    now: decemberNow,
  });
  assert.equal(december.status, 302);
  assert.equal(new URL(december.headers.get('location')).pathname, '/pages/december-sale');

  const januaryStay = await handleSaleRequest({
    request: new Request('https://foothillsamishfurniture.com/pages/january-sale'),
    next: nextHtml,
    now: januaryNow,
  });
  assert.equal(januaryStay.status, 200);
  const januaryStayHtml = await januaryStay.text();
  assert.match(januaryStayHtml, /data-promo="january"/);

  const preview = await handleSaleRequest({
    request: new Request(`https://${PREVIEW}/pages/january-sale?promo=january`),
    next: nextHtml,
    now: decemberNow,
  });
  assert.equal(preview.status, 200);
  const previewHtml = await preview.text();
  assert.match(previewHtml, /data-promo="january"/);
  assert.match(previewHtml, /name="robots" content="index,follow"/);
  assert.match(previewHtml, /<title>January sale: buy more, save more \| Foothills<\/title>/);

  const decemberProduction = await handleSaleRequest({
    request: new Request('https://foothillsamishfurniture.com/pages/december-sale?promo=december&utm_source=ads'),
    next: nextHtml,
    now: decemberNow,
  });
  assert.equal(decemberProduction.status, 200);

  const productionOverride = await handleSaleRequest({
    request: new Request('https://foothillsamishfurniture.com/pages/december-sale?promo=december&utm_source=ads'),
    next: nextHtml,
    now: januaryNow,
  });
  assert.equal(productionOverride.status, 302);
  const location = new URL(productionOverride.headers.get('location'));
  assert.equal(location.pathname, '/pages/january-sale');
  assert.equal(location.searchParams.get('utm_source'), 'ads');
  assert.equal(location.searchParams.get('promo'), 'december');

  const failed = await handleSaleRequest({
    request: new Request(`https://${PREVIEW}/pages/january-sale?promo=january`),
    next: async () => {
      throw new Error('asset failed');
    },
    now: decemberNow,
  });
  assert.equal(failed.status, 503);

  const rewritten = rewriteJanuaryHtmlString(januaryHtml, 'january');
  assert.match(rewritten, /data-promo="january"/);
  assert.match(rewritten, /name="robots" content="index,follow"/);
  assert.match(rewritten, /<title>January sale: buy more, save more \| Foothills<\/title>/);

  const recoveredDecember = await handleSaleRequest({
    request: new Request('https://foothillsamishfurniture.com/pages/promotions'),
    next: async () => {
      throw new Error('asset failed');
    },
    now: decemberNow,
  });
  assert.equal(recoveredDecember.status, 302);
  assert.equal(new URL(recoveredDecember.headers.get('location')).pathname, '/pages/december-sale');

  const recoveredJanuary = await handleSaleRequest({
    request: new Request('https://foothillsamishfurniture.com/pages/promotions'),
    next: async () => {
      throw new Error('asset failed');
    },
    now: januaryNow,
  });
  assert.equal(recoveredJanuary.status, 302);
  assert.equal(new URL(recoveredJanuary.headers.get('location')).pathname, '/pages/january-sale');

  const sitemapXml = '<urlset><url><loc>https://foothillsamishfurniture.com/pages/december-sale</loc></url></urlset>';
  const sitemapNext = async () => new Response(sitemapXml, { headers: { 'content-type': 'application/xml' } });
  const sitemapDecember = await handleSitemapRequest({
    request: new Request('https://foothillsamishfurniture.com/sitemap.xml'),
    next: sitemapNext,
    now: decemberNow,
  });
  assert.match(await sitemapDecember.text(), /december-sale/);
  const sitemapJanuary = await handleSitemapRequest({
    request: new Request('https://foothillsamishfurniture.com/sitemap.xml'),
    next: sitemapNext,
    now: januaryNow,
  });
  assert.match(await sitemapJanuary.text(), /january-sale/);
  const sitemapFebruary = await handleSitemapRequest({
    request: new Request('https://foothillsamishfurniture.com/sitemap.xml'),
    next: sitemapNext,
    now: februaryNow,
  });
  const februaryXml = await sitemapFebruary.text();
  assert.equal(februaryXml.includes('december-sale') || februaryXml.includes('january-sale'), false);
});

test('holiday hours and holiday accents stay on their own modules', () => {
  const holiday = readFileSync(new URL('../src/data/holiday.mjs', import.meta.url), 'utf8');
  const hours = readFileSync(new URL('../src/data/store-hours.mjs', import.meta.url), 'utf8');
  assert.match(holiday, /HOLIDAY_ENDS_AT/);
  assert.match(hours, /America\/New_York/);
  assert.equal(holiday.includes('promoPhase'), false);
  assert.equal(hours.includes('january-sale'), false);
});
