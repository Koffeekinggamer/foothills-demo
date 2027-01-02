# Cutover checklist

The GitHub Pages demo stays `noindex,nofollow` and does not load live tags. Nothing here flips the live site. Cloudflare Pages is the production host. Set the production flag only on that production build.

Cloudflare Pages preview: set PUBLIC_SITE_MODE=staging until launch, then production. The preview stays `noindex,nofollow` and does not load live tags.

## The one flag

Either of these, on the **production** build only:

```
PUBLIC_SITE_MODE=production
PUBLIC_ENABLE_LIVE_TAGS=true
```

Leave both unset for the demo (the GitHub Actions workflow does not set them). Town pages (`/amish-furniture-[town]-[state]`) and the hub (`/areas-we-serve`) use this same flag. There is no second switch for indexing. When the production flag is on, the same build:

- serves the site at `https://foothillsamishfurniture.com` with `base: /`
- switches canonicals’ host match, `sitemap.xml`, and `robots.txt` (Allow + sitemap)
- changes the robots meta from `noindex,nofollow` to `index,follow`
- loads GTM `GTM-K29PP6G`, Launchpad `e8b6f8` (GA4 `G-ETJNE4J4YG`), Meta `773532643673688` (including the noscript pixel), Nexstar `foothillsamishfurniture_vfhwumqwmvvsvda9`, Omnisend `65283f058530cf73f8d2ec72`, and Foothills' Google tag `AW-17105196132`
- does not gate the text button. The Webchat snippet (`76756e51-28bc-4ccc-8d29-6c6d6f288881`) loads when someone taps Text us, on the demo and in production, and never auto-opens

Tag order matches the live theme: Launchpad and Omnisend in `<head>`, GTM `<noscript>` then the Meta `<noscript>` image at the start of `<body>`, and GTM, Meta, Nexstar, then `gtag.js` for `AW-17105196132` after `window` `load`. The gtag shim shares `window.dataLayer` with GTM (`window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);}`). A conversion is `gtag('event', 'conversion', {send_to})`. It does not push the GTM event a second time.

`dataLayer` events already on the pages: `click_to_call`, `book_appointment_click`, `directions_click`. `form_submit` fires only after the API returns 200. `generate_lead` fires for the contact page and product inquiry only (not the review form, not the newsletter). With live tags on, those three events also send Foothills Ads conversions:

| Event | send_to |
|---|---|
| `book_appointment_click` | `AW-17105196132/7CBtCK2VzcwdEOSostw_` (value 0.0 USD) |
| `generate_lead` | `AW-17105196132/K1hjCKiWzcwdEOSostw_` |
| `click_to_call` | `AW-17105196132/kkXACKuWzcwdEOSostw_` |

A `tel:` click uses `event_callback` plus a 1 second timeout so the call is not blocked. These conversion actions are secondary (observe only) in Ads until Judson decides to make them primary.

GTM text triggers that stay in the markup: tile text “View furniture”, directions links whose visible label is `Directions` and whose URL starts with `https://maps.google.com/`, form ids `contact-us-page` and `contact_form`, path `/pages/contact-us`.

## Cloudflare Pages preview

Set `PUBLIC_SITE_MODE=staging` until launch, then production. Do not set `PUBLIC_ENABLE_LIVE_TAGS` on the preview. Staging:

- `base: /`, so the site works at the `*.pages.dev` root
- `site` is `CF_PAGES_URL` when Cloudflare sets it, otherwise `https://foothills-site.pages.dev`
- robots meta stays `noindex,nofollow`
- `robots.txt` stays `Disallow: /`
- does not load GTM, Launchpad, Meta, Nexstar, Omnisend, or the Google tag `AW-17105196132`
- form posts stay relative (`/api/contact`, `/api/inquiry`, `/api/newsletter`, `/api/testimonial`, `/api/visualize`, `/api/visualize-photo`, `/api/visualize-lead`), so the Pages Functions still run

## Forms (Cloudflare Pages Functions)

| Form | Endpoint |
|---|---|
| Contact `/pages/contact-us` | `POST /api/contact` |
| Product inquiry (every product page) | `POST /api/inquiry` |
| Footer newsletter | `POST /api/newsletter` |
| Review form | `POST /api/testimonial` |
| Room visualizer preview | `POST /api/visualize` |
| Room visualizer photo check | `POST /api/visualize-photo` |
| Room visualizer lead | `POST /api/visualize-lead` |
| Room visualizer tester reset | `POST /api/visualize-reset` |

Each form has a honeypot (`company_website`) and server-side checks. The browser shows a success or a “please call” message. It does not pretend a send worked.

Set these on the Cloudflare Pages project (runtime env, not `PUBLIC_` build vars):

| Variable | Required | Purpose |
|---|---|---|
| `RESEND_API_KEY` | Yes, for contact, inquiry, reviews, and room visualizer leads | Resend API key |
| `LEAD_FROM_EMAIL` | Yes, with Resend | Verified from-address on the Foothills domain |
| `LEAD_TO_EMAIL` | No | Inbox for leads. Defaults to `travis@foothillsamish.com` |
| `OMNISEND_API_KEY` | Yes, for newsletter | Omnisend API key. Brand id is already `65283f058530cf73f8d2ec72` |
| `TURNSTILE_SECRET_KEY` | No | Runtime secret. When set, a post without a valid Turnstile token is rejected before any email is sent. When unset, verification is skipped and the lead email still sends. |
| `OPENAI_API_KEY` | Yes, for room previews | Primary image edit key for `/api/visualize`. The same key classifies the uploaded photo with `gpt-6-luna` at `/api/visualize-photo`. A classifier error fails open. Preview hosts without a configured image key return a 503 message. |
| `VISUALIZER_TOKEN_SECRET` | Yes, on production and preview | HMAC root for purpose-specific visualizer keys: photo verdict token, unlock cookie, network keys, and the first-preview record. Every visualizer endpoint returns 503 if it is missing. Signing does not fall back to `OPENAI_API_KEY`. |
| `OPENAI_IMAGE_MODEL` | No | Defaults to `gpt-image-2.6-sunburst`. `gpt-image-1` was shut down on October 23, 2026. |
| `OPENAI_IMAGE_QUALITY` | No | Defaults to `high`. Sent as `quality` on OpenAI image edits. |
| `OPENAI_INPUT_FIDELITY` | No | Optional override. When unset, `input_fidelity` is `high` only for `gpt-image-1` and `gpt-image-1.5` and only when the shopper keeps the shown wood and stain. A chosen species or stain sends `low` on those models so the catalog photo color does not stick. GPT-Image-2.x models omit it unless this env is set; a chosen finish still forces `low` if an override is present. |
| `OPENAI_API_BASE` | No | Defaults to `https://api.openai.com`. |
| `XAI_API_KEY` | No | Optional fallback when `OPENAI_API_KEY` is unset, or when `VISUALIZER_PROVIDER=xai`. |
| `XAI_IMAGE_MODEL` | No | Defaults to `grok-imagine-image-2.0`. |
| `XAI_API_BASE` | No | Defaults to `https://api.x.ai`. |
| `VISUALIZER_PROVIDER` | No | `openai` or `xai`. Defaults to OpenAI when `OPENAI_API_KEY` is set. |
| `VISUALIZER_KV` | Yes, for the preview gate | KV binding for the See It in My Space render gate. Each IP gets 1 free preview per UTC day. A successful lead unlocks 5 more, 6 total. When unbound, renders fail closed. |
| `VISUALIZER_TESTER_SECRET` | Preview deploys only | Shared secret for `POST /api/visualize-reset`. The request must send `X-Visualizer-Tester-Secret`. Production and the `main` branch return 404. Team paid renders on preview hosts and non-main Pages branches are allowed for a server-verified staff Access JWT; the tester secret is not required there. Never put the secret in client code. |
| `CF_ACCESS_TEAM_DOMAIN` | Yes, for team APIs | Cloudflare Access team domain, for example `https://your-team.cloudflareaccess.com`. Missing values fail closed with 401. |
| `CF_ACCESS_AUD` | Yes, for team APIs | Access application Audience (AUD) tag. Missing values fail closed with 401. |

`PUBLIC_TURNSTILE_SITE_KEY` is a build variable. Set it on production and preview. Create the widget in Managed mode. Each lead form (contact, product inquiry, footer signup, reviews, and the room visualizer) renders that widget only when the sitekey is present at build time. A build without it leaves the forms as they are and does not show an empty widget.

There is no SMS provider in this repo. A text to (864) 457-2400 is not sent. Leads are email only.

Pages Functions live in `/functions` and run on Cloudflare only. The GitHub Pages demo will show the call-us message because `/api/*` is not there. That is expected.

## Redirects, headers, SEO

- `public/_redirects` is generated by `python3 tools/build_redirects.py <redirect-map.csv>`. Put a rule note on its own `#` line above the rule. Cloudflare Pages ignores a rule with a trailing inline comment (a `#` after the status), so that URL 404s. A destination fragment such as `#cabinetry` stays on the rule, because it is part of the destination. Stay within 2,000 static redirects and 100 dynamic redirects. Keep-same-path rows are not emitted. Appointment URLs go to `/pages/book` (cabinetry products use `#cabinetry`, no query string, so gclid is not replaced). Ads sitelinks: `/collections/bedroom`, `/collections/living-room`, `/collections/office`. `/pages/promotions` and `/pages/21st-anniversary-sale` stay 301s to `/pages/december-sale` in `_redirects` for the GitHub Pages demo. On Cloudflare Pages those two URLs are handled by route Functions, because `_redirects` does not run on a Function route. Through December 31, 2026 the Functions send them to `/pages/december-sale`. After midnight Eastern on January 1, 2027 they go to `/pages/january-sale`. `/pages/december-sale` is a real page through December 31, 2026. The announcement bar switches in the head script on every page. Sale-route Functions cover crawlers and visitors without JavaScript. Rest of the site, including `/api/*` form routes, stays off the promo Functions. `_routes.json` lists only `/api/*`, the sale URLs, and `/sitemap.xml`. Preview with `?promo=december`, `?promo=january`, or `?promo=neutral` on localhost or the Cloudflare `pages.dev` preview. The production domain ignores that query. Do not hide the banner by hand after December 31.
- Intentionally dropped, with no redirect: `/pages/faf-pricing-page` (a builder price sheet), `/pages/name-the-bear` (a naming contest), and `/pages/subscribe` (an old newsletter page). They are not in the sitemap and have no internal links. A 404 is correct. Do not add them back when rebuilding `pages.json` (`tools/build_pages.py` skips those handles).
- Host redirects (`foothillsamish.com`, `www`) cannot be done in `_redirects`. Add Cloudflare Bulk Redirects with **preserve query string** on. The rules are commented at the top of `_redirects`.
- `public/_headers`: nosniff, referrer policy, frame, permissions, short cache for HTML, one-year immutable cache for `/_assets/*` and `/fonts/*`. No `X-Robots-Tag`, so the flag still controls indexing.
- `404.html`, `/search` (client-side, `?q=`), `robots.txt`, `/llms.txt`, and `/llms-full.txt`.
- Production `robots.txt` allows Googlebot, Bingbot, GPTBot, OAI-SearchBot, ChatGPT-User, PerplexityBot, ClaudeBot, Google-Extended, and Applebot-Extended, then `User-agent: *` with `Allow: /`. The demo file is still `Disallow: /`. The text button is on every page. The Podium script loads on the first tap and never auto-opens.
- Open Graph and Twitter tags on every page. JSON-LD adds `Organization` and `WebSite` + `SearchAction`. Product and store images point at files this build emits, not `cdn.shopify.com` or `/cdn/shop/files/`.

## Booking

Edit `src/data/booking.ts` only. Paste each person’s Google Calendar **iframe** URL (`…/appointments/schedules/<id>?gv=true`). Placeholder `SCHEDULE_ID_*` values keep the local click-to-load stand-in. The cabinetry location step and browser Back history are unchanged. `#cabinetry` opens the cabinetry step.

## Catalog: what is in the repo

Snapshot taken 14 Dec 2026 from the public storefront JSON (`/products.json`, `/collections.json`, `/collections/<handle>/products.json`). Read only. Re run it once more before cutover, while Shopify is still up:

```
node tools/build-catalog.mjs
```

`python3 tools/build_catalog.py` calls the same script. After Shopify is turned off, the script cannot run. The committed `src/data/catalog.json` and `public/catalog/*.webp` files are the catalog.

| | In the repo | Live public JSON (14 Dec 2026) |
|---|---|---|
| Collection pages | 51 | 52 collections on `/collections.json` |
| Product records in `catalog.json` | 1,970 | 1,973 from `/products.json` |
| Product pages built | 1,970 | 1,973 published products |
| Image alt text | 1,970 generated, 0 from Shopify | product image `alt` was empty on every published product |

The 3 product gap is the appointment products. They stay redirects, not pages: `/products/appointment` and `/collections/appointment` go to `/pages/book`, and the two cabinetry appointment products go to `/pages/book#cabinetry`. The product sitemap had no other URL without a page.

`collections.json` `products_count` is higher than the product list for 45 collections (for example hardwood 2,154 vs 1,592 returned). Paging `/collections/<handle>/products.json` ends before that count, and a different sort returns the same rows. Those extra rows are not in `/products.json` and not in the product sitemap. McKinley Upholstery is the sharp case: `products_count` is 311, and the live collection page says there are no products. The page exists here with an empty grid. The visible lists match the 11 Dec audit counts.

Product photos are WebP files in `public/catalog/` (about 960px, a 480px thumb when the photo is wide enough, and a 320px card), about 109 MB plus the card files. The site does not hotlink `cdn.shopify.com`. Git LFS is not used, because a Cloudflare Pages build from git would keep LFS pointer files and the photos would 404. One featured image per product matches the page (product photo, plus the existing room photos).

Alt text is generated from the product name and only the material, finish, or view the product data supports. Shopify did not publish a meaningful image alt on this import. Collection heroes keep their alt text, including McKinley, whose hero is a showroom couch photo because the collection has no image of its own.

## Still needs Judson before cutover

1. **`AW-10948671743` is kept as-is in GTM per Judson.** Do not edit the GTM container. Who owns GA4 `G-ETJNE4J4YG` is still open.
2. **Real Google Calendar Appointment Schedule URLs** for Lexi Fordham, Savannah Russel, Kyra Duncan, and (if not reusing MillerBilt) Michael Holladay and Lauren Manzin. File: `src/data/booking.ts`.
3. **Form delivery.** `RESEND_API_KEY`, `LEAD_FROM_EMAIL`, and `OMNISEND_API_KEY` in Cloudflare Pages. Confirm `travis@foothillsamish.com` is still the inbox.
4. **Final catalog refresh.** Run `node tools/build-catalog.mjs` once more before Shopify is turned off. The snapshot in git is from 14 Dec 2026.

Also not in this repo, and not safe to guess: Cloudflare Bulk Redirects for the other hostnames, and any SMS vendor. Promotions and the old anniversary URL still redirect to `/pages/december-sale` through December 31, 2026; after that the live Cloudflare Functions send those visits to `/pages/january-sale`.
