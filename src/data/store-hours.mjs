/** Showroom hours in America/New_York, including yearly holiday closures.
 *  Thanksgiving: closed the fourth Thursday of November; notices run that week.
 *  Christmas: closed December 24 and 25 every year, plus December 26 in 2026.
 *  New Year's Day: closed January 1 every year; notices run December 28 through January 1.
 *  Visible holiday hours revert on their own when each window ends. */

export const TIME_ZONE = 'America/New_York';
export const OPEN_MIN = 600;
export const CLOSE_MIN = 1020;
export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const HOURS_ORDER = [1, 2, 3, 4, 5, 6, 0];
export const REGULAR_HOURS = {
  0: null,
  1: [OPEN_MIN, CLOSE_MIN],
  2: [OPEN_MIN, CLOSE_MIN],
  3: [OPEN_MIN, CLOSE_MIN],
  4: [OPEN_MIN, CLOSE_MIN],
  5: [OPEN_MIN, CLOSE_MIN],
  6: [OPEN_MIN, CLOSE_MIN],
};

const WEEKDAY_INDEX = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

function pad2(n) {
  return String(n).padStart(2, '0');
}

export function addDays(ymd, days) {
  const [year, month, day] = ymd.split('-').map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day + days));
  return `${utc.getUTCFullYear()}-${pad2(utc.getUTCMonth() + 1)}-${pad2(utc.getUTCDate())}`;
}

export function weekdayOf(ymd) {
  const [year, month, day] = ymd.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

export function mondayOfWeek(ymd) {
  const weekday = weekdayOf(ymd);
  return addDays(ymd, weekday === 0 ? -6 : 1 - weekday);
}

export function sundayOfWeek(ymd) {
  return addDays(mondayOfWeek(ymd), 6);
}

export function easternClock(now = new Date()) {
  const parts = {};
  new Intl.DateTimeFormat('en-US', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
    hour: 'numeric',
    minute: 'numeric',
    hourCycle: 'h23',
  }).formatToParts(now instanceof Date ? now : new Date(now)).forEach((part) => {
    parts[part.type] = part.value;
  });
  return {
    ymd: `${parts.year}-${parts.month}-${parts.day}`,
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    weekday: WEEKDAY_INDEX[parts.weekday],
    min: (Number(parts.hour) % 24) * 60 + Number(parts.minute),
  };
}

export function thanksgivingYmd(year) {
  const nov1 = `${year}-11-01`;
  const firstThursday = 1 + ((4 - weekdayOf(nov1) + 7) % 7);
  return `${year}-11-${pad2(firstThursday + 21)}`;
}

function christmasCloseDates(year) {
  const dates = [`${year}-12-24`, `${year}-12-25`];
  if (year === 2026) dates.push('2026-12-26');
  return dates;
}

export function holidayClosure(ymd) {
  const year = Number(ymd.slice(0, 4));
  if (ymd === thanksgivingYmd(year)) {
    return { kind: 'thanksgiving', reason: 'Thanksgiving', rowLabel: 'Closed (Thanksgiving)' };
  }
  if (ymd === `${year}-12-24`) {
    return { kind: 'christmas', reason: 'Christmas', rowLabel: 'Closed (Christmas Eve)' };
  }
  if (ymd === `${year}-12-25`) {
    return { kind: 'christmas', reason: 'Christmas', rowLabel: 'Closed (Christmas Day)' };
  }
  if (ymd === '2026-12-26') {
    return { kind: 'christmas', reason: 'Christmas', rowLabel: 'Closed (Dec 26)' };
  }
  if (ymd === `${year}-01-01`) {
    return { kind: 'new-year', reason: "New Year's Day", rowLabel: "Closed (New Year's Day)" };
  }
  return null;
}

function christmasWindow(year) {
  const start = mondayOfWeek(`${year}-12-24`);
  const lastClose = christmasCloseDates(year).at(-1);
  const end = [sundayOfWeek(lastClose), `${year}-12-27`].sort()[0];
  return { kind: 'christmas', start, end, year };
}

function thanksgivingWindow(year) {
  const day = thanksgivingYmd(year);
  return { kind: 'thanksgiving', start: mondayOfWeek(day), end: sundayOfWeek(day), year };
}

function newYearWindow(year) {
  return { kind: 'new-year', start: `${year}-12-28`, end: `${year + 1}-01-01`, year };
}

export function activeHolidayWindow(now = new Date()) {
  const { ymd, year } = easternClock(now);
  const windows = [
    thanksgivingWindow(year),
    christmasWindow(year),
    newYearWindow(year - 1),
    newYearWindow(year),
  ];
  return windows.find((window) => ymd >= window.start && ymd <= window.end) ?? null;
}

export function isOpenDate(ymd) {
  return Boolean(REGULAR_HOURS[weekdayOf(ymd)]) && !holidayClosure(ymd);
}

function nextOpenDate(fromYmd, includeFrom) {
  let cursor = includeFrom ? fromYmd : addDays(fromYmd, 1);
  for (let i = 0; i < 14; i++) {
    if (isOpenDate(cursor)) return cursor;
    cursor = addDays(cursor, 1);
  }
  return cursor;
}

function formatTime(minutes) {
  const hour = Math.floor(minutes / 60);
  const minute = minutes % 60;
  const hour12 = ((hour + 11) % 12) + 1;
  return `${hour12}${minute ? `:${pad2(minute)}` : ''} ${hour < 12 ? 'a.m.' : 'p.m.'}`;
}

function shortDate(ymd) {
  const month = Number(ymd.slice(5, 7));
  const day = Number(ymd.slice(8, 10));
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[month - 1]} ${day}`;
}

function weekdayName(ymd) {
  return DAY_NAMES[weekdayOf(ymd)];
}

function opensPhrase(fromYmd, nextYmd) {
  if (nextYmd === fromYmd) return 'today';
  if (nextYmd === addDays(fromYmd, 1)) return 'tomorrow';
  return weekdayName(nextYmd);
}

export function storeStatus(now = new Date()) {
  const clock = easternClock(now);
  if (isOpenDate(clock.ymd) && clock.min >= OPEN_MIN && clock.min < CLOSE_MIN) {
    const left = CLOSE_MIN - clock.min;
    return {
      open: true,
      text: left <= 60 ? `Open now · closes at ${formatTime(CLOSE_MIN)}` : `Open now · until ${formatTime(CLOSE_MIN)}`,
    };
  }
  const holiday = holidayClosure(clock.ymd);
  if (holiday) {
    const next = nextOpenDate(clock.ymd, false);
    return {
      open: false,
      text: `Closed for ${holiday.reason} · opens ${opensPhrase(clock.ymd, next)} at ${formatTime(OPEN_MIN)}`,
    };
  }
  if (isOpenDate(clock.ymd) && clock.min < OPEN_MIN) {
    return { open: false, text: `Closed · opens today at ${formatTime(OPEN_MIN)}` };
  }
  const next = nextOpenDate(clock.ymd, false);
  return {
    open: false,
    text: `Closed · opens ${opensPhrase(clock.ymd, next)} at ${formatTime(OPEN_MIN)}`,
  };
}

function dateInCurrentWeek(now, weekday) {
  const monday = mondayOfWeek(easternClock(now).ymd);
  const offset = weekday === 0 ? 6 : weekday - 1;
  return addDays(monday, offset);
}

function holidayOnWeekdayInWindow(window, weekday) {
  let cursor = window.start;
  let found = null;
  while (cursor <= window.end) {
    if (weekdayOf(cursor) === weekday) {
      const holiday = holidayClosure(cursor);
      if (holiday) found = { date: cursor, holiday };
    }
    cursor = addDays(cursor, 1);
  }
  return found;
}

export function hoursTable(now = new Date()) {
  const window = activeHolidayWindow(now);
  return HOURS_ORDER.map((day) => {
    const weekDate = dateInCurrentWeek(now, day);
    const match = window ? holidayOnWeekdayInWindow(window, day) : null;
    const date = match?.date ?? weekDate;
    const holiday = match?.holiday ?? null;
    const regular = REGULAR_HOURS[day];
    const label = holiday
      ? holiday.rowLabel
      : regular
        ? `${formatTime(regular[0])} to ${formatTime(regular[1])}`
        : 'Closed';
    return { day, name: DAY_NAMES[day], date, label, holiday: Boolean(holiday) };
  });
}

function reopenAfter(lastCloseYmd) {
  return nextOpenDate(lastCloseYmd, false);
}

function reopenClause(now, reopenYmd, withDate) {
  if (easternClock(now).ymd >= reopenYmd) return '';
  const day = withDate
    ? `${weekdayName(reopenYmd)}, ${shortDate(reopenYmd)}`
    : weekdayName(reopenYmd);
  return ` Reopening ${day} at 10 a.m.`;
}

export function holidayNotice(now = new Date()) {
  const window = activeHolidayWindow(now);
  if (!window) return null;
  if (window.kind === 'thanksgiving') {
    const day = thanksgivingYmd(window.year);
    return `Holiday hours: Closed ${weekdayName(day)}, ${shortDate(day)} for Thanksgiving.${reopenClause(now, reopenAfter(day), false)}`;
  }
  if (window.kind === 'christmas') {
    const reopen = reopenAfter(christmasCloseDates(window.year).at(-1));
    const closed = window.year === 2026
      ? 'Closed Dec 24 through Dec 26 for Christmas.'
      : 'Closed Dec 24 and Dec 25 for Christmas.';
    return `Holiday hours: ${closed}${reopenClause(now, reopen, true)}`;
  }
  const day = `${window.year + 1}-01-01`;
  return `Holiday hours: Closed ${weekdayName(day)}, ${shortDate(day)} for New Year's Day.${reopenClause(now, reopenAfter(day), true)}`;
}

function closedSpec(ymd) {
  return {
    '@type': 'OpeningHoursSpecification',
    validFrom: ymd,
    validThrough: ymd,
    opens: '00:00',
    closes: '00:00',
  };
}

export function specialOpeningHours(now = new Date()) {
  const year = easternClock(now).year;
  const dates = [];
  for (const y of [year, year + 1, year + 2]) {
    dates.push(thanksgivingYmd(y), `${y}-12-24`, `${y}-12-25`, `${y}-01-01`);
    if (y === 2026) dates.push('2026-12-26');
  }
  return [...new Set(dates)].sort().map(closedSpec);
}

export function paintStoreHours(doc = document, now = new Date()) {
  const status = storeStatus(now);
  const today = easternClock(now).weekday;
  const rows = hoursTable(now);
  const notice = holidayNotice(now);
  doc.querySelectorAll('[data-open-status]').forEach((el) => {
    el.classList.toggle('is-open', status.open);
    el.classList.toggle('is-closed', !status.open);
    const text = el.querySelector('.status__text');
    if (text) text.textContent = status.text;
  });
  doc.querySelectorAll('[data-hours-table] tr, .hours-table tr').forEach((tr) => {
    const day = Number(tr.getAttribute('data-day'));
    const row = rows.find((item) => item.day === day);
    const cell = tr.querySelector('td');
    if (row && cell) cell.textContent = row.label;
    const on = day === today;
    tr.classList.toggle('is-today', on);
    if (on) tr.setAttribute('aria-current', 'date');
    else tr.removeAttribute('aria-current');
  });
  doc.querySelectorAll('[data-holiday-hours-notice]').forEach((el) => {
    if (notice) {
      el.hidden = false;
      el.textContent = notice;
    } else {
      el.hidden = true;
      el.textContent = '';
    }
  });
}

export function startStoreHoursClock() {
  const paint = () => paintStoreHours(document, new Date());
  paint();
  setInterval(paint, 60000);
}
