import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  holidayNotice,
  hoursTable,
  specialOpeningHours,
  storeStatus,
} from '../src/data/store-hours.mjs';

/**
 * Seam: storeStatus, hoursTable, holidayNotice, and specialOpeningHours.
 * These are the public hours answers the badge, Hours table, notices, and
 * JSON-LD all read. Tests pass a Date and read the returned copy.
 * Catches: Open now on a holiday closure, leftover holiday rows after a
 * window ends, and a Christmas 2026 Saturday that stays open.
 * Misses: pixel layout of the Hours table, which screenshots cover.
 */

const STANDARD_ROWS = [
  { day: 1, name: 'Monday', label: '10 a.m. to 5 p.m.' },
  { day: 2, name: 'Tuesday', label: '10 a.m. to 5 p.m.' },
  { day: 3, name: 'Wednesday', label: '10 a.m. to 5 p.m.' },
  { day: 4, name: 'Thursday', label: '10 a.m. to 5 p.m.' },
  { day: 5, name: 'Friday', label: '10 a.m. to 5 p.m.' },
  { day: 6, name: 'Saturday', label: '10 a.m. to 5 p.m.' },
  { day: 0, name: 'Sunday', label: 'Closed' },
];

function labels(now) {
  return hoursTable(now).map(({ day, name, label }) => ({ day, name, label }));
}

function assertNoDash(text) {
  assert.equal(/[—–]/.test(text), false, text);
}

test('a regular non-holiday week keeps the standard Monday through Saturday hours', () => {
  const tue = new Date('2026-10-13T12:00:00-04:00');
  assert.deepEqual(labels(tue), STANDARD_ROWS);
  assert.equal(holidayNotice(tue), null);
  const status = storeStatus(tue);
  assert.equal(status.open, true);
  assert.match(status.text, /^Open now/);
  assertNoDash(status.text);
});

test('December 22 and 23, 2026 stay on regular open and closed hours', () => {
  const tueOpen = storeStatus(new Date('2026-12-22T12:00:00-05:00'));
  assert.equal(tueOpen.open, true);
  assert.match(tueOpen.text, /^Open now/);

  const tueEarly = storeStatus(new Date('2026-12-22T09:00:00-05:00'));
  assert.equal(tueEarly.open, false);
  assert.match(tueEarly.text, /opens today at 10 a\.m\./);

  const wedEvening = storeStatus(new Date('2026-12-23T18:00:00-05:00'));
  assert.equal(wedEvening.open, false);
  assert.match(wedEvening.text, /Monday/);
  assert.equal(/tomorrow/.test(wedEvening.text), false);
});

test('Christmas week 2026 marks December 24, 25, and 26 closed in the Hours table', () => {
  const rows = labels(new Date('2026-12-22T12:00:00-05:00'));
  assert.equal(rows.find((r) => r.day === 4).label, 'Closed (Christmas Eve)');
  assert.equal(rows.find((r) => r.day === 5).label, 'Closed (Christmas Day)');
  assert.equal(rows.find((r) => r.day === 6).label, 'Closed (Dec 26)');
  assert.equal(rows.find((r) => r.day === 0).label, 'Closed');
  assert.equal(rows.find((r) => r.day === 2).label, '10 a.m. to 5 p.m.');
  const notice = holidayNotice(new Date('2026-12-22T12:00:00-05:00'));
  assert.equal(
    notice,
    'Holiday hours: Closed Dec 24 through Dec 26 for Christmas. Reopening Monday, Dec 28 at 10 a.m.',
  );
  assertNoDash(notice);
});

test('the live badge never says Open now on December 24, 25, or 26, 2026', () => {
  for (const stamp of [
    '2026-12-24T10:00:00-05:00',
    '2026-12-24T12:00:00-05:00',
    '2026-12-24T16:59:00-05:00',
    '2026-12-25T10:00:00-05:00',
    '2026-12-25T13:00:00-05:00',
    '2026-12-26T11:00:00-05:00',
    '2026-12-26T16:30:00-05:00',
  ]) {
    const status = storeStatus(new Date(stamp));
    assert.equal(status.open, false, stamp);
    assert.equal(/Open now/.test(status.text), false, stamp);
    assert.match(status.text, /Closed for Christmas/);
    assert.match(status.text, /Monday/);
    assertNoDash(status.text);
  }
});

test('regular hours resume Monday December 28, 2026 at 10 a.m. Eastern', () => {
  const open = storeStatus(new Date('2026-12-28T10:00:00-05:00'));
  assert.equal(open.open, true);
  assert.match(open.text, /^Open now/);

  const before = storeStatus(new Date('2026-12-28T09:59:00-05:00'));
  assert.equal(before.open, false);

  const notice = holidayNotice(new Date('2026-12-28T00:00:00-05:00'));
  assert.equal(
    notice,
    "Holiday hours: Closed Friday, Jan 1 for New Year's Day. Reopening Saturday, Jan 2 at 10 a.m.",
  );
  const rows = labels(new Date('2026-12-28T10:00:00-05:00'));
  assert.equal(rows.find((r) => r.day === 4).label, '10 a.m. to 5 p.m.');
  assert.equal(rows.find((r) => r.day === 5).label, "Closed (New Year's Day)");
  assert.equal(rows.find((r) => r.day === 6).label, '10 a.m. to 5 p.m.');
});

test('Christmas 2026 closure notice stays through Sunday December 27 and hides at midnight December 28', () => {
  assert.match(holidayNotice(new Date('2026-12-27T23:59:59-05:00')), /Christmas/);
  assert.equal(/Christmas/.test(holidayNotice(new Date('2026-12-28T00:00:00-05:00')) || ''), false);
});

test('Thanksgiving week 2026 marks the fourth Thursday closed, then reverts', () => {
  const monday = new Date('2026-11-23T12:00:00-05:00');
  const rows = labels(monday);
  assert.equal(rows.find((r) => r.day === 4).label, 'Closed (Thanksgiving)');
  assert.equal(rows.find((r) => r.day === 5).label, '10 a.m. to 5 p.m.');
  assert.match(holidayNotice(monday), /Thanksgiving/);
  assertNoDash(holidayNotice(monday));

  const thanksgivingNoon = storeStatus(new Date('2026-11-26T12:00:00-05:00'));
  assert.equal(thanksgivingNoon.open, false);
  assert.equal(/Open now/.test(thanksgivingNoon.text), false);
  assert.match(thanksgivingNoon.text, /Closed for Thanksgiving/);

  const friday = new Date('2026-11-27T12:00:00-05:00');
  assert.equal(storeStatus(friday).open, true);
  assert.equal(labels(friday).find((r) => r.day === 4).label, 'Closed (Thanksgiving)');

  const nextMonday = new Date('2026-11-30T12:00:00-05:00');
  assert.deepEqual(labels(nextMonday), STANDARD_ROWS);
  assert.equal(holidayNotice(nextMonday), null);
});

test('Thanksgiving week 2027 uses that year\'s fourth Thursday', () => {
  const thanksgiving = new Date('2027-11-25T12:00:00-05:00');
  assert.equal(storeStatus(thanksgiving).open, false);
  assert.match(storeStatus(thanksgiving).text, /Closed for Thanksgiving/);
  assert.equal(labels(thanksgiving).find((r) => r.day === 4).label, 'Closed (Thanksgiving)');
  assert.equal(holidayNotice(new Date('2027-11-29T12:00:00-05:00')), null);
  assert.deepEqual(labels(new Date('2027-11-29T12:00:00-05:00')), STANDARD_ROWS);
});

test('New Year\'s Day 2027 is closed and January 2 reverts to standard hours', () => {
  const newYear = new Date('2027-01-01T12:00:00-05:00');
  const status = storeStatus(newYear);
  assert.equal(status.open, false);
  assert.equal(/Open now/.test(status.text), false);
  assert.match(status.text, /Closed for New Year's Day/);
  assert.equal(labels(newYear).find((r) => r.day === 5).label, "Closed (New Year's Day)");
  assert.match(holidayNotice(newYear), /New Year's Day/);
  assertNoDash(holidayNotice(newYear));
  assertNoDash(status.text);

  const jan2 = new Date('2027-01-02T10:00:00-05:00');
  assert.equal(storeStatus(jan2).open, true);
  assert.match(storeStatus(jan2).text, /^Open now/);
  assert.deepEqual(labels(jan2), STANDARD_ROWS);
  assert.equal(holidayNotice(jan2), null);
});

test('Hours table marks Christmas and New Year closures even when they fall next week', () => {
  const christmasWeek = labels(new Date('2028-12-18T12:00:00-05:00'));
  assert.equal(christmasWeek.find((r) => r.day === 0).label, 'Closed (Christmas Eve)');
  assert.equal(christmasWeek.find((r) => r.day === 1).label, 'Closed (Christmas Day)');

  const afterChristmas = holidayNotice(new Date('2028-12-26T12:00:00-05:00'));
  assert.equal(afterChristmas, 'Holiday hours: Closed Dec 24 and Dec 25 for Christmas.');
  assert.equal(/Reopening/.test(afterChristmas), false);

  const newYearWeek = labels(new Date('2028-12-28T12:00:00-05:00'));
  assert.equal(newYearWeek.find((r) => r.day === 1).label, "Closed (New Year's Day)");
  assert.equal(newYearWeek.find((r) => r.day === 4).label, '10 a.m. to 5 p.m.');
  assert.match(holidayNotice(new Date('2028-12-28T12:00:00-05:00')), /Monday, Jan 1/);
});

test('Christmas closures recur every year on December 24 and 25', () => {
  const christmas2027 = storeStatus(new Date('2027-12-25T12:00:00-05:00'));
  assert.equal(christmas2027.open, false);
  assert.match(christmas2027.text, /Closed for Christmas/);
  assert.equal(storeStatus(new Date('2027-12-24T12:00:00-05:00')).open, false);
  const saturday = labels(new Date('2027-12-20T12:00:00-05:00')).find((r) => r.day === 6);
  assert.equal(saturday.label, 'Closed (Christmas Day)');
  assert.equal(storeStatus(new Date('2027-12-26T12:00:00-05:00')).open, false);
});

test('JSON-LD special hours include the dated holiday closures', () => {
  const special = specialOpeningHours(new Date('2026-12-22T12:00:00-05:00'));
  const closed = special.filter((row) => row.opens === '00:00' && row.closes === '00:00');
  for (const date of ['2026-11-26', '2026-12-24', '2026-12-25', '2026-12-26', '2027-01-01']) {
    assert.ok(closed.some((row) => row.validFrom === date && row.validThrough === date), date);
  }
  assert.equal(specialOpeningHours(new Date('2026-12-22T12:00:00-05:00')).some((row) => /[—–]/.test(JSON.stringify(row))), false);
});

test('hours copy, boot wiring, and Hours markup stay free of em and en dashes', () => {
  const hours = readFileSync(new URL('../src/components/Hours.astro', import.meta.url), 'utf8');
  const notice = readFileSync(new URL('../src/components/HolidayHoursNotice.astro', import.meta.url), 'utf8');
  const moduleSrc = readFileSync(new URL('../src/data/store-hours.mjs', import.meta.url), 'utf8');
  const home = readFileSync(new URL('../src/pages/index.astro', import.meta.url), 'utf8');
  const footer = readFileSync(new URL('../src/layouts/Base.astro', import.meta.url), 'utf8');
  assert.match(hours, /data-hours-table/);
  assert.match(notice, /data-holiday-hours-notice/);
  assert.match(home, /HolidayHoursNotice/);
  assert.match(footer, /HolidayHoursNotice/);
  assert.match(footer, /specialOpeningHoursSpecification/);
  assert.equal(/[—–]/.test(hours + notice + moduleSrc), false);
});
