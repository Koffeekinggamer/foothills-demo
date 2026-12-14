# Audit: search, AI answers, design, and accessibility

Audit of the Astro demo on `main` (commit `9323a48`), then the fixes in this branch. Nothing here changes DNS, Shopify, or the live domain. The demo build still leaves `PUBLIC_SITE_MODE` unset, so every HTML page stays `noindex,nofollow`.

Measurements are against `npm run build` served by `serve.mjs` at `http://localhost:4321/foothills-demo/`. Lighthouse used headless Chrome, mobile (simulated throttling) and desktop. axe-core ran WCAG 2.0 A, 2.0 AA, 2.1 AA, and 2.2 AA in the rendered page.

## Lighthouse

SEO stays in the high 60s on this demo because the pages are intentionally `noindex` and the local server also sends `X-Robots-Tag: noindex`. That audit is `is-crawlable`. Production mode flips the meta tag to `index,follow` and serves an allow-all `robots.txt`. That path is covered by `tools/seo.test.mjs` and is not turned on in this build.

### Before

| Page | Form | Perf | A11y | Best practices | SEO | LCP | CLS | TBT |
|---|---|---:|---:|---:|---:|---|---|---|
| Home | Mobile | 89 | 100 | 100 | 69 | 3.0 s | 0 | 20 ms |
| Home | Desktop | 100 | 100 | 100 | 69 | 0.5 s | 0.001 | 0 ms |
| Collection (dining benches) | Mobile | 100 | 100 | 100 | 69 | 1.4 s | 0 | 20 ms |
| Collection | Desktop | 100 | 100 | 100 | 69 | 0.3 s | 0 | 0 ms |
| Product (West Lake bench) | Mobile | 100 | 100 | 100 | 69 | 1.4 s | 0 | 20 ms |
| Product | Desktop | 100 | 100 | 100 | 69 | 0.7 s | 0 | 0 ms |
| Town stand-in (Greenville page) | Mobile | 100 | 100 | 100 | 69 | 1.4 s | 0 | 20 ms |
| Town stand-in | Desktop | 100 | 100 | 100 | 69 | 0.7 s | 0.001 | 0 ms |
| Book | Mobile | 97 | 100 | 100 | 69 | 2.5 s | 0 | 40 ms |
| Book | Desktop | 100 | 100 | 100 | 69 | 0.6 s | 0.045 | 0 ms |
| Contact | Mobile | 100 | 100 | 100 | 69 | 0.8 s | 0.006 | 30 ms |
| Contact | Desktop | 100 | 100 | 100 | 69 | 0.4 s | 0.001 | 0 ms |

Home mobile was the only score under 95. The LCP image itself is a 58 KB AVIF. The heavy requests on that run were Podium's `widget.js` (261 KB) and the LaunchDarkly stream it opens (393 KB). FCP and LCP were both 3.0 s.

### After

Same pages, same Lighthouse settings, after Podium was moved to `window` `load` and the copy and markup fixes landed.

| Page | Form | Perf | A11y | Best practices | SEO | LCP | CLS | TBT |
|---|---|---:|---:|---:|---:|---|---|---|
| Home | Mobile | 100 | 100 | 100 | 69 | 0.8 s | 0 | 60 ms |
| Home | Desktop | 100 | 100 | 100 | 69 | 0.4 s | 0 | 0 ms |
| Collection (dining benches) | Mobile | 100 | 100 | 100 | 69 | 1.5 s | 0 | 60 ms |
| Collection | Desktop | 100 | 100 | 100 | 69 | 0.3 s | 0 | 0 ms |
| Product (West Lake bench) | Mobile | 100 | 100 | 100 | 69 | 1.4 s | 0 | 60 ms |
| Product | Desktop | 100 | 100 | 100 | 69 | 0.3 s | 0 | 0 ms |
| Town stand-in (Greenville page) | Mobile | 100 | 100 | 100 | 69 | 1.4 s | 0 | 80 ms |
| Town stand-in | Desktop | 100 | 100 | 100 | 69 | 0.4 s | 0 | 0 ms |
| Book | Mobile | 99 | 100 | 100 | 69 | 1.7 s | 0 | 80 ms |
| Book | Desktop | 100 | 100 | 100 | 69 | 0.4 s | 0 | 0 ms |
| Contact | Mobile | 100 | 100 | 100 | 69 | 0.8 s | 0.005 | 60 ms |
| Contact | Desktop | 100 | 100 | 100 | 69 | 0.4 s | 0.001 | 0 ms |

Home mobile performance moved from 89 to 100. LCP moved from 3.0 s to 0.8 s. Book mobile moved from 97 to 99, and its desktop layout shift dropped from 0.045 to 0. SEO remains 69 because the demo is `noindex`. That is the intended cap until the production flag is set.

The dedicated town template lives on PR #15, not on this branch. The Greenville local page is the stand-in measured here.

## axe

Before, on the rendered home, dining benches, West Lake bench, a Smith Brothers sofa, Greenville, book, contact, search, FAQ, and the 404: **0 violations**.

After, same ten pages: **0 violations**.

Lighthouse accessibility was already 100 on every measured page. The axe run agrees. Contrast of the forest accent `#3F5641` on the paper background `#FAF8F4` is 7.56:1. White on that forest is 8.02:1. Muted text `#5E5850` on paper is 6.63:1.

## JSON-LD

A parser walked all 465 HTML pages in `dist/` after the fixes.

| Check | Result |
|---|---|
| Blocks that failed to parse | 0 |
| `price`, `priceRange`, `aggregateRating`, or `reviewRating` | 0 |
| `FurnitureStore` + `LocalBusiness` with name, phone, address, geo, hours, and sameAs for Facebook, Instagram, and Pinterest | 465 pages |
| `WebSite` + `SearchAction` `urlTemplate` | 465 pages |
| `BreadcrumbList` with positions 1..n | 463 pages (home and the 404 have no breadcrumb, which matches the page) |
| `FAQPage` with a question and an answer | the FAQ page only |
| `ItemList` | 51 (collections, plus the home dining list) |
| `Product` nodes, including those nested in lists | 1,140, none with a price |

Product offers stay `MadeToOrder` with no price, because the site says to ask for a quote. Google's product rich-result test will not award a price snippet. That is the honest result.

## Findings

| # | Area | Severity | Status | Evidence |
|---|---|---|---|---|
| 1 | 214 document titles were over 60 characters (longest 92). | High | Fixed | Decoded titles in `dist/` are now all 60 or under, and unique. `pageTitle()` in `src/data/seo.mjs`. |
| 2 | 134 meta descriptions were over 160 characters (longest 235). Home was 178. | High | Fixed | Decoded descriptions are now all 160 or under. Home is 156. |
| 3 | Every product meta description said "Amish-made", including Smith Brothers, which is not tagged `Amish-Made`. | High | Fixed | Meta and the product note now say "This piece is not Amish made." only when that tag is absent. 40 products, all Smith Brothers. |
| 4 | Review cards exposed `aria-label="5 out of 5 stars"` and five star icons. The quotes in `src/data/site.ts` have no ratings. | High | Fixed | Stars removed. The quotes and names stay. |
| 5 | `FurnitureStore` published `priceRange: "$$"`, which is not on the page. | Medium | Fixed | Removed. No price field remains in JSON-LD. |
| 6 | Local landing pages emitted a second `FurnitureStore` with `@id` `.../#store` and `url` set to that landing page, which can overwrite the showroom entity. | High | Fixed | Those pages are `AboutPage` and point `about` at `#store`. |
| 7 | No `/llms.txt`. | High | Fixed | `/llms.txt` and `/llms-full.txt`, also listed in `sitemap.xml`. Facts are the address, hours, owners, Ohio and Indiana origin, nationwide shipping, no cart, and the FAQ lead times. |
| 8 | Production `robots.txt` allowed `User-agent: *` but did not name AI crawlers. | Medium | Fixed | Production mode names Googlebot, Bingbot, GPTBot, OAI-SearchBot, ChatGPT-User, PerplexityBot, ClaudeBot, Google-Extended, and Applebot-Extended, each with `Allow: /`. The demo file is still `Disallow: /`. |
| 9 | Home mobile performance 89, LCP 3.0 s, with Podium and LaunchDarkly on the critical path. | High | Fixed | Podium still loads on every page, including the demo, and still does not auto-open. The script tag is inserted on `window` `load` instead of during parse. The text button still falls back to `sms:` if the bubble is missing. After scores are in the table above. |
| 10 | Book, contact, team, sale, search, sitemap, and the rooms index had visible breadcrumbs and no `BreadcrumbList`. | Medium | Fixed | JSON-LD matches the visible trail. |
| 11 | Shipping and terms jumped from `h1` to `h3` because a section with no heading rendered its cards as `h3`. | Medium | Fixed | Those cards are `h2`. A rescan found no skipped levels. |
| 12 | Key buying facts were easy to miss: no online cart, order by phone or the contact form, nationwide shipping. | Medium | Fixed | A sentence on the home hero, the footer, `/llms.txt`, and a fact list on the FAQ. Lead times match the published FAQ (3 to 16 weeks, most in 8 to 10, in-stock white glove usually within 10 days). |
| 13 | The trust strip said "Amish-built" with no qualifier. The home page already said "primarily". | Medium | Fixed | The strip now says "Primarily Amish-built in Ohio and Indiana". |
| 14 | The rooms index said every piece is solid hardwood. | Medium | Fixed | Copy now says most wood pieces are, and that pieces that are not Amish made are labeled. |
| 15 | Product inquiry promised a reply "within one business day". That interval is not in the FAQ or the captured pages. | Medium | Fixed | The sentence no longer states a reply time. |
| 16 | Cabinetry title was 68 characters. | Medium | Fixed | "MillerBilt Cabinetry in Landrum and Charleston \| Foothills" is 58. |
| 17 | `SearchAction` used the older string target. | Low | Fixed | `EntryPoint` with `urlTemplate`. |
| 18 | Product Open Graph image was always the storefront. | Low | Fixed | Product pages use the product photo and `og:type` `product`. |
| 19 | Header search removed the focus outline. The border color change was easy to miss. | Low | Fixed | Focus uses the forest focus ring. axe was already clean. |
| 20 | Desktop mega menu had no `aria-expanded`. | Low | Fixed | The parent link exposes `aria-haspopup` and `aria-expanded`, updated on hover and keyboard focus. Escape returns focus to the parent link. |
| 21 | FAQ hours were "Monday –Saturday" and the damage answer still named `843-371-4636` in the source. The page already swapped that phone at render. | Low | Fixed | Hours read "Monday through Saturday". `llms-full.txt` uses the showroom number. |
| 22 | One `h1` per page, canonicals on the production origin, skip link, `main`, alt attributes, self-hosted Source Serif 4 and Inter (about 50 KB and 25 KB, `font-display: swap`). | Info | Already in good shape | Confirmed on the before HTML scan. Fonts were not replaced. |
| 23 | hreflang. | Info | Not needed | One language, US English. |
| 24 | Search results for `?q=` are rendered in the browser. A static build cannot read the query. | Info | Left as is | The search page, room links, and every product page are server-rendered HTML. The index is a JSON script in the page, not a client-only fetch. |
| 25 | A collection that lists every product on one page is too heavy once the full catalog is in. Amish hardwood furniture alone is 1,592 products. | Medium | Fixed | Each collection page lists 48 products. Later pages are real links, `/collections/[handle]/page/2` and so on. The `ItemList` on each page matches the products on that page. |
| 26 | Live Shopify URLs with no page and no redirect: `/pages/faf-pricing-page` (a builder price sheet), `/pages/name-the-bear` (a naming contest), `/pages/subscribe` (newsletter). | Medium | Needs Judson | Do not invent a price page or revive the contest. A redirect for subscribe is reasonable but was not guessed. |
| 27 | Shipping copy said "anywhere in the world" on the shipping page and "around the world" under "We ship anywhere" on the delivery promise. | Medium | Fixed | Judson confirmed nationwide shipping. Both lines now say nationwide, matching the FAQ and `/llms.txt`. |
| 28 | Greenville, Spartanburg, and Asheville pages on `main` still say every piece is Amish-made. | Medium | Follow-up on PR #15 | That pull request replaces those three pages. Editing `src/data/local.ts` here would conflict with a deletion. Notes for that PR are below. |
| 29 | The full catalog was not in this branch when the first audit ran. | High | Fixed | PR #17 is on main. This branch was rebased onto it. Product and collection templates keep the catalog image path, `pieceClaimsAmish`, and the alt-text check, and they call `productPageTitle()`, `productMetaDescription()`, and `metaDescription()` again. |
| 30 | Real star ratings, review quotes beyond the four already captured, and any award or "years in business" line. | Info | Needs Judson | Not invented. The four quotes stay, without stars. |

## PR #15 town pages

Reviewed `cursor/town-landing-pages-f37e` (PR #15). Not modified from this branch.

What is in good shape:

- 25 town titles and descriptions are within length. Copy has no em dashes or en dashes.
- H1 is `Amish Furniture in [Town], [ST]`. NAP in the page and in `townStoreLd` is the Landrum showroom, not a store in that town.
- Booking and phone are above the fold and repeated. "Email us" goes to the contact form. Nationwide shipping is stated. There is no cart language.
- The three old `/pages/amish-furniture-*` URLs redirect, and `LOCAL` is empty so the sitemap does not list both copies.
- The lead-time sentence matches the FAQ: most custom orders ship in about 8 to 10 weeks.

Fix on that branch before merge:

- `townStoreLd` repeats `FurnitureStore` / `LocalBusiness` with `@id` `https://foothillsamishfurniture.com/#store` and `areaServed` set to only that town. `Base.astro` already emits the same `@id` with every town in `areaServed`. On a town page the narrower `areaServed` can win when the two nodes merge. Drop `townStoreLd` from the page graph, or give it a different `@id` that does not replace the showroom. The visible NAP can stay.
- Each town page embeds a Google Maps iframe. Contact uses a click-to-load facade so the map is not on the critical path. The iframe will cost LCP and best-practices on those URLs. Keep it only if an always-on embed is required. Otherwise use the existing `[data-facade]` map.

## What still needs Judson

1. Whether to redirect `/pages/faf-pricing-page`, `/pages/name-the-bear`, and `/pages/subscribe`, and to where.
2. Real review text and star ratings, if the cards should show ratings again. The current quotes do not include a score.
3. Anything already listed in `CUTOVER.md`: calendar URLs, Resend and Omnisend keys, and who owns the Google Ads conversion id.

Nationwide shipping is confirmed. The shipping page and the delivery promise both say nationwide.

## Full catalog, after rebasing onto PR #17

The catalog import added 1,970 products and 51 collections. Rebasing kept that data, `tools/check-alts.mjs`, and the catalog's own Amish check. SEO titles, descriptions, and the "not Amish made" label were put back on the new templates. Large collections now paginate at 48 products per page.

| Check | Catalog templates, before these fixes | After |
|---|---|---|
| Product titles over 60 characters, using `Title \| Foothills Amish Furniture` | 882 of 1,970 | 0 of 2,160 HTML pages |
| Product descriptions over 160 characters, using the old "Amish-made" sentence | 331 of 1,970 | 0 of 2,160 HTML pages |
| HTML pages in the build |  | 2,160 |
| JSON-LD parse errors, prices, or ratings |  | 0 |
| One `h1` per page |  | 2,160 of 2,160 |
| Smith Brothers pieces labeled "not Amish made" | The catalog template did not say this | 247 of 247 |
| Amish hardwood collection on one page | 1,592 product cards | 48 cards, with a link to page 2 of 34 |
| `npm run build` plus the alt-text check |  | 16 seconds. 2,122 catalog pages, 63,644 images, 0 alt problems |
| Lighthouse mobile, Madison tall dresser |  | Performance 99, accessibility 100, best practices 100, SEO 69. LCP 1.2 s, CLS 0 |
| Lighthouse mobile, Amish hardwood furniture page 1 |  | Performance 100, accessibility 100, best practices 100, SEO 69. LCP 1.0 s, CLS 0 |
| axe on the dresser, a Smith Brothers sectional, hardwood pages 1 and 2, and Smith Brothers upholstery |  | 0 violations |

SEO remains 69 because the demo is `noindex`.
