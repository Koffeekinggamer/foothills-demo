/** Holiday accents stay on until midnight Eastern Time on January 4, 2027,
 *  so the New Year ribbon remains through Sunday, January 3.
 *  `?holiday=1` forces them on and `?holiday=0` forces them off, for preview
 *  and for verifying the expired layout without waiting for the cutoff. */

export const HOLIDAY_ENDS_AT = '2027-01-04T00:00:00-05:00';

const END_MS = Date.parse(HOLIDAY_ENDS_AT);

export function holidayQueryOverride(search = '') {
  const raw = String(search ?? '');
  const query = raw.startsWith('?') ? raw.slice(1) : raw;
  const value = new URLSearchParams(query).get('holiday');
  if (value === '1') return true;
  if (value === '0') return false;
  return null;
}

export function isHolidayActive(now = new Date(), search = '') {
  const override = holidayQueryOverride(search);
  if (override !== null) return override;
  const t = now instanceof Date ? now.getTime() : Date.parse(now);
  return Number.isFinite(t) && t < END_MS;
}

/** Blocking head script: same cutoff and query override as isHolidayActive. */
export function holidayBootScript() {
  return `(function(){try{var end=Date.parse(${JSON.stringify(HOLIDAY_ENDS_AT)});var q=null;try{q=new URLSearchParams(location.search).get("holiday")}catch(e){}var on=q==="1"?true:q==="0"?false:Date.now()<end;var html=document.documentElement;if(on){html.setAttribute("data-holiday","on");return}html.removeAttribute("data-holiday");function strip(){document.querySelectorAll("[data-holiday-root]").forEach(function(el){el.remove()})}if(document.body)strip();else document.addEventListener("DOMContentLoaded",strip)}catch(e){}})();`;
}
