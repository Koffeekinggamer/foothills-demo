import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { trackingSlot } from '../src/data/tracking-html.mjs';

const TAGS = {
  gtm: 'GTM-K29PP6G',
  lptm: 'e8b6f8',
  ga4Site: 'G-HKCHYPDBEJ',
  metaPixel: '773532643673688',
  nexstar: 'foothillsamishfurniture_vfhwumqwmvvsvda9',
  omnisend: '65283f058530cf73f8d2ec72',
  ads: 'AW-17105196132',
};

test('production tags are not requested in the head, and the delayed loader still loads every one', () => {
  const head = ['head-lptm', 'head-omni'].map((slot) => trackingSlot(slot, { production: true, tags: TAGS, path: '/' })).join('\n');
  assert.equal(/<script[^>]+src="https:\/\/ftlaunchpad\.ai/.test(head), false, 'lptm.js is not an eager head script');
  assert.equal(/<script[^>]+src="https:\/\/omnisnippet1\.com/.test(head), false, 'Omnisend launcher is not an eager head script');
  assert.match(head, /omnisend\.push\(\["brandID","65283f058530cf73f8d2ec72"\]\)/);

  const end = trackingSlot('body-end', { production: true, tags: TAGS, path: '/' });
  for (const needle of [
    'https://ftlaunchpad.ai/lptm.js?id=e8b6f8',
    'https://omnisnippet1.com/inshop/launcher-v2.js',
    'googletagmanager.com/gtm.js?id=',
    '"GTM-K29PP6G"',
    'https://connect.facebook.net/en_US/fbevents.js',
    'fbq("track","PageView")',
    'https://tag.brandcdn.com/autoscript/foothillsamishfurniture_vfhwumqwmvvsvda9/NEXSTAR.js',
    'https://www.googletagmanager.com/gtag/js?id=AW-17105196132',
  ]) {
    assert.equal(end.includes(needle), true, needle);
  }
  // Every vendor script sits inside loadTags, which runs on first interaction or on idle after load.
  const start = end.indexOf('function loadTags()');
  const stop = end.indexOf('events.forEach(function (e) { window.addEventListener');
  assert.ok(start !== -1 && stop > start);
  const body = end.slice(start, stop);
  for (const needle of ['ftlaunchpad.ai', 'launcher-v2.js', 'gtm.js?id=', 'fbevents.js', 'NEXSTAR.js', 'gtag/js?id=AW-17105196132']) {
    assert.equal(body.includes(needle), true, needle + ' loads from loadTags');
  }
  assert.match(end, /"pointerdown", "keydown", "touchstart", "scroll"/);
  assert.match(end, /window\.addEventListener\("load", armIdle\)/);
  assert.match(end, /requestIdleCallback\(loadTags/);
  assert.match(end, /window\.addEventListener\("pagehide", loadTags\)/);
  // Runs once.
  assert.match(end, /if \(loaded\) return;/);
});

test('catalog images get a long immutable cache header', () => {
  const headers = readFileSync(new URL('../public/_headers', import.meta.url), 'utf8');
  assert.match(headers, /\/catalog\/\*\n\s+Cache-Control: public, max-age=31536000, immutable/);
  assert.match(headers, /\/_assets\/\*\n\s+Cache-Control: public, max-age=31536000, immutable/);
});
