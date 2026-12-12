/**
 * Google Calendar Appointment Schedule URLs for /pages/book.
 *
 * This is the only file to edit when the real schedules exist.
 * Paste the iframe URL from Google Calendar → Appointment schedules → Share →
 * Add to website. It looks like:
 *   https://calendar.google.com/calendar/appointments/schedules/<SCHEDULE_ID>?gv=true
 *
 * Do not paste the short https://calendar.app.google/<id> link here. That link
 * redirects and often refuses to be framed. Keep a short link only as a
 * "open in a new tab" fallback if you add one later.
 *
 * Until a URL below passes isLiveCalendarUrl(), the page embeds the local
 * placeholder (public/booking-embed-placeholder.html). It loads with the
 * booking step. The cabinetry location step and browser Back history are unchanged.
 *
 * Rules already shown on the page: 60 minutes, 24 hours notice, 60 minutes
 * between appointments, Monday–Saturday 10 a.m.–5 p.m. Eastern.
 *
 * Still pending from Judson (do not invent these):
 * - Furniture, Landrum: Lexi Wertheim, Savannah Russel, Kyra Yoder.
 *   Each person creates the schedule on their own Foothills calendar so the
 *   confirmation goes to them.
 * - Cabinetry: Michael Holladay (Landrum) and Lauren Manzin (Charleston).
 *   MillerBilt already has two short links. They are NOT wired in, because
 *   they are MillerBilt pages and Judson has not confirmed them:
 *     Lauren (Charleston): https://calendar.app.google/rnWxmnkiUnAPbouN6
 *     Michael (Landrum):   https://calendar.app.google/vaJ4ZSxPxy5kznrv8
 *   If those are approved, replace them with the iframe URL (Share → Add to
 *   website), not the short link, and confirm 60 min / 24 h notice / 60 min buffer.
 */
import { isLiveCalendarUrl as liveCalendar } from './calendar-url.mjs';

export const CALENDAR_URLS: Record<string, string> = {
  // Director of Cabinetry – Charleston
  'lauren-manzin': 'https://calendar.google.com/calendar/appointments/schedules/SCHEDULE_ID_LAUREN_MANZIN?gv=true',
  // Director of Cabinetry – Landrum
  'michael-holladay': 'https://calendar.google.com/calendar/appointments/schedules/SCHEDULE_ID_MICHAEL_HOLLADAY?gv=true',
  // Furniture Specialist (Landrum)
  'lexi-wertheim': 'https://calendar.google.com/calendar/appointments/schedules/SCHEDULE_ID_LEXI_WERTHEIM?gv=true',
  // Furniture Specialist (Landrum)
  'savannah-russel': 'https://calendar.google.com/calendar/appointments/schedules/SCHEDULE_ID_SAVANNAH_RUSSEL?gv=true',
  // Furniture Specialist (Landrum)
  'kyra-yoder': 'https://calendar.google.com/calendar/appointments/schedules/SCHEDULE_ID_KYRA_YODER?gv=true',
};

/** True when the placeholder SCHEDULE_ID_* token has been replaced with a real iframe URL. */
export function isLiveCalendarUrl(url: string | undefined): boolean {
  return liveCalendar(url);
}
