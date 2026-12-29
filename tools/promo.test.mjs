import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import {
  DECEMBER_ANNOUNCE,
  DECEMBER_ENDS_AT,
  ENDED_ANNOUNCE,
  JANUARY_ANNOUNCE,
  JANUARY_COPY,
  JANUARY_ENDED_COPY,
  JANUARY_ENDS_AT,
  announceFor,
  promoBootScript,
  promoState,
} from '../src/data/promo.mjs';
import { onRequest } from '../functions/_middleware.js';

/**
 * Seam: promoState(now, search), the public date and query check that
 * decides the announcement bar, sale pages, and Cloudflare URL gate.
 * Catches: December still showing after midnight Eastern on January 1, 2027,
 * January still showing after midnight Eastern on February 1, 2027,
 * and a broken ?promo= preview override.
 * Misses: visual wrapping, which screenshots cover.
 */

test('December promo stays on through the last second of December 31, 2026 Eastern', () => {
  assert.equal(DECEMBER_ENDS_AT, '2027-01-01T00:00:00-05:00');
  assert.equal(promoState(new Date('2026-12-31T19:00:00-05:00')), 'december');
  assert.equal(promoState(new Date('2026-12-31T23:59:59-05:00')), 'december');
  assert.deepEqual(announceFor('december'), DECEMBER_ANNOUNCE);
  assert.equal(DECEMBER_ANNOUNCE.label, 'December Sale: 20% off storewide. Through December 31.');
  assert.equal(DECEMBER_ANNOUNCE.short, 'December Sale: 20% off');
  assert.equal(DECEMBER_ANNOUNCE.href, '/pages/december-sale');
});

test('January promo starts at midnight Eastern on January 1, 2027', () => {
  assert.equal(promoState(new Date('2027-01-01T00:00:00-05:00')), 'january');
  assert.equal(promoState(new Date('2027-01-01T00:00:01-05:00')), 'january');
  assert.equal(promoState(new Date('2027-01-31T23:59:59-05:00')), 'january');
  assert.deepEqual(announceFor('january'), JANUARY_ANNOUNCE);
  assert.equal(JANUARY_ANNOUNCE.label, 'January: Buy more, save more. Plus 30% to 50% off select pieces.');
  assert.equal(JANUARY_ANNOUNCE.short, 'January: Buy more, save more');
  assert.equal(JANUARY_ANNOUNCE.href, '/pages/january-sale');
  assert.equal(JANUARY_COPY.heading, 'New year, bigger savings.');
  assert.match(JANUARY_COPY.body, /Visit our showroom in Landrum, SC or book a visit/);
  assert.equal(JANUARY_COPY.fine, 'See showroom for details.');
});

test('neutral banner starts at midnight Eastern on February 1, 2027', () => {
  assert.equal(JANUARY_ENDS_AT, '2027-02-01T00:00:00-05:00');
  assert.equal(promoState(new Date('2027-02-01T00:00:00-05:00')), 'ended');
  assert.equal(promoState(new Date('2027-02-01T00:00:01-05:00')), 'ended');
  assert.deepEqual(announceFor('ended'), ENDED_ANNOUNCE);
  assert.equal(ENDED_ANNOUNCE.label, 'Landrum showroom: Monday to Saturday, 10 a.m. to 5 p.m. Book a visit');
  assert.equal(ENDED_ANNOUNCE.short, 'Book a showroom visit');
  assert.equal(ENDED_ANNOUNCE.href, '/pages/book');
  assert.equal(JANUARY_ENDED_COPY.heading, 'This promotion has ended.');
});

test('query promo override forces a state without changing the date cutoffs', () => {
  const during = new Date('2026-12-31T19:00:00-05:00');
  assert.equal(promoState(during, '?promo=january'), 'january');
  assert.equal(promoState(during, 'promo=ended'), 'ended');
  assert.equal(promoState(new Date('2027-01-01T00:00:00-05:00'), '?promo=december'), 'december');
  assert.equal(promoState(during, '?utm_source=email'), 'december');
  assert.equal(promoState(during, '?promo=yes'), 'december');
});

test('the boot script uses the same Eastern cutoffs, query override, and sale redirects', () => {
  const boot = promoBootScript('/foothills-demo');
  assert.match(boot, /2027-01-01T00:00:00-05:00/);
  assert.match(boot, /2027-02-01T00:00:00-05:00/);
  assert.match(boot, /promo/);
  assert.match(boot, /data-promo/);
  assert.match(boot, /\/pages\/january-sale/);
  assert.match(boot, /\/pages\/december-sale/);
  assert.match(boot, /\/foothills-demo/);
  assert.equal(/[—–]/.test(boot), false);
});

test('January and fallback copy has no em or en dashes and invents no discount tiers', () => {
  const blobs = [
    JANUARY_ANNOUNCE.label,
    JANUARY_ANNOUNCE.short,
    JANUARY_COPY.heading,
    JANUARY_COPY.body,
    JANUARY_COPY.fine,
    JANUARY_COPY.description,
    JANUARY_ENDED_COPY.heading,
    JANUARY_ENDED_COPY.body,
    ENDED_ANNOUNCE.label,
    ENDED_ANNOUNCE.short,
    readFileSync(new URL('../src/pages/pages/january-sale.astro', import.meta.url), 'utf8'),
  ].join('\n');
  assert.equal(/[—–]/.test(blobs), false);
  assert.equal(/approx/i.test(blobs), false);
  assert.equal(/Pennsylvania/i.test(blobs), false);
  assert.equal(/\bcart\b|\bcheckout\b/i.test(blobs), false);
  assert.equal(/combin(e|ed|ing)/i.test(blobs), false);
  assert.equal(/tier/i.test(blobs), false);
});

test('Cloudflare sale gate uses the same cutoffs and keeps January hidden in December', async () => {
  const middleware = readFileSync(new URL('../functions/_middleware.js', import.meta.url), 'utf8');
  assert.match(middleware, /2027-01-01T00:00:00-05:00/);
  assert.match(middleware, /2027-02-01T00:00:00-05:00/);

  const next = async () => new Response('ok', { status: 200 });
  const januaryNow = await onRequest({
    request: new Request('https://foothillsamishfurniture.com/pages/january-sale'),
    next,
  });
  if (promoState(new Date()) === 'december') {
    assert.equal(januaryNow.status, 302);
    assert.equal(new URL(januaryNow.headers.get('location')).pathname, '/pages/december-sale');
  }

  const previewJanuary = await onRequest({
    request: new Request('https://foothillsamishfurniture.com/pages/january-sale?promo=january'),
    next,
  });
  assert.equal(previewJanuary.status, 200);

  const previewDecemberAfter = await onRequest({
    request: new Request('https://foothillsamishfurniture.com/pages/december-sale?promo=january'),
    next,
  });
  assert.equal(previewDecemberAfter.status, 302);
  assert.equal(new URL(previewDecemberAfter.headers.get('location')).pathname, '/pages/january-sale');
  assert.equal(new URL(previewDecemberAfter.headers.get('location')).searchParams.get('promo'), 'january');

  const previewEnded = await onRequest({
    request: new Request('https://foothillsamishfurniture.com/pages/21st-anniversary-sale?promo=ended'),
    next,
  });
  assert.equal(previewEnded.status, 302);
  assert.equal(new URL(previewEnded.headers.get('location')).pathname, '/pages/january-sale');
});
