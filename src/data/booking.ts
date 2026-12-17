/**
 * Google Calendar Appointment Schedule URLs for /pages/book.
 *
 * This is the only file to edit when a schedule is added or changed.
 * Each person has one value. Paste the iframe URL from Google Calendar →
 * Appointment schedules → Share → Add to website. It looks like:
 *   https://calendar.google.com/calendar/appointments/schedules/<SCHEDULE_ID>?gv=true
 * The short https://calendar.app.google/<id> link also works here: the build
 * cannot follow it, so it is shown as a "Book with <name>" button that opens
 * the schedule in a new tab instead of an embed.
 *
 * A person whose value is empty or not a Google schedule URL gets no calendar.
 * Their step shows a call or text fallback instead: call (864) 457-2400 or use
 * the Text us button. The old local placeholder calendar is no longer used.
 *
 * Rules already shown on the page: 60 minutes, 24 hours notice, 60 minutes
 * between appointments, Monday through Saturday 10 a.m. to 5 p.m. Eastern.
 */
import { isLiveCalendarUrl as liveCalendar } from './calendar-url.mjs';

export const CALENDAR_URLS: Record<string, string> = {
  // Director of Cabinetry, Charleston (MillerBilt Charleston Cabinetry Appointment)
  'lauren-manzin': 'https://calendar.google.com/calendar/appointments/schedules/AcZssZ3GLwUISaY3ZLJ57QBboWAbvqp3J2J9wTpKn20Hi6YWhGg0J7ERp-67sf4Nx8uGGVOPi3Wx4rvJ?gv=true',
  // Director of Cabinetry, Landrum (Millerbilt Landrum Cabinetry Appointment)
  'michael-holladay': 'https://calendar.google.com/calendar/appointments/schedules/AcZssZ05hOGP2IFAahsxEA4dZ1lRu37MMSKLPYvg6k8MX9jE37OuuarGmI0BnTFfj1KjPPNPvdYQDLWB?gv=true',
  // Sales & Design Consultant (Landrum).
  'lexi-wertheim': 'https://calendar.google.com/calendar/appointments/schedules/AcZssZ1dokpZSEzuA0NcsCMzJ6_2p6_9BbvcQxEt2eEh3poCRLV3oT2zoxA_-J5Z2VvotxV6g6FQdsLA?gv=true',
  // Sales & Design Consultant (Landrum). "Showroom visit with Savannah".
  'savannah-russel': 'https://calendar.google.com/calendar/appointments/schedules/AcZssZ2i9aHZ4ubwkDpDHDqtfQ1zJqR5yvtRsh8OUtPqiLt6iBg_6RaUUsAU4AAEn7LaADSh3IRiFd7Q?gv=true',
  // Sales & Design Consultant (Landrum).
  'kyra-yoder': 'https://calendar.google.com/calendar/appointments/schedules/AcZssZ3W6YDa32LXpNNdVE-RdiurDvyr4fejokKDgsS-VpQOAmUZPqzaOBus2CxNbYa-b5Pd23PBXXPB?gv=true',
};

/** True when the value is a real Google Calendar schedule URL that can be embedded. */
export function isLiveCalendarUrl(url: string | undefined): boolean {
  return liveCalendar(url);
}

export type BookingMode = 'embed' | 'link' | 'fallback';

export type BookingTarget = {
  mode: BookingMode;
  /** iframe src (embed), or the page to open in a new tab (embed and link). */
  src: string;
  /** The schedule page without the embed flag, for "Open the calendar in a new tab". */
  open: string;
};

const SHORT = /^https:\/\/calendar\.app\.google\/[A-Za-z0-9]+\/?$/;

/** How /pages/book shows one person's schedule, from their single CALENDAR_URLS value. */
export function bookingTarget(url: string | undefined): BookingTarget {
  const value = (url || '').trim();
  if (liveCalendar(value)) {
    const open = value.replace(/([?&])gv=true(&|$)/, (_m, a, b) => (b ? a : '')).replace(/[?&]$/, '');
    return { mode: 'embed', src: value.includes('gv=true') ? value : `${value}${value.includes('?') ? '&' : '?'}gv=true`, open };
  }
  if (SHORT.test(value)) return { mode: 'link', src: value, open: value };
  return { mode: 'fallback', src: '', open: '' };
}

/**
 * Phone numbers offered on a person's booking step.
 * Michael Holladay (cabinetry, Landrum) uses his direct line.
 * Everyone else uses the main showroom number.
 */
export const BOOKING_PHONES: Record<string, { tel: string; display: string }> = {
  'michael-holladay': { tel: '+18644571164', display: '(864) 457-1164' },
};
