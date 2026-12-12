import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { isProduction } from '../src/data/production-mode.mjs';
import { isLiveCalendarUrl } from '../src/data/calendar-url.mjs';
import { honeypotTripped, validate } from '../functions/_lib/validate.js';

test('production flag stays off unless explicitly set', () => {
  assert.equal(isProduction({}), false);
  assert.equal(isProduction({ PUBLIC_SITE_MODE: '' }), false);
  assert.equal(isProduction({ PUBLIC_SITE_MODE: 'demo' }), false);
  assert.equal(isProduction({ PUBLIC_ENABLE_LIVE_TAGS: 'false' }), false);
  assert.equal(isProduction({ PUBLIC_SITE_MODE: 'production' }), true);
  assert.equal(isProduction({ PUBLIC_SITE_MODE: ' Production ' }), true);
  assert.equal(isProduction({ PUBLIC_ENABLE_LIVE_TAGS: 'true' }), true);
  assert.equal(isProduction({ PUBLIC_ENABLE_LIVE_TAGS: 'TRUE' }), true);
});

test('calendar placeholders are not treated as live embeds', () => {
  assert.equal(isLiveCalendarUrl('https://calendar.google.com/calendar/appointments/schedules/SCHEDULE_ID_LEXI_WERTHEIM?gv=true'), false);
  assert.equal(isLiveCalendarUrl('https://calendar.app.google/rnWxmnkiUnAPbouN6'), false);
  assert.equal(isLiveCalendarUrl('https://calendar.google.com/calendar/appointments/schedules/AcZ1abc_def?gv=true'), true);
});

test('form validation and honeypot', () => {
  assert.equal(honeypotTripped({ company_website: '' }), false);
  assert.equal(honeypotTripped({ company_website: 'viagra' }), true);
  assert.equal(validate('contact', { email: 'not-an-email', message: 'Hello' }).ok, false);
  assert.equal(validate('contact', { email: 'pat@example.com', message: '   ' }).ok, false);
  const contact = validate('contact', { email: 'pat@example.com', name: 'Pat', message: 'Need a table', phone: '(864) 555-0100' });
  assert.equal(contact.ok, true);
  assert.equal(contact.value.formId, 'contact-us-page');
  const inquiry = validate('inquiry', { email: 'pat@example.com', message: 'Price?', product_title: 'Vienna Desk', product_handle: 'vienna-desk' });
  assert.equal(inquiry.ok, true);
  assert.equal(inquiry.value.formId, 'contact_form');
  assert.equal(inquiry.value.productHandle, 'vienna-desk');
  assert.equal(validate('newsletter', { email: 'pat@example.com' }).ok, true);
  assert.equal(validate('testimonial', { email: 'pat@example.com', message: 'Loved it', photo: 'notaurl' }).ok, false);
  assert.equal(validate('testimonial', { email: 'pat@example.com', message: 'Loved it', photo: 'https://example.com/a.jpg' }).ok, true);
});

test('redirect map sends ads and appointment URLs to the new site', () => {
  const text = readFileSync(new URL('../public/_redirects', import.meta.url), 'utf8');
  const rules = new Map();
  for (const line of text.split('\n')) {
    if (!line || line.startsWith('#')) continue;
    const [src, dest, code] = line.split(/\s+/);
    rules.set(src, { dest, code });
  }
  function check(src, dest) {
    const rule = rules.get(src);
    assert.ok(rule, `missing redirect ${src}`);
    assert.equal(rule.dest, dest, src);
    assert.equal(rule.code, '301');
    assert.equal(rule.dest.includes('?'), false, `${src} destination must not include a query`);
  }
  check('/products/appointment', '/pages/book');
  check('/collections/appointment', '/pages/book');
  check('/products/mbc-60-minute-cabinetry-appointment', '/pages/book#cabinetry');
  check('/products/60-minute-foothills-cabinetry-appointment', '/pages/book#cabinetry');
  check('/collections/bedroom', '/collections/amish-bedroom-furniture');
  check('/collections/living-room', '/collections/living-room-furniture');
  check('/collections/office', '/collections/amish-office-furniture');
  check('/pages/promotions', '/pages/21st-anniversary-sale');
  check('/collections/all', '/collections');
  check('/visit/appointment', '/pages/book');
  assert.equal([...rules.values()].some((r) => r.dest.includes('/visit/appointment')), false);
  assert.equal([...rules.values()].some((r) => r.dest.includes('?')), false);
  const dynamic = [...rules.keys()].filter((s) => s.includes(':') || s.includes('*')).length;
  assert.ok(dynamic < 100, `dynamic redirect count ${dynamic}`);
  assert.ok(rules.size < 2000, `static redirect count ${rules.size}`);
});
