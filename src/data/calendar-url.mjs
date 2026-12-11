const LIVE = /^https:\/\/calendar\.google\.com\/calendar\/appointments\/schedules\/[A-Za-z0-9_-]+/;

/** True when SCHEDULE_ID_* has been replaced with a real Google Calendar iframe URL. */
export function isLiveCalendarUrl(url) {
  if (!url || url.includes('SCHEDULE_ID_')) return false;
  return LIVE.test(url);
}
