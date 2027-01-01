import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { isProduction, siteBase, siteMode, siteOrigin } from '../src/data/production-mode.mjs';
import { robotsTxt } from '../src/data/seo.mjs';
import { trackingSlot } from '../src/data/tracking-html.mjs';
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
  assert.equal(siteMode({}), 'demo');
  assert.equal(siteMode({ PUBLIC_SITE_MODE: 'production' }), 'production');
  assert.equal(siteBase({}), '/foothills-demo');
  assert.equal(siteBase({ PUBLIC_SITE_MODE: 'production' }), '/');
  assert.equal(siteBase({ PUBLIC_ENABLE_LIVE_TAGS: 'true' }), '/');
  assert.equal(siteOrigin({}), 'https://koffeekinggamer.github.io');
  assert.equal(siteOrigin({ PUBLIC_SITE_MODE: 'production' }), 'https://foothillsamishfurniture.com');
  assert.equal(siteOrigin({ PUBLIC_ENABLE_LIVE_TAGS: 'true', CF_PAGES_URL: 'https://preview.pages.dev' }), 'https://foothillsamishfurniture.com');
});

test('staging serves the pages.dev root with no live tags and noindex', () => {
  const staging = { PUBLIC_SITE_MODE: 'staging' };
  assert.equal(siteMode(staging), 'staging');
  assert.equal(siteMode({ PUBLIC_SITE_MODE: ' Staging ' }), 'staging');
  assert.equal(isProduction(staging), false);
  assert.equal(isProduction({ PUBLIC_SITE_MODE: 'staging', PUBLIC_ENABLE_LIVE_TAGS: 'true' }), false);
  assert.equal(siteBase(staging), '/');
  assert.equal(siteOrigin(staging), 'https://foothills-site.pages.dev');
  assert.equal(siteOrigin({ PUBLIC_SITE_MODE: 'staging', CF_PAGES_URL: 'https://abc123.foothills-site.pages.dev/' }), 'https://abc123.foothills-site.pages.dev');
  assert.equal(siteOrigin({ PUBLIC_SITE_MODE: 'staging', CF_PAGES_URL: '  ' }), 'https://foothills-site.pages.dev');
  assert.equal(siteOrigin({ CF_PAGES_URL: 'https://abc123.foothills-site.pages.dev' }), 'https://koffeekinggamer.github.io');
  assert.equal(siteBase({ CF_PAGES_URL: 'https://abc123.foothills-site.pages.dev' }), '/foothills-demo');
  const contact = readFileSync(new URL('../src/pages/pages/contact-us.astro', import.meta.url), 'utf8');
  const inquiry = readFileSync(new URL('../src/pages/products/[handle].astro', import.meta.url), 'utf8');
  const newsletter = readFileSync(new URL('../src/layouts/Base.astro', import.meta.url), 'utf8');
  const review = readFileSync(new URL('../src/pages/pages/[handle].astro', import.meta.url), 'utf8');
  assert.match(contact, /action=\{withBase\('\/api\/contact'\)\}/);
  assert.match(inquiry, /action=\{withBase\('\/api\/inquiry'\)\}/);
  assert.match(newsletter, /action=\{withBase\('\/api\/newsletter'\)\}/);
  assert.match(review, /action=\{withBase\('\/api\/testimonial'\)\}/);
  assert.match(newsletter, /PRODUCTION \? 'index,follow' : 'noindex,nofollow'/);
  assert.equal(robotsTxt(isProduction(staging)), 'User-agent: *\nDisallow: /\n');
  const stagingTags = trackingSlot('body-end', {
    production: isProduction(staging),
    tags: { gtm: 'GTM-K29PP6G', lptm: 'e8b6f8', metaPixel: '773532643673688', nexstar: 'nex', omnisend: 'omni', ads: 'AW-17105196132' },
    path: '/',
  });
  for (const blocked of ['AW-17105196132', 'googletagmanager.com', 'ftlaunchpad.ai', 'fbevents.js', 'omnisnippet1.com', 'brandcdn.com']) {
    assert.equal(stagingTags.includes(blocked), false, blocked);
  }
  assert.match(robotsTxt(isProduction({ PUBLIC_SITE_MODE: 'production' })), /Allow: \//);
  const config = readFileSync(new URL('../astro.config.mjs', import.meta.url), 'utf8');
  assert.match(config, /site: siteOrigin\(\)/);
  assert.match(config, /base: siteBase\(\)/);
});

test('cutover docs list the Ads labels and the staging preview', () => {
  const cutover = readFileSync(new URL('../CUTOVER.md', import.meta.url), 'utf8');
  assert.equal(/[—–]/.test(cutover), false);
  assert.match(cutover, /AW-17105196132/);
  assert.match(cutover, /7CBtCK2VzcwdEOSostw_/);
  assert.match(cutover, /K1hjCKiWzcwdEOSostw_/);
  assert.match(cutover, /kkXACKuWzcwdEOSostw_/);
  assert.match(cutover, /secondary \(observe only\)/);
  assert.match(cutover, /until Judson decides to make them primary/);
  assert.match(cutover, /kept as-is in GTM per Judson/);
  assert.equal(/Who owns Google Ads conversion id/.test(cutover), false);
  assert.match(cutover, /PUBLIC_SITE_MODE=staging until launch, then production/);
  assert.match(cutover, /CF_PAGES_URL/);
  assert.match(cutover, /https:\/\/foothills-site\.pages\.dev/);
});

test('calendar placeholders are not treated as live embeds', () => {
  assert.equal(isLiveCalendarUrl('https://calendar.google.com/calendar/appointments/schedules/SCHEDULE_ID_LEXI_FORDHAM?gv=true'), false);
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
  assert.equal(rules.has('/pages/december-sale'), false);
  check('/collections/all', '/collections');
  check('/visit/appointment', '/pages/book');
  check('/products/asheville-leg-table', '/collections/dining-tables');
  check('/products/asheville-leg-table/', '/collections/dining-tables');
  check('/collections/dining-tables/products/asheville-leg-table', '/collections/dining-tables');
  check('/collections/amish-hardwood-furniture/products/asheville-leg-table', '/collections/dining-tables');
  check('/products/paris-trestle-dining-table-w-2-self-storing-leaves', '/collections/dining-tables');
  check('/products/timber-ridge-trestle-dining-table-w-2-self-storing-leaves', '/collections/dining-tables');
  check('/products/kingsley-pedestal-table', '/collections/dining-tables');
  check('/products/kingsley-solid-wood-amish-dining-collection', '/collections/dining-sets');
  check('/products/country-sheaf-amish-dining-chair', '/collections/dining-chairs');
  check('/products/west-lake-mission-amish-bench-with-back', '/collections/dining-benches');
  check('/products/smith-brothers-chair-961', '/collections/living-room-chairs-recliners');
  check('/products/smith-brothers-chair-961/', '/collections/living-room-chairs-recliners');
  check('/collections/living-room-chairs-recliners/products/smith-brothers-chair-961', '/collections/living-room-chairs-recliners');
  check('/collections/living-room-furniture/products/smith-brothers-chair-961', '/collections/living-room-chairs-recliners');
  check('/collections/smith-brothers-upholstery/products/smith-brothers-chair-961', '/collections/living-room-chairs-recliners');
  check('/products/smith-brothers-ottoman-961', '/collections/ottomans');
  check('/products/smith-brothers-ottoman-961/', '/collections/ottomans');
  check('/collections/ottomans/products/smith-brothers-ottoman-961', '/collections/ottomans');
  check('/products/smith-brothers-stationary-chair-259', '/collections/living-room-chairs-recliners');
  check('/products/smith-brothers-ottoman-259', '/collections/ottomans');
  check('/products/smith-brothers-sectional-259', '/collections/sofas-loveseats');
  check('/products/smith-brothers-large-sofa-259', '/collections/sofas-loveseats');
  check('/products/smith-brothers-259-c-fabric-sectional-559-fabric-swivel-chair', '/collections/living-room-collections');
  check('/products/smith-brothers-259-c-fabric-sectional-559-fabric-swivel-chair/', '/collections/living-room-collections');
  check('/collections/living-room-collections/products/smith-brothers-259-c-fabric-sectional-559-fabric-swivel-chair', '/collections/living-room-collections');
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

test('redirect rules have no inline comment and stay within Cloudflare limits', () => {
  const text = readFileSync(new URL('../public/_redirects', import.meta.url), 'utf8');
  let staticCount = 0;
  let dynamicCount = 0;
  let dynamicSection = false;
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const fields = line.split(/\s+/);
    assert.ok(fields.length <= 3, `more than 3 fields: ${line}`);
    // A destination fragment (/pages/book#cabinetry) is one field. Any other '#'
    // is an inline comment, and Cloudflare Pages ignores that rule.
    fields.forEach((field, index) => {
      if (!field.includes('#')) return;
      assert.equal(index, 1, `non-comment line contains '#': ${line}`);
      assert.match(field, /^[^#]+#[^#]*$/, `non-comment line contains '#': ${line}`);
    });
    const src = fields[0];
    if (dynamicSection || src.includes(':') || src.includes('*')) {
      dynamicSection = true;
      dynamicCount += 1;
    } else {
      staticCount += 1;
    }
  }
  assert.ok(staticCount <= 2000, `static redirects ${staticCount} exceed 2000`);
  assert.ok(dynamicCount <= 100, `dynamic redirects ${dynamicCount} exceed 100`);
});

test('December sale stays through Dec 31 and no anniversary page remains', async () => {
  const routes = readFileSync(new URL('../src/data/routes.ts', import.meta.url), 'utf8');
  const announce = readFileSync(new URL('../src/data/announce.ts', import.meta.url), 'utf8');
  const promo = readFileSync(new URL('../src/data/promo.mjs', import.meta.url), 'utf8');
  const pages = JSON.parse(readFileSync(new URL('../src/data/pages.json', import.meta.url), 'utf8'));
  const cutover = readFileSync(new URL('../CUTOVER.md', import.meta.url), 'utf8');
  assert.match(routes, /\['December sale', '\/pages\/december-sale'\]/);
  assert.equal(routes.includes('anniversary'), false);
  assert.match(announce, /show: true/);
  assert.match(promo, /label: 'December Sale: 20% off storewide\. Through December 31\.'/) ;
  assert.match(promo, /short: 'December Sale: 20% off'/);
  assert.match(promo, /href: '\/pages\/december-sale'/);
  assert.match(promo, /January: Buy more, save more/);
  assert.equal(typeof pages['december-sale'].title, 'string');
  assert.equal(existsSync(new URL('../src/pages/pages/december-sale.astro', import.meta.url)), true);
  assert.equal(existsSync(new URL('../src/pages/pages/january-sale.astro', import.meta.url)), true);
  assert.match(cutover, /January 1, 2027/);
  assert.match(cutover, /\/pages\/january-sale/);
  const hits = [];
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
  if (/21st Anniversary/i.test(readme)) hits.push('README.md');
  const root = new URL('../src', import.meta.url).pathname;
  function walkDir(dir) {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) walkDir(p);
      else if (/\.(astro|ts|mjs|js|json|css|md)$/.test(name)) {
        if (/21st Anniversary/i.test(readFileSync(p, 'utf8'))) hits.push(p);
      }
    }
  }
  walkDir(root);
  assert.deepEqual(hits, []);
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
