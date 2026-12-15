/** Foothills' own Google Ads conversions. Loaded only when live tags are on.
 *  Actions stay secondary (observe only) in Ads until Judson makes them primary.
 *  AW-10948671743 stays inside GTM and is not configured here. */
export const FAF_ADS = {
  id: 'AW-17105196132',
  timeoutMs: 1000,
  conversions: {
    book_appointment_click: {
      send_to: 'AW-17105196132/7CBtCK2VzcwdEOSostw_',
      value: 0.0,
      currency: 'USD',
    },
    generate_lead: {
      send_to: 'AW-17105196132/K1hjCKiWzcwdEOSostw_',
    },
    click_to_call: {
      send_to: 'AW-17105196132/kkXACKuWzcwdEOSostw_',
    },
  },
};

/** Fire one conversion. Returns true when the caller must hold a tel: navigation. */
export function fafTrackAds(event, href, deps) {
  var host = deps || globalThis;
  var ads = host.FAF_ADS;
  var spec = ads && ads.conversions && ads.conversions[event];
  var gtag = host.gtag;
  if (!spec || typeof gtag !== 'function') return false;
  var params = { send_to: spec.send_to };
  if (typeof spec.value === 'number') {
    params.value = spec.value;
    params.currency = spec.currency;
  }
  var link = typeof href === 'string' ? href : '';
  if (link.indexOf('tel:') !== 0) {
    gtag('event', 'conversion', params);
    return false;
  }
  var done = false;
  function go() {
    if (done) return;
    done = true;
    if (host.location) host.location.href = link;
  }
  params.event_callback = go;
  gtag('event', 'conversion', params);
  var schedule = host.setTimeout || setTimeout;
  schedule(go, ads.timeoutMs || 1000);
  return true;
}
