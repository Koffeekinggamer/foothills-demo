import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { productGallery, showGalleryThumbs } from '../src/data/product-gallery.mjs';

/**
 * Seam: the photo list a product page is allowed to show, plus the built HTML
 * a visitor actually sees.
 * Catches: shared room photos appended after the product shot, the leftover
 * "Room photos show similar..." note, and a one-thumbnail gallery strip.
 * Misses: pixel-level layout, which is checked with screenshots.
 */

const catalog = JSON.parse(readFileSync(new URL('../src/data/catalog.json', import.meta.url), 'utf8'));
const POOL_NAMES = [
  'dining-showroom', 'room-dining', 'p-barrel-amish-solid-wood-dining-collection-0',
  'p-almanzo-amish-reclaimed-wood-dining-collection-0', 'tile-dining',
  'bedroom-four-post', 'bedroom-set', 'room-bedroom', 'bedroom-showroom', 'tile-bedroom',
  'room-living', 'living-sofa', 'showroom-living', 'showroom-014', 'showroom-012',
  'live-edge-desk', 'tile-office', 'office-nook',
  'outdoor-deck', 'outdoor-rockers', 'tile-outdoor', 'outdoor-colors',
  'p-amish-reclaimed-barnwood-1869-dining-collection-0', 'showroom-interior',
];

test('the Boulder Creek desk gallery shows only that desk photo', () => {
  const piece = catalog.products['boulder-creek-l-desk-with-hutch'];
  const shots = productGallery(piece);
  assert.deepEqual(shots.map((s) => s.name), [piece.image]);
  assert.equal(shots.every((s) => s.room === false), true);
  assert.equal(shots.some((s) => POOL_NAMES.includes(s.name)), false);
});

const builtDesk = new URL('../dist/products/boulder-creek-l-desk-with-hutch.html', import.meta.url);

function galleryHtml(html) {
  const start = html.indexOf('<div class="gallery">');
  const end = html.indexOf('<div class="pdp__info">');
  assert.ok(start >= 0 && end > start, 'product gallery markup');
  return html.slice(start, end);
}

test('the built Boulder Creek page omits shared office room photos and the room-photo note', { skip: !existsSync(builtDesk) && 'run npm run build first' }, () => {
  const html = readFileSync(builtDesk, 'utf8');
  const gallery = galleryHtml(html);
  assert.equal(html.includes('Room photos show similar'), false);
  assert.equal(gallery.includes('live-edge-desk'), false);
  assert.equal(gallery.includes('tile-office'), false);
  assert.match(gallery, /boulder-creek-l-desk-with-hutch/);
  assert.equal(/aria-label="Show image \d+: room photo"/.test(gallery), false);
  assert.equal(gallery.includes('<ul class="gallery__thumbs"'), false);
});

test('the product page renders each gallery shot from that shot, not only the primary photo', () => {
  const src = readFileSync(new URL('../src/pages/products/[handle].astro', import.meta.url), 'utf8');
  const gallery = src.slice(src.indexOf('<div class="gallery">'), src.indexOf('<div class="pdp__info">'));
  assert.match(gallery, /gallery\[0\]\.kind === 'catalog' \? <CatalogImg file=\{gallery\[0\]\.name\}/);
  assert.match(gallery, /g\.kind === 'catalog' \? <CatalogImg file=\{g\.name\}/);
  assert.equal(gallery.includes('CatalogImg file={p.image}'), false);
});

test('each room category gallery keeps only that product photo', () => {
  const samples = [
    'boulder-creek-l-desk-with-hutch',
    'wellington-reclaimed-barnwood-dining-collection',
    'arlington-amish-bedroom-collection',
    'smith-brothers-3000-series-build-your-own',
    'urban-adirondack-chair',
    'almanzo-amish-reclaimed-wood-bench',
  ];
  for (const handle of samples) {
    const piece = catalog.products[handle];
    const shots = productGallery(piece);
    assert.deepEqual(shots.map((s) => s.name), [piece.image], handle);
    assert.equal(showGalleryThumbs(shots), false, handle);
  }
});

test('a product with extra photos of itself keeps those extra photos', () => {
  const piece = {
    ...catalog.products['boulder-creek-l-desk-with-hutch'],
    images: [
      'catalog/boulder-creek-l-desk-with-hutch.webp',
      'catalog/boulder-creek-l-desk-with-hutch-side.webp',
    ],
  };
  const shots = productGallery(piece);
  assert.deepEqual(shots.map((s) => s.name), piece.images);
  assert.equal(showGalleryThumbs(shots), true);
  assert.equal(shots.every((s) => s.room === false), true);
});

test('the refreshed bedroom set still uses its own bedroom photograph', () => {
  const piece = catalog.products['farmhouse-heritage-amish-reclaimed-wood-bedroom-collection'];
  const shots = productGallery(piece, {
    refreshed: true,
    refreshedAlt: 'Solid-wood Amish bedroom set with weathered gray stain, walnut trim, nightstands, chest, and dresser in a sunlit bedroom',
  });
  assert.equal(shots.length, 1);
  assert.equal(shots[0].kind, 'refreshed');
  assert.equal(showGalleryThumbs(shots), false);
});
