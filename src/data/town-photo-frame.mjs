/** How each town photo sits in its frame. Room photos close to 3/2 cover.
 *  White cutouts, wide banners, and squares use the linen mat.
 *  Width, height, and white come from the source file edges. */
import { usesCover } from './image-frame.mjs';

export const TOWN_PHOTO_META = {
  "associate-counter": {
    "width": 1024,
    "height": 683,
    "white": false
  },
  "bedroom-four-post": {
    "width": 1024,
    "height": 683,
    "white": false
  },
  "bedroom-set": {
    "width": 1024,
    "height": 683,
    "white": false
  },
  "bedroom-showroom": {
    "width": 1024,
    "height": 683,
    "white": false
  },
  "cat-amish-furniture-living-room-furniture": {
    "width": 1200,
    "height": 420,
    "white": false
  },
  "coll-amish-bedroom-furniture": {
    "width": 1024,
    "height": 683,
    "white": false
  },
  "coll-amish-dining-room-furniture": {
    "width": 1024,
    "height": 683,
    "white": false
  },
  "coll-amish-hardwood-furniture": {
    "width": 1600,
    "height": 560,
    "white": true
  },
  "coll-amish-office-furniture": {
    "width": 1600,
    "height": 566,
    "white": false
  },
  "coll-amish-outdoor-furniture": {
    "width": 1024,
    "height": 683,
    "white": false
  },
  "coll-bedroom-accent-furniture": {
    "width": 1600,
    "height": 560,
    "white": false
  },
  "coll-bedroom-armoires-wardrobes": {
    "width": 1600,
    "height": 556,
    "white": false
  },
  "coll-bedroom-sets": {
    "width": 1600,
    "height": 560,
    "white": false
  },
  "coll-beds": {
    "width": 1600,
    "height": 560,
    "white": false
  },
  "coll-bookcases-book-cabinets": {
    "width": 1600,
    "height": 562,
    "white": false
  },
  "coll-buffets": {
    "width": 1600,
    "height": 560,
    "white": false
  },
  "coll-chest-of-drawers": {
    "width": 1600,
    "height": 588,
    "white": false
  },
  "coll-chests-trunks": {
    "width": 1600,
    "height": 560,
    "white": false
  },
  "coll-credenzas": {
    "width": 1600,
    "height": 566,
    "white": false
  },
  "coll-curio-cabinets": {
    "width": 1600,
    "height": 560,
    "white": false
  },
  "coll-desks": {
    "width": 1600,
    "height": 569,
    "white": false
  },
  "coll-dining-benches": {
    "width": 1600,
    "height": 560,
    "white": false
  },
  "coll-dining-chairs": {
    "width": 1600,
    "height": 566,
    "white": false
  },
  "coll-dining-sets": {
    "width": 1600,
    "height": 560,
    "white": false
  },
  "coll-dining-tables": {
    "width": 1600,
    "height": 560,
    "white": false
  },
  "coll-dressers": {
    "width": 1600,
    "height": 566,
    "white": false
  },
  "coll-entertainment-centers": {
    "width": 1600,
    "height": 565,
    "white": false
  },
  "coll-file-cabinets": {
    "width": 1600,
    "height": 560,
    "white": false
  },
  "coll-hutches": {
    "width": 1600,
    "height": 560,
    "white": false
  },
  "coll-islands": {
    "width": 1600,
    "height": 560,
    "white": false
  },
  "coll-living-room-accent-furniture": {
    "width": 1600,
    "height": 560,
    "white": false
  },
  "coll-living-room-chairs-recliners": {
    "width": 1600,
    "height": 567,
    "white": false
  },
  "coll-living-room-collections": {
    "width": 1600,
    "height": 560,
    "white": false
  },
  "coll-living-room-furniture": {
    "width": 1600,
    "height": 560,
    "white": false
  },
  "coll-mattresses": {
    "width": 1600,
    "height": 560,
    "white": false
  },
  "coll-nightstands": {
    "width": 1600,
    "height": 560,
    "white": true
  },
  "coll-occasional-tables": {
    "width": 1600,
    "height": 564,
    "white": false
  },
  "coll-office-chairs": {
    "width": 1600,
    "height": 560,
    "white": false
  },
  "coll-office-furniture-collections": {
    "width": 1600,
    "height": 560,
    "white": false
  },
  "coll-office-hutches": {
    "width": 1600,
    "height": 574,
    "white": false
  },
  "coll-office-tables": {
    "width": 1600,
    "height": 560,
    "white": false
  },
  "coll-ottomans": {
    "width": 1600,
    "height": 560,
    "white": false
  },
  "coll-poly-outdoor-benches": {
    "width": 1600,
    "height": 560,
    "white": false
  },
  "coll-poly-outdoor-chairs": {
    "width": 1600,
    "height": 578,
    "white": false
  },
  "coll-poly-outdoor-furniture-accessories": {
    "width": 1600,
    "height": 570,
    "white": false
  },
  "coll-poly-outdoor-rockers-gliders": {
    "width": 1600,
    "height": 560,
    "white": false
  },
  "coll-poly-outdoor-swings": {
    "width": 1600,
    "height": 560,
    "white": false
  },
  "coll-poly-outdoor-tables": {
    "width": 1600,
    "height": 560,
    "white": false
  },
  "coll-reclaimed-wood-dining-furniture": {
    "width": 1600,
    "height": 560,
    "white": true
  },
  "coll-rockers-gliders": {
    "width": 1600,
    "height": 560,
    "white": false
  },
  "coll-sofas-loveseats": {
    "width": 1600,
    "height": 563,
    "white": false
  },
  "coll-tv-stands-media-consoles": {
    "width": 1600,
    "height": 560,
    "white": false
  },
  "coll-wine-cabinets": {
    "width": 1600,
    "height": 560,
    "white": false
  },
  "collection-dining": {
    "width": 2400,
    "height": 1600,
    "white": false
  },
  "contact-counter": {
    "width": 1600,
    "height": 1035,
    "white": false
  },
  "craft-kitchen": {
    "width": 2400,
    "height": 1600,
    "white": false
  },
  "dec-sale-bed": {
    "width": 800,
    "height": 800,
    "white": false
  },
  "dec-sale-dining": {
    "width": 800,
    "height": 800,
    "white": false
  },
  "dec-sale-dresser": {
    "width": 800,
    "height": 800,
    "white": false
  },
  "dec-sale-hero": {
    "width": 1200,
    "height": 900,
    "white": false
  },
  "dec-sale-sideboard": {
    "width": 800,
    "height": 800,
    "white": false
  },
  "design-consult": {
    "width": 2000,
    "height": 1335,
    "white": false
  },
  "dining-chairs-room": {
    "width": 1024,
    "height": 683,
    "white": false
  },
  "dining-showroom": {
    "width": 1024,
    "height": 683,
    "white": false
  },
  "fabric-sofa": {
    "width": 2000,
    "height": 1334,
    "white": false
  },
  "hardware-knobs": {
    "width": 2000,
    "height": 1335,
    "white": false
  },
  "hero-living": {
    "width": 2400,
    "height": 1601,
    "white": false
  },
  "leather-sofa": {
    "width": 2000,
    "height": 1334,
    "white": false
  },
  "live-edge-desk": {
    "width": 2000,
    "height": 1500,
    "white": false
  },
  "live-edge-dining": {
    "width": 2000,
    "height": 2667,
    "white": false
  },
  "live-edge-outdoor": {
    "width": 1800,
    "height": 1200,
    "white": false
  },
  "live-edge-slabs": {
    "width": 2000,
    "height": 1500,
    "white": false
  },
  "living-sofa": {
    "width": 1024,
    "height": 683,
    "white": false
  },
  "p-almanzo-amish-reclaimed-wood-dining-collection-0": {
    "width": 1400,
    "height": 933,
    "white": false
  },
  "p-amish-arts-and-crafts-pub-dining-collection-0": {
    "width": 697,
    "height": 465,
    "white": false
  },
  "p-amish-reclaimed-barnwood-1869-dining-collection-0": {
    "width": 1400,
    "height": 933,
    "white": false
  },
  "p-barrel-amish-solid-wood-dining-collection-0": {
    "width": 648,
    "height": 432,
    "white": false
  },
  "room-bedroom": {
    "width": 1600,
    "height": 1200,
    "white": false
  },
  "room-dining": {
    "width": 1600,
    "height": 1200,
    "white": false
  },
  "room-living": {
    "width": 2224,
    "height": 1668,
    "white": false
  },
  "showroom-012": {
    "width": 1024,
    "height": 1536,
    "white": false
  },
  "showroom-014": {
    "width": 1014,
    "height": 893,
    "white": false
  },
  "showroom-033": {
    "width": 1024,
    "height": 683,
    "white": false
  },
  "showroom-075": {
    "width": 1024,
    "height": 1536,
    "white": false
  },
  "showroom-floor": {
    "width": 1024,
    "height": 683,
    "white": false
  },
  "showroom-floor-2": {
    "width": 1024,
    "height": 683,
    "white": false
  },
  "showroom-interior": {
    "width": 1800,
    "height": 1201,
    "white": false
  },
  "showroom-living": {
    "width": 1800,
    "height": 1201,
    "white": false
  },
  "showroom-wide": {
    "width": 2400,
    "height": 1601,
    "white": false
  },
  "stain-samples": {
    "width": 1500,
    "height": 1500,
    "white": false
  },
  "store-exterior": {
    "width": 1800,
    "height": 1201,
    "white": false
  },
  "store-interior-wide": {
    "width": 2000,
    "height": 1334,
    "white": false
  },
  "storefront": {
    "width": 1016,
    "height": 845,
    "white": false
  },
  "tile-bedroom": {
    "width": 1024,
    "height": 1280,
    "white": false
  },
  "tile-dining": {
    "width": 1280,
    "height": 1600,
    "white": false
  },
  "tile-live-edge": {
    "width": 1280,
    "height": 1600,
    "white": false
  },
  "tile-living": {
    "width": 1024,
    "height": 1280,
    "white": false
  },
  "tile-office": {
    "width": 1280,
    "height": 1600,
    "white": false
  },
  "tile-outdoor": {
    "width": 1200,
    "height": 1500,
    "white": false
  },
  "wood-closeup": {
    "width": 1024,
    "height": 683,
    "white": false
  }
};

export function townPhotoFrame(name, slot = 'strip') {
  const row = TOWN_PHOTO_META[name];
  if (!row || row.white) return 'mat';
  const ratio = row.width / row.height;
  if (slot === 'hero' && ratio < 1.3 && ratio >= 0.65) return 'cover';
  return usesCover({ white: false, width: row.width, height: row.height }) ? 'cover' : 'mat';
}

export function townPhotoClass(name, slot = 'strip') {
  return townPhotoFrame(name, slot) === 'cover' ? 'is-cover' : 'is-mat';
}
