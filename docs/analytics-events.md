# GA4 events on the Foothills site

## How events reach GA4

- The production pages configure the site GA4 property **G-HKCHYPDBEJ** (property 283357140, "Foothills Amish Furniture (GA4)") in the head with `gtag('config', ...)`. gtag.js loads through the Google Ads loader (AW-17105196132).
- GTM-K29PP6G also loads, but its container only holds Google Ads conversion tags and ad pixels. It has no GA4 tag.
- gtag only reads `arguments` objects pushed by `gtag(...)`. Plain objects such as `dataLayer.push({ event: "click_to_call" })` are ignored by gtag and are not forwarded by GTM.
- So every GA4 event goes through `gtag('event', name, params)` in `src/data/analytics.mjs`.
- `src/scripts/analytics-bridge.js` loads on every page from `Base.astro`. It wraps `dataLayer.push` and forwards the older site events (listed below) to GA4. It also reports product gallery views.
- On demo and preview builds, and whenever gtag is blocked, every call does nothing.

## Privacy

`sanitizeParams` keeps only the allow-listed keys: entry_source, method, product_slug, product_handle, category, wood, stain, is_two_tone, top_finish, base_finish, duration_bucket, reason, image_type, image_index, mode, cta_location, store_location, form_id, form_name, results.
It drops any value that looks like an email, a phone number, a `data:` URL or base64 image, and any string longer than 100 characters. Names, emails, phones, notes, messages, photos and `link_url` are never sent.

## See It in My Space (`src/scripts/visualizer-client.js`)

| Event | When | Params |
| --- | --- | --- |
| `visualizer_open` | The visualizer boots | entry_source: product_page, home, collection, site, external, campaign, direct |
| `room_photo_added` | A room photo is decoded and shown | method: camera or upload; product_slug |
| `product_selected` | A table is picked, or preselected by `?product=` | product_slug, category (dining-tables), entry_source |
| `wood_selected` | A wood, stain, or "Try another wood" choice changes (once per distinct wood + stain) | product_slug, wood, stain, is_two_tone (true for painted-two-tone) |
| `two_tone_selected` | Painted / Two-Tone is tapped (default top and base) or the top or base combo changes | top_finish, base_finish, product_slug, is_two_tone: true |
| `render_started` | A render request is sent | product_slug, wood, stain, is_two_tone; for two-tone renders also top_finish, base_finish |
| `render_succeeded` | A preview is shown | same as render_started, plus duration_bucket: under_15s, 15_30s, 30_45s, 45_60s, over_60s |
| `render_failed` | A render fails, times out, or is cancelled | same as render_started, plus reason: needs_lead, daily_cap, quota_paused, visitor_cap, budget, prefix_cap, daily_limit, rate_limited, timeout, cancelled, network, http_<status>, unknown |
| `preview_limit_reached` | The server answers 429 or asks for the lead form | product_slug, reason |
| `compare_slider_used` | The compare slider moves, once per finished render | product_slug |
| `show_original_toggled` | "Show original only" cycles | product_slug, mode: before, after, split |
| `unlock_form_submitted` | The lead form succeeds while it is in unlock mode (after the free preview limit) | product_slug, wood, stain |
| `hires_requested` | The lead form succeeds while it offers the full-resolution photo | product_slug, wood, stain |
| `visualizer_book_visit` / `visualizer_call` / `visualizer_text` | Book a visit, Call, or Text us is clicked with `data-cta-location="visualizer"` | product_slug, cta_location |

### Two-tone top/base picker

Two-tone `render_started`, `render_succeeded`, and `render_failed` events also include `top_finish` and `base_finish`, using the same finish ids as `two_tone_selected`.

The Wood step calls `trackTwoToneSelected` when Painted / Two-Tone is tapped and again whenever the top or base combo changes. `top_finish` is the top species id when the top stain is Natural, or `species:stain` when a stain is chosen. `base_finish` is the base id (`black`, `antique-white`, `white`, `gray`, or a stain id).

```js
import { trackTwoToneSelected } from '../data/analytics.mjs';

trackTwoToneSelected({ top: topFinishId, base: baseFinishId, productSlug: selected.handle }, window);
```

This sends `two_tone_selected` with `top_finish`, `base_finish`, `product_slug` and `is_two_tone: true`. Pass finish ids, never free text. If the picker runs outside a module, the same function is not on `window`; import it.

## Product pages

| Event | When | Params |
| --- | --- | --- |
| `product_image_view` | The product page loads (first image), and each gallery thumbnail click | product_slug, image_type, image_index (1-based) |

`image_type` comes from `data-image-type` on the main gallery and on each thumbnail. It is `builder_photo` today. When generated room photos join the gallery, set `roomScene: true` on that image in the product's `images` list (see `src/data/product-gallery.mjs`). The page then renders `data-image-type="room_scene"`.

## Older site events now forwarded to GA4

book_appointment_click, click_to_call, directions_click, map_load, outbound_millerbilt, request_info_click, see_it_in_my_space_click, shop_click, text_us_click, view_furniture_click, podium_open, form_submit (form_id, form_name, product_handle), generate_lead (contact page and product inquiry forms), collection_filter (results only).

Booked visits happen inside the embedded Google Calendar iframe on /pages/book, so the site cannot see a completed booking. `book_appointment_click` measures intent to book.

## Staff visualizer (/team/visualizer, PR #64)

PR #64 is not changed. When it merges, send the same events through `trackEvent` from `src/data/analytics.mjs`, and add `surface: "staff"` only if that key is added to the allow-list. Staff pages sit behind the staff login, so consider whether staff traffic should be excluded with an internal-traffic filter in GA4.

## GA4 admin setup

Event-scoped custom dimensions: product_slug, wood, stain, top_finish, base_finish, entry_source, image_type, reason (plus method, category, duration_bucket, is_two_tone, mode, cta_location, form_name if reports need them).
Key events: unlock_form_submitted, hires_requested, visualizer_book_visit, generate_lead, form_submit, click_to_call, text_us_click, book_appointment_click.
