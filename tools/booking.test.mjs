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
const LAUREN = 'https://calendar.google.com/calendar/appointments/schedules/AcZssZ3GLwUISaY3ZLJ57QBboWAbvqp3J2J9wTpKn20Hi6YWhGg0J7ERp-67sf4Nx8uGGVOPi3Wx4rvJ?gv=true';

test('cabinetry schedules point at the real Google appointment pages', () => {
  assert.equal(configValue('michael-holladay'), MICHAEL);
  assert.equal(configValue('lauren-manzin'), LAUREN);
});

test('furniture sales have one empty config value each until their schedules exist', () => {
  for (const slug of ['lexi-wertheim', 'savannah-russel', 'kyra-yoder']) {
    assert.equal(configValue(slug), '', slug);
  }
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
  for (const slug of ['lexi-wertheim', 'savannah-russel', 'kyra-yoder']) {
    assert.ok(book.includes(`data-booking-fallback="${slug}"`), `${slug} fallback`);
  }
  assert.equal(/SCHEDULE_ID_/.test(book), false);
  assert.ok(book.includes('Savannah Russell'));
  assert.equal(/Russel(?!l)/.test(book), false);
  assert.ok(book.includes('tel:+18644571164'));
  // New booking copy only. The team teaser titles keep their existing en dash.
  const flow = book.slice(book.indexOf('data-book-flow'), book.indexOf('class="small muted book-flow__call"'));
  assert.ok(flow.length > 1000);
  assert.equal(/[\u2013\u2014]/.test(flow), false, 'no en or em dashes in the booking flow');
});

test("the shared store-number call line is hidden on Michael Holladay's step", () => {
  const css = read('src/styles/demo.css');
  assert.match(css, /\.book-flow:has\(\[data-person-panel="michael-holladay"\]\.is-active\) \+ \.book-flow__call \{ display: none; \}/);
});
