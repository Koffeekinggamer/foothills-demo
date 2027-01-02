/** GA4 event helper for the Foothills site.
 *
 *  Events go out through gtag('event', name, params). The site's older events are
 *  pushed to dataLayer as plain objects, which gtag ignores and which GTM does not
 *  forward to GA4 (the GTM container has no GA4 tag). gtag() calls are the only
 *  path that reaches the site GA4 property G-HKCHYPDBEJ.
 *
 *  When gtag is absent (demo and preview builds, blocked scripts) every call is a
 *  no-op. Params are allow-listed and scrubbed so names, emails, phones, photo
 *  data, and free-text notes never leave the page.
 */

export const ANALYTICS_EVENTS = Object.freeze([
  // See It in My Space
  'visualizer_open',
  'room_photo_added',
  'product_selected',
  'wood_selected',
  'two_tone_selected',
  'render_started',
  'render_succeeded',
  'render_failed',
  'preview_limit_reached',
  'compare_slider_used',
  'show_original_toggled',
  'unlock_form_submitted',
  'hires_requested',
  'visualizer_book_visit',
  'visualizer_call',
  'visualizer_text',
  // Product pages
  'product_image_view',
]);

/** Older site events pushed to dataLayer by public/site.js and public/collection.js. */
export const LEGACY_EVENTS = Object.freeze([
  'book_appointment_click',
  'click_to_call',
  'directions_click',
  'map_load',
  'outbound_millerbilt',
  'request_info_click',
  'see_it_in_my_space_click',
  'shop_click',
  'text_us_click',
  'view_furniture_click',
  'podium_open',
  'form_submit',
  'generate_lead',
  'collection_filter',
]);

/** Param keys that may be sent. Anything else is dropped. */
export const ALLOWED_PARAMS = Object.freeze([
  'entry_source',
  'method',
  'product_slug',
  'product_handle',
  'category',
  'wood',
  'stain',
  'is_two_tone',
  'top_finish',
  'base_finish',
  'duration_bucket',
  'reason',
  'image_type',
  'image_index',
  'mode',
  'cta_location',
  'store_location',
  'form_id',
  'form_name',
  'results',
]);

const ALLOWED = new Set(ALLOWED_PARAMS);
const EVENTS = new Set([...ANALYTICS_EVENTS, ...LEGACY_EVENTS]);
const MAX_VALUE_LENGTH = 100;
const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/;
const DATA_URL = /^\s*data:/i;
const BASE64_BLOB = /^[A-Za-z0-9+/=]{40,}$/;

function looksLikePhone(value) {
  const digits = value.replace(/\D/g, '');
  return digits.length >= 7 && /^[\d\s()+.\-]+$/.test(value);
}

function cleanValue(value) {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
  if (typeof value !== 'string') return undefined;
  const text = value.trim();
  if (!text || text.length > MAX_VALUE_LENGTH) return undefined;
  if (EMAIL.test(text) || DATA_URL.test(text) || BASE64_BLOB.test(text) || looksLikePhone(text)) return undefined;
  return text;
}

/** Keep only allow-listed keys whose values are short, non-personal scalars. */
export function sanitizeParams(params) {
  const out = {};
  if (!params || typeof params !== 'object' || Array.isArray(params)) return out;
  for (const key of Object.keys(params)) {
    if (!ALLOWED.has(key)) continue;
    const value = cleanValue(params[key]);
    if (value !== undefined) out[key] = value;
  }
  return out;
}

function send(name, params, host) {
  const gtag = host && host.gtag;
  if (typeof gtag !== 'function') return false;
  try {
    gtag('event', name, sanitizeParams(params));
    return true;
  } catch {
    return false;
  }
}

/** Send one registered GA4 event. Returns true only when gtag accepted the call. */
export function trackEvent(name, params = {}, host = globalThis) {
  if (typeof name !== 'string' || !EVENTS.has(name)) return false;
  return send(name, params, host);
}

/** Forward an older dataLayer object push ({ event, ... }) to GA4. link_url and filters are never sent. */
export function forwardLegacyEvent(entry, host = globalThis) {
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return false;
  const name = entry.event;
  if (typeof name !== 'string' || !LEGACY_EVENTS.includes(name)) return false;
  return send(name, entry, host);
}

export function durationBucket(ms) {
  const n = Number(ms);
  if (!Number.isFinite(n) || n < 0) return 'unknown';
  if (n < 15000) return 'under_15s';
  if (n < 30000) return '15_30s';
  if (n < 45000) return '30_45s';
  if (n < 60000) return '45_60s';
  return 'over_60s';
}

/** Where a visualizer visit started: product_page, home, collection, site, external, campaign, or direct. */
export function entrySource({ search = '', referrer = '', origin = '' } = {}) {
  let query;
  try { query = new URLSearchParams(search); } catch { query = new URLSearchParams(); }
  if (query.get('product')) return 'product_page';
  if (query.get('utm_source') || query.get('utm_medium') || query.get('utm_campaign')) return 'campaign';
  if (!referrer) return 'direct';
  let ref;
  try { ref = new URL(referrer); } catch { return 'direct'; }
  if (origin && ref.origin !== origin) return 'external';
  const path = ref.pathname.replace(/\/+$/, '') || '/';
  if (path.includes('/products/')) return 'product_page';
  if (path === '/' || path === '/foothills-demo') return 'home';
  if (path.includes('/collections')) return 'collection';
  return 'site';
}

const LIMIT_CODES = new Set(['daily_cap', 'quota_paused', 'visitor_cap', 'budget', 'prefix_cap', 'daily_limit']);

/** Short failure code for render_failed. Server error text is never used. */
export function renderFailureReason({ status, code, needsLead, aborted, timedOut, network } = {}) {
  if (needsLead || code === 'needs_lead') return 'needs_lead';
  if (typeof code === 'string' && LIMIT_CODES.has(code)) return code;
  if (timedOut || code === 'timeout' || status === 504) return 'timeout';
  if (aborted) return 'cancelled';
  if (status === 429) return 'rate_limited';
  if (network) return 'network';
  if (typeof status === 'number' && status > 0) return 'http_' + status;
  return 'unknown';
}

/**
 * Two-tone picker hook. Call when the shopper has chosen both a top and a base finish.
 * Sends two_tone_selected with top_finish, base_finish, and the table's product_slug.
 * See docs/analytics-events.md.
 */
export function trackTwoToneSelected({ top, base, productSlug } = {}, host = globalThis) {
  return trackEvent('two_tone_selected', {
    top_finish: top,
    base_finish: base,
    product_slug: productSlug,
    is_two_tone: true,
  }, host);
}
