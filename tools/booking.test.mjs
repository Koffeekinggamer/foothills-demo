import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

const root = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(join(root, p), 'utf8');

// booking.ts is TypeScript; read the config values as text so the test needs no build step.
const booking = read('src/data/booking.ts');
function configValue(slug) {
  const m = booking.match(new RegExp(`'${slug}':\\s*'([^']*)'`));
  assert.ok(m, `CALENDAR_URLS has ${slug}`);
  return m[1];
}

const MICHAEL = 'https://calendar.google.com/calendar/appointments/schedules/AcZssZ05hOGP2IFAahsxEA4dZ1lRu37MMSKLPYvg6k8MX9jE37OuuarGmI0BnTFfj1KjPPNPvdYQDLWB?gv=true';
const SAVANNAH = 'https://calendar.google.com/calendar/appointments/schedules/AcZssZ2i9aHZ4ubwkDpDHDqtfQ1zJqR5yvtRsh8OUtPqiLt6iBg_6RaUUsAU4AAEn7LaADSh3IRiFd7Q?gv=true';
const LAUREN = 'https://calendar.google.com/calendar/appointments/schedules/AcZssZ3GLwUISaY3ZLJ57QBboWAbvqp3J2J9wTpKn20Hi6YWhGg0J7ERp-67sf4Nx8uGGVOPi3Wx4rvJ?gv=true';
const LEXI = 'https://calendar.google.com/calendar/appointments/schedules/AcZssZ1dokpZSEzuA0NcsCMzJ6_2p6_9BbvcQxEt2eEh3poCRLV3oT2zoxA_-J5Z2VvotxV6g6FQdsLA?gv=true';
const KYRA = 'https://calendar.google.com/calendar/appointments/schedules/AcZssZ3W6YDa32LXpNNdVE-RdiurDvyr4fejokKDgsS-VpQOAmUZPqzaOBus2CxNbYa-b5Pd23PBXXPB?gv=true';

test('cabinetry schedules point at the real Google appointment pages', () => {
  assert.equal(configValue('michael-holladay'), MICHAEL);
  assert.equal(configValue('lauren-manzin'), LAUREN);
});

test('Lexi Fordham and Kyra Duncan use frameable Google appointment schedules', () => {
  assert.equal(configValue('lexi-fordham'), LEXI);
  assert.equal(configValue('kyra-duncan'), KYRA);
});

test('team records use Lexi Fordham and Kyra Duncan with matching slugs and photos', () => {
  const team = read('src/data/team.ts');
  assert.match(team, /slug: 'lexi-fordham'/);
  assert.match(team, /name: 'Lexi Fordham'/);
  assert.match(team, /photo: 'lexi-fordham'/);
  assert.match(team, /alt: 'Lexi Fordham, Sales & Design Consultant'/);
  assert.match(team, /slug: 'kyra-duncan'/);
  assert.match(team, /name: 'Kyra Duncan'/);
  assert.match(team, /photo: 'kyra-duncan'/);
  assert.match(team, /alt: 'Kyra Duncan, Sales & Design Consultant'/);
  assert.equal(team.includes('Wertheim'), false);
  assert.equal(team.includes('Yoder'), false);
  assert.equal(team.includes('lexi-wertheim'), false);
  assert.equal(team.includes('kyra-yoder'), false);
  assert.equal(existsSync(join(root, 'src/assets/team/lexi-fordham.jpg')), true);
  assert.equal(existsSync(join(root, 'src/assets/team/kyra-duncan.jpg')), true);
  assert.equal(existsSync(join(root, 'src/assets/team/lexi-wertheim.jpg')), false);
  assert.equal(existsSync(join(root, 'src/assets/team/kyra-yoder.jpg')), false);
  const pages = read('src/data/pages.json');
  assert.ok(pages.includes('"h": "Lexi Fordham"'));
  assert.ok(pages.includes('"h": "Kyra Duncan"'));
  assert.equal(pages.includes('Wertheim'), false);
  assert.equal(pages.includes('Kyra Yoder'), false);
});

test('Michael Holladay uses his direct line, not the main store number', () => {
  assert.match(booking, /'michael-holladay':\s*\{\s*tel:\s*'\+18644571164',\s*display:\s*'\(864\) 457-1164'\s*\}/);
});

test('booking page never falls back to the placeholder calendar', () => {
  const page = read('src/pages/pages/book.astro');
  assert.equal(page.includes('placeholder'), false);
  assert.equal(existsSync(join(root, 'public/booking-embed-placeholder.html')), false);
  assert.match(page, /bookingTarget\(CALENDAR_URLS\[p\.slug\]\)/);
});

test('Savannah is spelled Russell in display copy, slug unchanged', () => {
  const team = read('src/data/team.ts');
  assert.match(team, /slug: 'savannah-russel'/);
  assert.match(team, /name: 'Savannah Russell'/);
  assert.equal(/Russel(?!l)/.test(team), false);
});

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

test('built site has no placeholder calendar and embeds both cabinetry schedules', { skip: !existsSync(join(root, 'dist/pages/book.html')) && 'run npm run build first' }, () => {
  const files = walk(join(root, 'dist'));
  assert.equal(files.some((f) => f.includes('booking-embed-placeholder')), false);
  for (const f of files.filter((f) => /\.(html|txt|xml|js)$/.test(f))) {
    assert.equal(readFileSync(f, 'utf8').includes('booking-embed-placeholder'), false, f);
  }
  const book = read('dist/pages/book.html');
  assert.ok(book.includes(MICHAEL), 'Michael embed');
  assert.ok(book.includes(LAUREN), 'Lauren embed');
  assert.ok(book.includes(MICHAEL.replace('?gv=true', '"')), 'Michael new tab link');
  assert.ok(book.includes(LAUREN.replace('?gv=true', '"')), 'Lauren new tab link');
  assert.equal(book.includes('data-booking-fallback='), false, 'every bookable person has a calendar');
  for (const [name, url] of [['Lexi', LEXI], ['Kyra', KYRA], ['Savannah', SAVANNAH]]) {
    assert.ok(book.includes(url), `${name} embed`);
    assert.ok(book.includes(url.replace('?gv=true', '"')), `${name} new tab link`);
  }
  // Category card images load eagerly with high priority.
  const cats = [...book.matchAll(/<span class="book-cat__media">([\s\S]*?)<\/span>/g)].map((m) => m[1]);
  assert.equal(cats.length, 2);
  for (const c of cats) {
    assert.match(c, /loading="eager"/);
    assert.match(c, /fetchpriority="high"/);
  }
  assert.equal(/SCHEDULE_ID_/.test(book), false);
  assert.ok(book.includes('Savannah Russell'));
  assert.equal(/Russel(?!l)/.test(book), false);
  assert.ok(book.includes('Lexi Fordham'));
  assert.ok(book.includes('Kyra Duncan'));
  assert.equal(book.includes('Wertheim'), false);
  assert.equal(book.includes('Kyra Yoder'), false);
  assert.equal(book.includes('lexi-wertheim'), false);
  assert.equal(book.includes('kyra-yoder'), false);
  assert.ok(book.includes('lexi-fordham'));
  assert.ok(book.includes('kyra-duncan'));
  assert.ok(book.includes('tel:+18644571164'));
  const flow = book.slice(book.indexOf('data-book-flow'), book.indexOf('class="small muted book-flow__call"'));
  assert.ok(flow.length > 1000);
  assert.equal(/[\u2013\u2014]/.test(flow), false, 'no en or em dashes in the booking flow');
  assert.ok(flow.includes('Sales &amp; Design Consultant'), 'booking cards show the sales role');
});

const OLD_ROLE = /furniture specialists?/i;

function htmlText(html) {
  return html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');
}

function jsonLdStrings(html) {
  const out = [];
  const walkNode = (node) => {
    if (typeof node === 'string') out.push(node);
    else if (Array.isArray(node)) node.forEach(walkNode);
    else if (node && typeof node === 'object') Object.values(node).forEach(walkNode);
  };
  for (const block of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    walkNode(JSON.parse(block[1]));
  }
  return out;
}

test('built pages escape the sales role ampersand and omit Furniture Specialist', { skip: !existsSync(join(root, 'dist/pages/our-team.html')) && 'run npm run build first' }, () => {
  const pages = [
    'dist/pages/our-team.html',
    'dist/pages/book.html',
    'dist/pages/contact-us.html',
    'dist/pages/faq.html',
    'dist/pages/payments-financing.html',
    'dist/areas-we-serve.html',
  ];
  for (const page of pages) {
    const html = read(page);
    const text = htmlText(html);
    assert.equal(OLD_ROLE.test(html), false, page);
    assert.equal(html.includes('&amp;amp;'), false, page);
    assert.equal(/Sales & Design/.test(text), false, `${page} leaves a raw ampersand in HTML text`);
    for (const value of jsonLdStrings(html)) {
      assert.equal(OLD_ROLE.test(value), false, page);
      assert.equal(value.includes('&amp;'), false, `${page} JSON-LD stores an HTML entity`);
    }
  }
  const team = htmlText(read('dist/pages/our-team.html'));
  assert.ok(team.split('Sales &amp; Design Consultant').length - 1 >= 3, 'team page titles');
  assert.ok(htmlText(read('dist/pages/payments-financing.html')).includes('Sales &amp; Design Consultant'));
});

test('built team and booking pages name Lexi Fordham and Kyra Duncan', { skip: !existsSync(join(root, 'dist/pages/our-team.html')) && 'run npm run build first' }, () => {
  const teamHtml = read('dist/pages/our-team.html');
  const bookHtml = read('dist/pages/book.html');
  const homeHtml = read('dist/index.html');
  for (const [page, html] of [['our-team', teamHtml], ['book', bookHtml], ['home', homeHtml]]) {
    assert.ok(html.includes('Lexi Fordham'), `${page} names Lexi Fordham`);
    assert.ok(html.includes('Kyra Duncan'), `${page} names Kyra Duncan`);
    assert.equal(html.includes('Wertheim'), false, `${page} still mentions Wertheim`);
    assert.equal(html.includes('Kyra Yoder'), false, `${page} still mentions Kyra Yoder`);
    assert.equal(html.includes('lexi-wertheim'), false, `${page} still uses lexi-wertheim`);
    assert.equal(html.includes('kyra-yoder'), false, `${page} still uses kyra-yoder`);
  }
  assert.ok(teamHtml.includes('id="lexi-fordham"'));
  assert.ok(teamHtml.includes('id="kyra-duncan"'));
  assert.ok(teamHtml.includes('alt="Lexi Fordham, Sales &amp; Design Consultant"'));
  assert.ok(teamHtml.includes('alt="Kyra Duncan, Sales &amp; Design Consultant"'));
  const files = walk(join(root, 'dist'));
  assert.equal(files.some((f) => /wertheim|kyra-yoder|lexi-wertheim/i.test(f)), false, 'built asset filenames');
  for (const f of files.filter((f) => /\.(html|txt|xml|js|css)$/.test(f))) {
    const text = readFileSync(f, 'utf8');
    assert.equal(text.includes('Wertheim'), false, f);
    assert.equal(text.includes('Kyra Yoder'), false, f);
    assert.equal(/lexi-wertheim|kyra-yoder/.test(text), false, f);
  }
});

test("the shared store-number call line is hidden on Michael Holladay's step", () => {
  const css = read('src/styles/demo.css');
  assert.match(css, /\.book-flow:has\(\[data-person-panel="michael-holladay"\]\.is-active\) \+ \.book-flow__call \{ display: none; \}/);
});

test('Savannah Russell has her real Google schedule', () => {
  assert.equal(configValue('savannah-russel'), SAVANNAH);
});

test('team titles use no en or em dashes', () => {
  const team = read('src/data/team.ts');
  assert.equal(/[\u2013\u2014]/.test(team), false);
  assert.match(team, /title: 'Director of Cabinetry in Landrum'/);
  assert.match(team, /title: 'Director of Cabinetry in Charleston'/);
});

test('visible copy names the sales role Sales & Design Consultant', () => {
  const hits = [];
  for (const dir of ['src', 'public']) {
    for (const file of walk(join(root, dir))) {
      if (!/\.(astro|ts|mjs|js|json|css|html|txt|svg)$/.test(file)) continue;
      const text = readFileSync(file, 'utf8');
      if (OLD_ROLE.test(text)) hits.push(file.slice(root.length));
    }
  }
  assert.deepEqual(hits, []);
  const team = read('src/data/team.ts');
  assert.equal(team.split("title: 'Sales & Design Consultant'").length - 1, 3);
  assert.equal(team.includes('Sales &amp;'), false, 'source keeps a real ampersand; the template escapes it');
});
