import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ANALYTICS_EVENTS,
  durationBucket,
  entrySource,
  forwardLegacyEvent,
  renderFailureReason,
  sanitizeParams,
  trackEvent,
} from '../src/data/analytics.mjs';

function fakeHost() {
  const calls = [];
  return { calls, gtag: (...args) => calls.push(args) };
}

test('trackEvent sends a gtag event with sanitized params', () => {
  const host = fakeHost();
  assert.equal(trackEvent('wood_selected', { wood: 'cherry', stain: 'michaels', is_two_tone: false }, host), true);
  assert.deepEqual(host.calls, [['event', 'wood_selected', { wood: 'cherry', stain: 'michaels', is_two_tone: false }]]);
});

test('trackEvent is a safe no-op when gtag is missing or throws', () => {
  assert.equal(trackEvent('visualizer_open', { entry_source: 'direct' }, {}), false);
  assert.equal(trackEvent('visualizer_open', {}, { gtag: 'nope' }), false);
  assert.equal(trackEvent('visualizer_open', {}, undefined), false);
  assert.equal(trackEvent('visualizer_open', {}, { gtag: () => { throw new Error('blocked'); } }), false);
});

test('trackEvent refuses names that are not registered events', () => {
  const host = fakeHost();
  assert.equal(trackEvent('Bad Name', {}, host), false);
  assert.equal(trackEvent('', {}, host), false);
  assert.equal(host.calls.length, 0);
});

test('the PII guard drops personal keys, emails, phones, photo data, and free text', () => {
  const clean = sanitizeParams({
    name: 'Jane Doe',
    email: 'jane@example.com',
    phone: '864-457-2400',
    note: 'please call me',
    message: 'hello',
    image: 'data:image/jpeg;base64,AAAA',
    product_slug: 'xavier-trestle-table',
    wood: 'jane@example.com',
    stain: '8644572400',
    entry_source: 'data:image/png;base64,AAAA',
    reason: 'x'.repeat(101),
    category: { nested: true },
  });
  assert.deepEqual(clean, { product_slug: 'xavier-trestle-table' });
});

test('sanitizeParams keeps only allow-listed params and short scalar values', () => {
  assert.deepEqual(
    sanitizeParams({ top_finish: 'white-paint', base_finish: 'cherry', image_index: 2, unknown_key: 'x', wood: null }),
    { top_finish: 'white-paint', base_finish: 'cherry', image_index: 2 },
  );
  assert.deepEqual(sanitizeParams(null), {});
});

test('duration buckets split render times', () => {
  assert.equal(durationBucket(4000), 'under_15s');
  assert.equal(durationBucket(15000), '15_30s');
  assert.equal(durationBucket(29999), '15_30s');
  assert.equal(durationBucket(30000), '30_45s');
  assert.equal(durationBucket(45000), '45_60s');
  assert.equal(durationBucket(61000), 'over_60s');
  assert.equal(durationBucket(NaN), 'unknown');
});

test('entry source names where the visualizer was opened from', () => {
  const origin = 'https://foothillsamishfurniture.com';
  assert.equal(entrySource({ search: '?product=xavier-trestle-table', referrer: '', origin }), 'product_page');
  assert.equal(entrySource({ search: '', referrer: `${origin}/products/xavier-trestle-table`, origin }), 'product_page');
  assert.equal(entrySource({ search: '', referrer: `${origin}/`, origin }), 'home');
  assert.equal(entrySource({ search: '', referrer: `${origin}/collections/dining-tables`, origin }), 'collection');
  assert.equal(entrySource({ search: '', referrer: 'https://www.google.com/', origin }), 'external');
  assert.equal(entrySource({ search: '', referrer: '', origin }), 'direct');
  assert.equal(entrySource({ search: '?utm_source=omnisend&utm_medium=email', referrer: '', origin }), 'campaign');
});

test('render failure reasons are short codes, never server messages', () => {
  assert.equal(renderFailureReason({ status: 429, needsLead: true }), 'needs_lead');
  assert.equal(renderFailureReason({ status: 429, code: 'daily_cap' }), 'daily_cap');
  assert.equal(renderFailureReason({ status: 429 }), 'rate_limited');
  assert.equal(renderFailureReason({ timedOut: true }), 'timeout');
  assert.equal(renderFailureReason({ aborted: true }), 'cancelled');
  assert.equal(renderFailureReason({ status: 400, error: 'Please upload a photo of the room where the table will go.' }), 'http_400');
  assert.equal(renderFailureReason({ status: 502 }), 'http_502');
  assert.equal(renderFailureReason({ network: true }), 'network');
});

test('legacy dataLayer events are forwarded to GA4 without link URLs or free text', () => {
  const host = fakeHost();
  assert.equal(forwardLegacyEvent({ event: 'click_to_call', cta_location: 'pdp', store_location: 'landrum', link_url: 'tel:+18644572400', product_handle: 'xavier-trestle-table' }, host), true);
  assert.equal(forwardLegacyEvent({ event: 'generate_lead', form_id: 'inquiry', form_name: 'product_inquiry', product_handle: 'xavier-trestle-table' }, host), true);
  assert.equal(forwardLegacyEvent({ event: 'collection_filter', filters: 'q=jane%40example.com', results: 3 }, host), true);
  assert.equal(forwardLegacyEvent({ event: 'gtm.click' }, host), false);
  assert.equal(forwardLegacyEvent(['event', 'x'], host), false);
  assert.deepEqual(host.calls, [
    ['event', 'click_to_call', { cta_location: 'pdp', store_location: 'landrum', product_handle: 'xavier-trestle-table' }],
    ['event', 'generate_lead', { form_id: 'inquiry', form_name: 'product_inquiry', product_handle: 'xavier-trestle-table' }],
    ['event', 'collection_filter', { results: 3 }],
  ]);
});

test('every visualizer event in the tracking plan is registered', () => {
  for (const name of [
    'visualizer_open', 'room_photo_added', 'product_selected', 'wood_selected', 'two_tone_selected',
    'render_started', 'render_succeeded', 'render_failed', 'preview_limit_reached', 'compare_slider_used',
    'show_original_toggled', 'unlock_form_submitted', 'hires_requested', 'visualizer_book_visit',
    'visualizer_call', 'visualizer_text', 'product_image_view',
  ]) assert.ok(ANALYTICS_EVENTS.includes(name), name);
});

test('the two-tone hook sends two_tone_selected with top and base finishes', async () => {
  const { trackTwoToneSelected } = await import('../src/data/analytics.mjs');
  const host = fakeHost();
  assert.equal(trackTwoToneSelected({ top: 'hickory-natural', base: 'white-paint', productSlug: 'carlisle-round-dining-table' }, host), true);
  assert.deepEqual(host.calls, [['event', 'two_tone_selected', {
    top_finish: 'hickory-natural', base_finish: 'white-paint', product_slug: 'carlisle-round-dining-table', is_two_tone: true,
  }]]);
  assert.equal(trackTwoToneSelected({ top: 'oak', base: 'jane@example.com' }, host), true);
  assert.deepEqual(host.calls[1][2], { top_finish: 'oak', is_two_tone: true });
});
