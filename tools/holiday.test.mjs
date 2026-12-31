import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { HOLIDAY_ENDS_AT, holidayBootScript, isHolidayActive } from '../src/data/holiday.mjs';

/**
 * Seam: isHolidayActive(now, search), the public date and query check that
 * decides whether holiday accents render.
 * Catches: accents still on after midnight Eastern on January 4, 2027,
 * accents off during the 2026 season and the New Year window through Sunday
 * January 3, and a broken ?holiday=0 / ?holiday=1 override.
 * Misses: visual placement, which screenshots cover.
 */

test('holiday accents stay on through December 22, 2026', () => {
  assert.equal(isHolidayActive(new Date('2026-12-22T12:00:00-05:00')), true);
  assert.equal(isHolidayActive(new Date('2026-12-22T00:00:00-05:00')), true);
});

test('holiday accents stay on at the last second of December 31, 2026 Eastern', () => {
  assert.equal(isHolidayActive(new Date('2026-12-31T23:59:59-05:00')), true);
});

test('holiday accents stay on through Sunday January 3, 2027 Eastern', () => {
  assert.equal(isHolidayActive(new Date('2027-01-01T00:00:00-05:00')), true);
  assert.equal(isHolidayActive(new Date('2027-01-02T12:00:00-05:00')), true);
  assert.equal(isHolidayActive(new Date('2027-01-03T23:59:59-05:00')), true);
});

test('holiday accents turn off at midnight Eastern on January 4, 2027', () => {
  assert.equal(HOLIDAY_ENDS_AT, '2027-01-04T00:00:00-05:00');
  assert.equal(isHolidayActive(new Date('2027-01-04T00:00:00-05:00')), false);
});

test('holiday accents stay off after the January 4, 2027 cutoff', () => {
  assert.equal(isHolidayActive(new Date('2027-01-04T00:00:01-05:00')), false);
  assert.equal(isHolidayActive(new Date('2027-01-05T12:00:00-05:00')), false);
  assert.equal(isHolidayActive(new Date('2027-12-25T12:00:00-05:00')), false);
});

test('query holiday=0 forces accents off during the season', () => {
  const during = new Date('2026-12-22T15:00:00-05:00');
  assert.equal(isHolidayActive(during, '?holiday=0'), false);
  assert.equal(isHolidayActive(during, 'holiday=0'), false);
});

test('query holiday=1 forces accents on after the cutoff', () => {
  const after = new Date('2027-01-04T00:00:00-05:00');
  assert.equal(isHolidayActive(after, '?holiday=1'), true);
  assert.equal(isHolidayActive(after, 'holiday=1'), true);
});

test('unrelated query values leave the date check in charge', () => {
  assert.equal(isHolidayActive(new Date('2026-12-22T12:00:00-05:00'), '?utm_source=email'), true);
  assert.equal(isHolidayActive(new Date('2027-01-04T00:00:00-05:00'), '?holiday=yes'), false);
});

test('the boot script uses the same Eastern cutoff and query override', () => {
  const boot = holidayBootScript();
  assert.match(boot, /2027-01-04T00:00:00-05:00/);
  assert.match(boot, /holiday/);
  assert.match(boot, /data-holiday/);
  assert.equal(/[—–]/.test(boot), false);
});

test('holiday greeting copy has no em or en dashes', () => {
  const ribbon = readFileSync(new URL('../src/components/HolidayRibbon.astro', import.meta.url), 'utf8');
  assert.match(ribbon, /Happy New Year from Foothills Amish Furniture/);
  assert.match(ribbon, /class="holiday-ribbon__short"[^>]*>Happy New Year</);
  assert.equal(ribbon.includes('Warm Holiday Wishes'), false);
  assert.equal(/[—–]/.test(ribbon), false);
  const home = readFileSync(new URL('../src/pages/index.astro', import.meta.url), 'utf8');
  const footer = readFileSync(new URL('../src/components/HolidayFooter.astro', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../src/styles/holiday.css', import.meta.url), 'utf8');
  assert.equal(/[—–]/.test(home + footer + css), false);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /pointer-events:\s*none/);
});

/**
 * Seam: HolidayRibbon markup, HolidayLights markup, and holiday.css, which
 * decide whether the draped lights render with the other holiday accents.
 * Catches: lights missing from the ribbon, lights left visible after the
 * cutoff because they skip data-holiday-root, and twinkle that ignores
 * prefers-reduced-motion.
 * Misses: exact bulb spacing and glow, which screenshots cover.
 */
test('holiday lights hang from the greeting ribbon and share the holiday gate', () => {
  const ribbon = readFileSync(new URL('../src/components/HolidayRibbon.astro', import.meta.url), 'utf8');
  const lights = readFileSync(new URL('../src/components/HolidayLights.astro', import.meta.url), 'utf8');
  const base = readFileSync(new URL('../src/layouts/Base.astro', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../src/styles/holiday.css', import.meta.url), 'utf8');
  const boot = holidayBootScript();

  assert.match(ribbon, /HolidayLights/);
  assert.match(lights, /data-holiday-root/);
  assert.match(lights, /aria-hidden="true"/);
  assert.match(base, /isHolidayActive/);
  assert.match(base, /HolidayRibbon/);
  assert.match(boot, /data-holiday-root/);
  assert.match(css, /\[data-holiday-root\]\s*\{\s*display:\s*none/);
  assert.match(css, /html\[data-holiday="on"\]\s*\.holiday-ribbon/);
  assert.match(css, /\.holiday-lights/);
  assert.match(css, /pointer-events:\s*none/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /holiday-twinkle/);
  assert.equal(/[—–]/.test(lights + css), false);
});

/**
 * Seam: HolidayLights markup and holiday.css, which decide bulb color,
 * filament, socket, glow, and twinkle contrast.
 * Catches: muted gold/ruby/green that disappear on the cream header,
 * missing warm-white bulbs, and a glow too weak to read on a phone.
 * Misses: exact pixel placement against the logo, which screenshots cover.
 */
test('holiday lights use luminous colors, a white-hot filament, a dark socket, and a strong glow', () => {
  const lights = readFileSync(new URL('../src/components/HolidayLights.astro', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../src/styles/holiday.css', import.meta.url), 'utf8');

  assert.match(lights, /warmwhite/);
  for (const hex of ['#FFD15C', '#FFBE2E', '#E63946', '#FF4D5A', '#2ECC71', '#1FA958', '#FF9F1C', '#FFF8DC']) {
    assert.match(css, new RegExp(hex, 'i'));
  }
  assert.match(css, /\.holiday-lights__bulb::after/);
  assert.match(css, /drop-shadow\(/);
  assert.match(css, /\.holiday-lights__bulb::before[\s\S]*background:\s*#1A1410/i);
  assert.match(css, /\.holiday-lights__bulb\s*\{[^}]*brightness\(1\.[3-9]/);
  assert.match(css, /@keyframes holiday-twinkle[\s\S]*opacity:\s*\.86/);
  assert.match(css, /@keyframes holiday-twinkle[\s\S]*opacity:\s*1/);
  assert.match(css, /prefers-reduced-motion:\s*reduce[\s\S]*\.holiday-lights__bulb[\s\S]*opacity:\s*1/);
  assert.equal(/[—–]/.test(lights + css), false);
});

/**
 * Seam: holiday.css, which places the strand on the greeting ribbon.
 * Catches: lights hanging below the ribbon into the header, and a ribbon
 * too short for the greeting to sit above the bulbs.
 * Misses: exact glow pixels, which screenshots cover.
 */
test('holiday lights stay inside the ribbon and leave room under the greeting', () => {
  const css = readFileSync(new URL('../src/styles/holiday.css', import.meta.url), 'utf8');
  assert.equal(/bottom:\s*-/.test(css), false);
  assert.match(css, /html\[data-holiday="on"\]\s*\.holiday-ribbon__inner\s*\{[^}]*padding-bottom:\s*3\.[5-9]\d*rem/);
  assert.match(css, /html\[data-holiday="on"\]\s*\.holiday-lights\s*\{[^}]*bottom:\s*1\./);
});

/**
 * Seam: homepage markup and holiday.css, which decide whether falling
 * snow still renders on the homepage hero during the New Year window.
 * Catches: Christmas snow left on after the greeting switches to Happy New Year.
 * Misses: exact flake placement, which screenshots cover.
 */
test('homepage hero snow stays off for the New Year window while lights and sprigs remain', () => {
  const ribbon = readFileSync(new URL('../src/components/HolidayRibbon.astro', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../src/styles/holiday.css', import.meta.url), 'utf8');
  const home = readFileSync(new URL('../src/pages/index.astro', import.meta.url), 'utf8');

  assert.equal(home.includes('holiday-snow'), false);
  assert.equal(home.includes('HolidayHero'), false);
  assert.equal(css.includes('holiday-snow'), false);
  assert.equal(css.includes('holiday-drift'), false);
  assert.match(ribbon, /HolidayLights/);
  assert.match(ribbon, /HolidaySprig/);
  assert.equal(/[—–]/.test(home + css), false);
});
