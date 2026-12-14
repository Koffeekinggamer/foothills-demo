import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { isProduction } from '../src/data/production-mode.mjs';
import { isLiveCalendarUrl } from '../src/data/calendar-url.mjs';
import { honeypotTripped, photoFileError, photoFromBase64, validate } from '../functions/_lib/validate.js';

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
  assert.equal(validate('testimonial', { email: 'pat@example.com', message: 'Loved it' }).ok, true);
});

test('review photo upload accepts images and rejects the wrong file', () => {
  assert.equal(photoFileError({ size: 0, type: '', name: '' }), '');
  assert.equal(photoFileError({ size: 2048, type: 'image/jpeg', name: 'table.jpg' }), '');
  assert.equal(photoFileError({ size: 2048, type: 'image/heic', name: 'IMG_2048.HEIC' }), '');
  assert.match(photoFileError({ size: 2048, type: 'application/pdf', name: 'note.pdf' }), /JPEG/);
  assert.match(photoFileError({ size: 5 * 1024 * 1024 + 1, type: 'image/png', name: 'big.png' }), /5 MB/);
  const png = Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ok = photoFromBase64('kitchen.png', 'image/png', Buffer.from(png).toString('base64'));
  assert.equal(ok.name, 'kitchen.png');
  assert.equal(ok.bytes.length, png.length);
  const bad = photoFromBase64('notes.txt', 'text/plain', Buffer.from('hello').toString('base64'));
  assert.equal(typeof bad.error, 'string');
  const dataUrl = photoFromBase64('', '', `data:image/webp;base64,${Buffer.from(png).toString('base64')}`);
  assert.equal(dataUrl.name, 'review-photo.webp');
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
  check('/pages/promotions', '/pages/december-sale');
  check('/pages/21st-anniversary-sale', '/pages/december-sale');
  check('/collections/all', '/collections');
  check('/visit/appointment', '/pages/book');
  assert.equal([...rules.values()].some((r) => r.dest.includes('/visit/appointment')), false);
  assert.equal([...rules.values()].some((r) => r.dest.includes('?')), false);
  const dynamic = [...rules.keys()].filter((s) => s.includes(':') || s.includes('*')).length;
  assert.ok(dynamic < 100, `dynamic redirect count ${dynamic}`);
  assert.ok(rules.size < 2000, `static redirect count ${rules.size}`);
  for (const dropped of ['/pages/faf-pricing-page', '/pages/name-the-bear', '/pages/subscribe']) {
    assert.equal(rules.has(dropped), false, dropped);
    assert.equal(text.includes(dropped), false, dropped);
  }
});

test('old hidden shopify pages stay dropped', () => {
  const pages = readFileSync(new URL('../src/data/pages.json', import.meta.url), 'utf8');
  const routes = readFileSync(new URL('../src/data/routes.ts', import.meta.url), 'utf8');
  const pagecfg = readFileSync(new URL('../src/data/pagecfg.ts', import.meta.url), 'utf8');
  const cutover = readFileSync(new URL('../CUTOVER.md', import.meta.url), 'utf8');
  const builder = readFileSync(new URL('../tools/build_pages.py', import.meta.url), 'utf8');
  for (const handle of ['faf-pricing-page', 'name-the-bear', 'subscribe']) {
    assert.equal(pages.includes(`"${handle}"`), false, handle);
    assert.equal(routes.includes(handle), false, handle);
    assert.equal(pagecfg.includes(handle), false, handle);
    assert.match(cutover, new RegExp(handle));
  }
  assert.match(cutover, /Intentionally dropped/);
  assert.match(builder, /faf-pricing-page/);
});
