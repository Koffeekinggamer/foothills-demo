# foothills-demo (main @ 52bc73b) vs live foothillsamish.com collections audit

Generated 2026-12-11 (ET). Live data pulled from https://foothillsamish.com (Shopify public JSON; HTML pages 301-redirect to canonical https://foothillsamishfurniture.com).

## Headline counts

- Live collections: **52** (collections.json). Demo collections: **47** (5 rooms + 42 sub-collections).
- Missing from demo: **5** (amish-hardwood-furniture, amish-upholstery, appointment, mckinley-upholstery, smith-brothers-upholstery). Extra in demo: **0**.
- Nav group / hierarchy mismatches (Dining, Bedroom, Living, Office, Outdoor): **0**. Sub-collection membership, order and labels match the live mega menu 1:1 for all 5 rooms.
- Collection hero images reused: **35 of 47 demo collections share a hero image with another collection** (14 images reused; only 26 distinct hero images serve 47 collections; 21 surplus duplicate uses).
- Product membership: all demo sample products are real live members (0 wrong-collection). Demo 'total' equals the live ADMIN products_count in 47/47 but equals the STOREFRONT-VISIBLE count in only 5/47 (section b).
- The live site itself reuses the same image file on 3 pairs of collections (section c). Replacements chosen so the final set is 100% unique (sha256-verified, 50/50).

## a) Collections: missing / extra / nav-group differences

| Live handle | Live title | Admin count | Storefront-visible | Status in demo |
|---|---|---|---|---|
| amish-hardwood-furniture | Amish Hardwood Furniture | 2154 | 1592 | MISSING. Not in main nav; live catch-all across rooms, has image, 1592 visible products. |
| amish-upholstery | Amish Upholstery | 17 | 17 | MISSING. Not in nav; 17 products, has image. |
| appointment | Appointment | 1 | 1 | MISSING but ignore: utility collection for booking (1 product, no image). |
| mckinley-upholstery | McKinley Upholstery | 311 | 0 | MISSING but nothing to build: 311 admin, 0 storefront-visible products and no collection image (live page is empty). |
| smith-brothers-upholstery | Smith Brothers Upholstery | 319 | 247 | MISSING. Not in nav; 247 visible products (319 admin), has image. |

Nav groups (live mega menu, see live-nav-groups.json) vs demo tree: **identical** for Dining (9 collection links), Bedroom (8), Living (11), Office (8), Outdoor (6). Live also lists two page links in Dining (Live Edge Furniture, Rustic Wood Furniture); demo already carries both. Other differences:
- Live Living group labels sofas-loveseats "Couches & Loveseats" (the collection title itself is "Sofas & Loveseats"). Demo uses "Couches & Loveseats" for label and title, so only the title differs from live.
- Descriptions differ from live for living-room-collections, living-room-furniture, occasional-tables, ottomans, sofas-loveseats (demo wording edits, e.g. couch vs sofa). No other title/description differences.
- Live mega menu shows TWO visuals per room (room image + first sub-collection image: Dining Collections, Bedroom Collections, Living Room Collections, Office Collections, Benches) plus "Shop all X"; demo shows one image per room (heroFor(room)). Exact live visual URLs are in live-nav-groups.json.
- Live top-level order: Custom Cabinetry, Dining, Bedroom, Living, Office, Outdoor, Customize, About Us; demo matches (its label is "About").

## b) Product-membership counts (live vs demo)

Demo catalog.json stores only a small sample per collection (rooms 24, subs ~5, benches 34) and a "total" copied from the live ADMIN count. The live storefront (collections/<h>/products.json and the HTML grid; verified: sofas-loveseats grid shows 45) lists published products only, which is lower. Wherever Demo total > Storefront, the demo overstates the count.

| Collection | Live storefront | Live admin | Demo total | Demo products listed | Demo total vs storefront |
|---|---|---|---|---|---|
| amish-bedroom-furniture | 399 | 554 | 554 | 24 | +155 |
| amish-dining-room-furniture | 593 | 929 | 929 | 24 | +336 |
| amish-office-furniture | 255 | 303 | 303 | 24 | +48 |
| amish-outdoor-furniture | 86 | 97 | 97 | 24 | +11 |
| bedroom-accent-furniture | 26 | 30 | 30 | 5 | +4 |
| bedroom-armoires-wardrobes | 24 | 34 | 34 | 5 | +10 |
| bedroom-sets | 28 | 38 | 38 | 5 | +10 |
| beds | 57 | 97 | 97 | 5 | +40 |
| bookcases-book-cabinets | 68 | 81 | 81 | 5 | +13 |
| buffets | 56 | 84 | 84 | 4 | +28 |
| chest-of-drawers | 83 | 122 | 122 | 5 | +39 |
| chests-trunks | 9 | 12 | 12 | 6 | +3 |
| credenzas | 24 | 32 | 32 | 5 | +8 |
| curio-cabinets | 13 | 14 | 14 | 6 | +1 |
| desks | 81 | 94 | 94 | 5 | +13 |
| dining-benches | 37 | 43 | 43 | 34 | +6 |
| dining-chairs | 328 | 453 | 453 | 5 | +125 |
| dining-sets | 40 | 84 | 84 | 5 | +44 |
| dining-tables | 88 | 165 | 165 | 6 | +77 |
| dressers | 59 | 78 | 78 | 5 | +19 |
| entertainment-centers | 20 | 24 | 24 | 6 | +4 |
| file-cabinets | 28 | 31 | 31 | 5 | +3 |
| hutches | 32 | 73 | 73 | 5 | +41 |
| islands | 4 | 13 | 13 | 1 | +9 |
| living-room-accent-furniture | 109 | 117 | 117 | 6 | +8 |
| living-room-chairs-recliners | 83 | 256 | 256 | 5 | +173 |
| living-room-collections | 40 | 53 | 53 | 5 | +13 |
| living-room-furniture | 627 | 1081 | 1081 | 24 | +454 |
| mattresses | 16 | 16 | 16 | 5 | = |
| nightstands | 74 | 104 | 104 | 5 | +30 |
| occasional-tables | 129 | 143 | 143 | 6 | +14 |
| office-chairs | 24 | 37 | 37 | 5 | +13 |
| office-furniture-collections | 18 | 21 | 21 | 5 | +3 |
| office-hutches | 10 | 12 | 12 | 4 | +2 |
| office-tables | 10 | 10 | 10 | 5 | = |
| ottomans | 96 | 169 | 169 | 6 | +73 |
| poly-outdoor-benches | 7 | 7 | 7 | 3 | = |
| poly-outdoor-chairs | 15 | 17 | 17 | 4 | +2 |
| poly-outdoor-furniture-accessories | 9 | 9 | 9 | 4 | = |
| poly-outdoor-rockers-gliders | 26 | 27 | 27 | 4 | +1 |
| poly-outdoor-swings | 10 | 10 | 10 | 4 | = |
| poly-outdoor-tables | 15 | 16 | 16 | 4 | +1 |
| reclaimed-wood-dining-furniture | 133 | 162 | 162 | 6 | +29 |
| rockers-gliders | 17 | 21 | 21 | 6 | +4 |
| sofas-loveseats | 45 | 198 | 198 | 6 | +153 |
| tv-stands-media-consoles | 74 | 84 | 84 | 5 | +10 |
| wine-cabinets | 16 | 18 | 18 | 6 | +2 |

- Demo sample products not actually in the live collection: **0**. Products whose 'primary' collection does not contain them live: **0**.
- Demo total != live storefront count in **42 of 47** collections; matching: mattresses, office-tables, poly-outdoor-benches, poly-outdoor-furniture-accessories, poly-outdoor-swings. Fix: use products_count_storefront_visible from live-collections.json, or import the full handle lists (all in live-collections.json).
- The demo renders only a sample of each collection (e.g. sofas 5 of 198), so live product sets are not fully represented; complete per-collection handle/title/image lists are in live-collections.json.

## c) Reused collection images in demo, and unique replacements

Demo collection hero = heroFor() in src/data/collhero.ts: rooms use pool[0]; sub-collections without a SPECIFIC entry rotate through their room pool at (index+1) mod 5, so 5 photos must serve 6-11 sub-collections. Reused images:

| Demo hero image | Used by |
|---|---|
| dining-showroom | hutches, amish-dining-room-furniture (2x) |
| room-dining | islands, dining-tables (2x) |
| room-bedroom | bedroom-accent-furniture, dressers, mattresses (3x) |
| bedroom-showroom | bedroom-armoires-wardrobes, nightstands (2x) |
| bedroom-four-post | beds, chest-of-drawers, amish-bedroom-furniture (3x) |
| living-sofa | living-room-collections, living-room-accent-furniture, tv-stands-media-consoles (3x) |
| showroom-014 | chests-trunks, ottomans (2x) |
| showroom-012 | curio-cabinets, rockers-gliders (2x) |
| room-living | entertainment-centers, living-room-furniture (2x) |
| tile-office | office-furniture-collections, office-chairs, credenzas, office-hutches (4x) |
| office-nook | bookcases-book-cabinets, office-tables (2x) |
| live-edge-desk | desks, file-cabinets, amish-office-furniture (3x) |
| outdoor-rockers | poly-outdoor-benches, poly-outdoor-rockers-gliders, poly-outdoor-tables (3x) |
| tile-outdoor | poly-outdoor-swings, poly-outdoor-furniture-accessories (2x) |

**14 images reused; 35 collections affected; 21 surplus duplicate uses.** The other 12 collections already have a unique hero (via SPECIFIC overrides).

Product-card images shared across collections: almanzo-wine-amish-reclaimed-wood-server.jpg in ['amish-dining-room-furniture', 'reclaimed-wood-dining-furniture']; toy-box.jpg in ['living-room-accent-furniture', 'living-room-furniture'].

### Live ground truth for images

- 50 of 52 live collections have a collection image (none: appointment, mckinley-upholstery). They are wide banners (~1600x560-588; a few 1024 wide) used on live collection pages and the mega menu.
- All 50 live URLs are distinct, but **3 pairs are byte-identical files on live** (same picture uploaded twice): chest-of-drawers = nightstands; dining-tables = reclaimed-wood-dining-furniture; tv-stands-media-consoles = amish-hardwood-furniture.
- To guarantee ZERO reuse, the first of each pair keeps its live collection image; the second (nightstands, reclaimed-wood-dining-furniture, amish-hardwood-furniture) gets a distinct product image from its own collection. The 50 final images are verified unique by sha256. Replaced live duplicates are kept in images/_not-used-live-duplicates/.

### Exact unique image per collection (files in images/; source URLs in recommended-collection-images.json)

| Collection | Current demo hero | New file | Source |
|---|---|---|---|
| dining-sets | p-barrel-amish-solid-wood-dining-collection-0 | images/dining-sets.jpg | live collection image |
| dining-benches | collection-dining | images/dining-benches.jpg | live collection image |
| buffets | p-almanzo-amish-reclaimed-wood-dining-collection-0 | images/buffets.jpg | live collection image |
| dining-chairs | dining-chairs-room | images/dining-chairs.jpg | live collection image |
| hutches | dining-showroom | images/hutches.jpg | live collection image |
| islands | room-dining | images/islands.jpg | live collection image |
| reclaimed-wood-dining-furniture | p-amish-reclaimed-barnwood-1869-dining-collection-0 | images/reclaimed-wood-dining-furniture.jpg | product image: edinburgh-amish-solid-top-reclaimed-wood-dining-table |
| dining-tables | room-dining | images/dining-tables.jpg | live collection image |
| wine-cabinets | tile-dining | images/wine-cabinets.jpg | live collection image |
| amish-dining-room-furniture | dining-showroom | images/amish-dining-room-furniture.jpg | live collection image |
| bedroom-sets | bedroom-set | images/bedroom-sets.jpg | live collection image |
| bedroom-accent-furniture | room-bedroom | images/bedroom-accent-furniture.jpg | live collection image |
| bedroom-armoires-wardrobes | bedroom-showroom | images/bedroom-armoires-wardrobes.jpg | live collection image |
| beds | bedroom-four-post | images/beds.jpg | live collection image |
| chest-of-drawers | bedroom-four-post | images/chest-of-drawers.jpg | live collection image |
| dressers | room-bedroom | images/dressers.jpg | live collection image |
| mattresses | room-bedroom | images/mattresses.jpg | live collection image |
| nightstands | bedroom-showroom | images/nightstands.jpg | product image: bloomfield-nightstand |
| amish-bedroom-furniture | bedroom-four-post | images/amish-bedroom-furniture.jpg | live collection image |
| living-room-collections | living-sofa | images/living-room-collections.jpg | live collection image |
| living-room-chairs-recliners | leather-sofa | images/living-room-chairs-recliners.jpg | live collection image |
| chests-trunks | showroom-014 | images/chests-trunks.jpg | live collection image |
| curio-cabinets | showroom-012 | images/curio-cabinets.jpg | live collection image |
| entertainment-centers | room-living | images/entertainment-centers.jpg | live collection image |
| living-room-accent-furniture | living-sofa | images/living-room-accent-furniture.jpg | live collection image |
| occasional-tables | showroom-living | images/occasional-tables.jpg | live collection image |
| ottomans | showroom-014 | images/ottomans.jpg | live collection image |
| rockers-gliders | showroom-012 | images/rockers-gliders.jpg | live collection image |
| sofas-loveseats | fabric-sofa | images/sofas-loveseats.jpg | live collection image |
| tv-stands-media-consoles | living-sofa | images/tv-stands-media-consoles.jpg | live collection image |
| living-room-furniture | room-living | images/living-room-furniture.jpg | live collection image |
| office-furniture-collections | tile-office | images/office-furniture-collections.jpg | live collection image |
| bookcases-book-cabinets | office-nook | images/bookcases-book-cabinets.jpg | live collection image |
| office-chairs | tile-office | images/office-chairs.jpg | live collection image |
| credenzas | tile-office | images/credenzas.jpg | live collection image |
| desks | live-edge-desk | images/desks.jpg | live collection image |
| file-cabinets | live-edge-desk | images/file-cabinets.jpg | live collection image |
| office-hutches | tile-office | images/office-hutches.jpg | live collection image |
| office-tables | office-nook | images/office-tables.jpg | live collection image |
| amish-office-furniture | live-edge-desk | images/amish-office-furniture.jpg | live collection image |
| poly-outdoor-benches | outdoor-rockers | images/poly-outdoor-benches.jpg | live collection image |
| poly-outdoor-chairs | outdoor-colors | images/poly-outdoor-chairs.jpg | live collection image |
| poly-outdoor-rockers-gliders | outdoor-rockers | images/poly-outdoor-rockers-gliders.jpg | live collection image |
| poly-outdoor-swings | tile-outdoor | images/poly-outdoor-swings.jpg | live collection image |
| poly-outdoor-tables | outdoor-rockers | images/poly-outdoor-tables.jpg | live collection image |
| poly-outdoor-furniture-accessories | tile-outdoor | images/poly-outdoor-furniture-accessories.jpg | live collection image |
| amish-outdoor-furniture | outdoor-deck | images/amish-outdoor-furniture.jpg | live collection image |

Images for the missing live collections (if added): amish-hardwood-furniture -> images/amish-hardwood-furniture.jpg, amish-upholstery -> images/amish-upholstery.jpg, smith-brothers-upholstery -> images/smith-brothers-upholstery.jpg. mckinley-upholstery and appointment have no image: skip.

## Notes for whoever fixes the repo

1. Copy the 47 files (plus the 3 optional) into src/assets/img/ as coll-<handle>.jpg and make heroFor() return coll-<handle> for every collection; drop POOL rotation.
2. Collection images are ~2.8:1 banners; the three replacements are roughly square product shots on white. coll-hero and rooms-index tiles need object-fit: cover/crop (or generate a 4:3 crop).
3. Keep the earlier owner request: no live-edge table image for Dining; the live dining banner is dining chairs.
4. Rewrite alt text per image (current alt strings describe the old showroom photos).
5. Set each collection total to the storefront-visible count.
