import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { FAF_ADS, fafTrackAds } from '../src/data/google-ads.mjs';
import { trackingSlot } from '../src/data/tracking-html.mjs';

const BOOK = 'AW-17105196132/7CBtCK2VzcwdEOSostw_';
const LEAD = 'AW-17105196132/K1hjCKiWzcwdEOSostw_';
const CALL = 'AW-17105196132/kkXACKuWzcwdEOSostw_';

function host() {
  const calls = [];
  const scheduled = [];
  const location = { href: '' };
  return {
    calls,
    scheduled,
    location,
    FAF_ADS,
    gtag(type, name, params) { calls.push({ type, name, params }); },
    setTimeout(fn, ms) { scheduled.push({ fn, ms }); },
  };
}

test('each tracked event maps to its own Ads send_to', () => {
  assert.equal(FAF_ADS.id, 'AW-17105196132');
  const book = host();
  assert.equal(fafTrackAds('book_appointment_click', '/pages/book', book), false);
  assert.equal(book.calls.length, 1);
  assert.equal(book.calls[0].type, 'event');
  assert.equal(book.calls[0].name, 'conversion');
  assert.equal(book.calls[0].params.send_to, BOOK);
  assert.equal(book.calls[0].params.value, 0);
  assert.equal(book.calls[0].params.currency, 'USD');
  assert.equal(book.scheduled.length, 0);

  const lead = host();
  assert.equal(fafTrackAds('generate_lead', '', lead), false);
  assert.equal(lead.calls[0].params.send_to, LEAD);
  assert.equal('value' in lead.calls[0].params, false);

  const call = host();
  assert.equal(fafTrackAds('click_to_call', 'https://example.com/not-a-phone', call), false);
  assert.equal(call.calls[0].params.send_to, CALL);
  assert.equal(call.scheduled.length, 0);
});

test('other dataLayer events do not send an Ads conversion', () => {
  for (const event of ['directions_click', 'form_submit', 'text_us_click', 'podium_open', 'collection_filter', 'email_signup', 'testimonial']) {
    const page = host();
    assert.equal(fafTrackAds(event, 'tel:+18644572400', page), false, event);
    assert.equal(page.calls.length, 0, event);
    assert.equal(page.location.href, '', event);
  }
});

test('a tel conversion waits for event_callback and still dials if Ads is slow', () => {
  const page = host();
  const held = fafTrackAds('click_to_call', 'tel:+18644572400', page);
  assert.equal(held, true);
  assert.equal(page.calls.length, 1);
  assert.equal(page.calls[0].params.send_to, CALL);
  assert.equal(typeof page.calls[0].params.event_callback, 'function');
  assert.equal(page.scheduled.length, 1);
  assert.equal(page.scheduled[0].ms, 1000);
  assert.equal(page.location.href, '');
  page.calls[0].params.event_callback();
  assert.equal(page.location.href, 'tel:+18644572400');
  page.scheduled[0].fn();
  assert.equal(page.location.href, 'tel:+18644572400');
});

test('the timeout fallback dials once when event_callback never runs', () => {
  const page = host();
  fafTrackAds('click_to_call', 'tel:+18644572400', page);
  page.scheduled[0].fn();
  page.scheduled[0].fn();
  assert.equal(page.location.href, 'tel:+18644572400');
});

test('without gtag a tel link is not held', () => {
  const page = host();
  delete page.gtag;
  assert.equal(fafTrackAds('click_to_call', 'tel:+18644572400', page), false);
  assert.equal(page.scheduled.length, 0);
});

test('the gtag shim shares dataLayer and does not push a second GTM event', () => {
  const dataLayer = [];
  function gtag() { dataLayer.push(arguments); }
  dataLayer.push({ event: 'click_to_call', cta_location: 'header' });
  const page = host();
  page.gtag = gtag;
  fafTrackAds('click_to_call', 'tel:+18644572400', page);
  const gtmEvents = dataLayer.filter((entry) => entry && entry.event === 'click_to_call');
  assert.equal(gtmEvents.length, 1);
  const conversions = dataLayer.filter((entry) => entry && entry[0] === 'event' && entry[1] === 'conversion');
  assert.equal(conversions.length, 1);
  assert.equal(conversions[0][2].send_to, CALL);
  assert.equal(dataLayer.some((entry) => entry && entry.event === 'gtm.js'), false);
});

const TAGS = {
  gtm: 'GTM-K29PP6G',
  lptm: 'e8b6f8',
  ga4: 'G-ETJNE4J4YG',
  ga4Site: 'G-HKCHYPDBEJ',
  metaPixel: '773532643673688',
  nexstar: 'foothillsamishfurniture_vfhwumqwmvvsvda9',
  omnisend: '65283f058530cf73f8d2ec72',
  ads: 'AW-17105196132',
};

function page(production, path = '/') {
  return ['head-lptm', 'head-omni', 'body-start', 'body-end']
    .map((slot) => trackingSlot(slot, { production, tags: TAGS, path }))
    .join('\n');
}

test('the live-tags flag gates the Google tag and leaves the older tags in place', () => {
  const tagsSrc = readFileSync(new URL('../src/data/tags.ts', import.meta.url), 'utf8');
  for (const id of ['GTM-K29PP6G', 'e8b6f8', 'G-ETJNE4J4YG', 'G-HKCHYPDBEJ', '773532643673688', 'foothillsamishfurniture_vfhwumqwmvvsvda9', '65283f058530cf73f8d2ec72']) {
    assert.equal(tagsSrc.includes(id), true, id);
  }
  assert.equal(tagsSrc.includes('AW-10948671743'), false);

  const off = page(false);
  for (const blocked of ['AW-17105196132', 'gtag/js', 'function gtag', 'googletagmanager.com', 'GTM-K29PP6G', 'ftlaunchpad.ai', 'fbevents.js', 'facebook.com/tr', 'brandcdn.com', 'omnisnippet1.com', 'fafTrackAds', '65283f058530cf73f8d2ec72', 'e8b6f8']) {
    assert.equal(off.includes(blocked), false, blocked);
  }
  assert.match(off, /window\.dataLayer=window\.dataLayer\|\|\[\]/);
  assert.match(off, /lptm\.js \(GA4 via Launchpad\) is off/);
  assert.match(off, /Omnisend is off/);
  assert.match(off, /GTM noscript and Meta noscript pixel are off/);

  const on = page(true);
  assert.match(on, /lptm\.js\?id=e8b6f8/);
  assert.match(on, /65283f058530cf73f8d2ec72/);
  assert.match(on, /ns\.html\?id=GTM-K29PP6G/);
  assert.match(on, /facebook\.com\/tr\?id=773532643673688/);
  assert.match(on, /fbevents\.js/);
  assert.match(on, /fbq\("init","773532643673688"\)/);
  assert.match(on, /foothillsamishfurniture_vfhwumqwmvvsvda9\/NEXSTAR\.js/);
  assert.equal(on.split('event:"gtm.js"').length - 1, 1);
  assert.equal(on.split('googletagmanager.com/gtm.js').length - 1, 1);
  assert.equal(on.includes('AW-10948671743'), false);
  assert.equal(on.includes('gtag/js?id=G-ETJNE4J4YG'), false);
  assert.equal(on.includes('gtag/js?id=G-HKCHYPDBEJ'), false, 'GA4 must not load a second gtag.js');
  assert.equal(on.split('googletagmanager.com/gtag/js').length - 1, 1);
  const head = trackingSlot('head-lptm', { production: true, tags: TAGS, path: '/' });
  assert.match(head, /gtag\('config', 'G-HKCHYPDBEJ'\)/);
  assert.equal(head.includes('gtag/js?id='), false, 'the head configures GA4 and does not request gtag.js');
  assert.match(on, /7CBtCK2VzcwdEOSostw_/);
  assert.match(on, /K1hjCKiWzcwdEOSostw_/);
  assert.match(on, /kkXACKuWzcwdEOSostw_/);

  const end = trackingSlot('body-end', { production: true, tags: TAGS, path: '/' });
  const shim = end.indexOf('function gtag(){dataLayer.push(arguments);}');
  const load = end.indexOf('addEventListener("load"');
  const loader = end.indexOf('function loadTags()');
  const src = end.indexOf('https://www.googletagmanager.com/gtag/js?id=AW-17105196132');
  assert.ok(shim !== -1 && shim < load, 'gtag shim is defined before the load listener');
  assert.ok(loader !== -1 && src > loader, 'gtag.js is requested from the delayed loader');
  assert.match(end, /window\.addEventListener\("load", armIdle\)/, 'the delayed loader is armed after window load');
  assert.match(end, /gtag\('config', 'AW-17105196132'\)/);
  assert.match(end, /faf-omni-seen/);
  const search = trackingSlot('body-end', { production: true, tags: TAGS, path: '/search' });
  assert.equal(search.includes('faf-omni-seen'), false);

  const tracking = readFileSync(new URL('../src/components/Tracking.astro', import.meta.url), 'utf8');
  assert.match(tracking, /trackingSlot/);
});

test('site handlers fire Ads from the existing events without a second dataLayer push', () => {
  const site = readFileSync(new URL('../public/site.js', import.meta.url), 'utf8');
  const clickAt = site.indexOf('/* 3. Tracking:');
  const clickEnd = site.indexOf('/* 4. Podium');
  assert.ok(clickAt !== -1 && clickEnd > clickAt);
  const click = site.slice(clickAt, clickEnd);
  assert.match(click, /dataLayer\.push\(\{/);
  assert.match(click, /fafTrackAds\(trackEvent, el\.href \|\| ""\)/);
  assert.match(click, /if \(typeof window\.fafTrackAds === "function" && window\.fafTrackAds\(trackEvent, el\.href \|\| ""\)\) ev\.preventDefault\(\)/);
  assert.equal(click.split('dataLayer.push').length - 1, 1);

  const leadIf = site.indexOf('if (kind === "contact_page" || kind === "product_inquiry")');
  const okReturn = site.indexOf('if (!out.res.ok || !out.body.ok)');
  assert.ok(okReturn !== -1 && leadIf > okReturn);
  const lead = site.slice(leadIf, leadIf + 500);
  assert.match(lead, /event: "generate_lead"/);
  assert.match(lead, /fafTrackAds\("generate_lead", ""\)/);
  assert.equal(site.split('fafTrackAds("generate_lead"').length - 1, 1);
  assert.equal(site.includes('fafTrackAds("form_submit"'), false);
  assert.equal(site.includes('fafTrackAds("email_signup"'), false);
  assert.equal(site.includes('fafTrackAds("testimonial"'), false);
});

test('the installed fafTrackAds source is the same function', () => {
  const end = trackingSlot('body-end', { production: true, tags: TAGS, path: '/' });
  const marker = 'window.fafTrackAds=';
  const start = end.indexOf(marker);
  assert.ok(start !== -1);
  const src = end.slice(start + marker.length, end.indexOf(';\n(function () {', start));
  const fn = new Function(`return (${src})`)();
  const page = host();
  assert.equal(fn('book_appointment_click', '/pages/book', page), false);
  assert.equal(page.calls[0].params.send_to, BOOK);
  assert.equal(page.calls[0].params.value, 0);
  assert.equal(page.calls[0].params.currency, 'USD');
});
