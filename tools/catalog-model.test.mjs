import assert from 'node:assert/strict';
import test from 'node:test';
import {
  chooseAlt,
  generateAlt,
  isMeaningfulAlt,
  mergeRedirectBlock,
  shapeCatalog,
  shapeProduct,
  unmatchedCatalogPaths,
} from './catalog-model.mjs';

const hartford = {
  handle: 'hartford-dining-table',
  title: 'Hartford Dining Table',
  vendor: 'West Point Woodworking',
  wood: 'Brown Maple',
  tags: ['Dining Room'],
  paras: ['Pictured in brown maple with a cherry stain.'],
  bullets: [],
  imageName: 'hartford-dining-table.jpg',
};

test('shopify alt is kept when it describes the piece', () => {
  const got = chooseAlt('Hartford table in brown maple with a cherry stain', hartford);
  assert.equal(got.source, 'shopify');
  assert.equal(got.alt, 'Hartford table in brown maple with a cherry stain');
});

test('a filename or empty alt is replaced from the product data', () => {
  for (const raw of ['', '   ', 'hartford-dining-table.jpg', 'IMG_2048.JPG', 'image', hartford.handle]) {
    const got = chooseAlt(raw, hartford);
    assert.equal(got.source, 'generated', raw);
    assert.equal(got.alt, 'Hartford Dining Table in Brown Maple with a cherry stain');
  }
  assert.equal(isMeaningfulAlt('photo', hartford), false);
});

test('generated alt does not invent a wood, a view, or an Amish claim', () => {
  const plain = generateAlt({
    handle: 'city-sofa',
    title: 'City Sofa',
    vendor: 'Smith Brothers',
    wood: 'Your choice',
    tags: ['Living Room'],
    paras: ['A comfortable sofa for the living room.'],
    bullets: [],
    imageName: 'city-sofa.jpg',
  });
  assert.equal(plain, 'City Sofa');
  assert.equal(/\bamish\b/i.test(plain), false);
  assert.equal(plain.includes('oak'), false);
  assert.equal(plain.includes('front view'), false);

  const sideboard = generateAlt({
    handle: 'hartford-sideboard',
    title: 'Hartford Sideboard',
    wood: 'Oak',
    tags: [],
    paras: [],
    imageName: 'hartford-sideboard.jpg',
  });
  assert.equal(sideboard.includes('side view'), false);
  assert.equal(sideboard, 'Hartford Sideboard in Oak');
});

test('generated alt can name a view and a material the data actually has', () => {
  const front = generateAlt({ ...hartford, imageName: 'hartford-table-front.jpg', paras: [] });
  assert.equal(front, 'Hartford Dining Table in Brown Maple, front view');
  const leather = generateAlt({
    handle: 'city-sofa',
    title: 'Smith Brothers 8231-A Sofa',
    vendor: 'Smith Brothers',
    wood: 'Upholstered',
    tags: ['Leather', 'Living Room'],
    paras: ['Choose a leather.'],
    imageName: 'sofa.jpg',
  });
  assert.equal(leather, 'Smith Brothers 8231 A Sofa in leather');
  assert.equal(/[\u2013\u2014-]/.test(leather), false);
  assert.equal(/\bamish\b/i.test(leather), false);
});

test('generated alt stays under 125 characters and does not start with image of', () => {
  const title = 'Heirloom Dining Table '.repeat(12).trim();
  const alt = generateAlt({ handle: 'long', title, wood: 'Walnut', tags: [], paras: [], imageName: 'x.jpg' });
  assert.ok(alt.length <= 125, alt.length);
  assert.equal(/^image of /i.test(alt), false);
  const stripped = chooseAlt('Image of a walnut dining table in the showroom', { handle: 't', title: 'T', imageName: 't.jpg', wood: '', tags: [], paras: [] });
  assert.equal(stripped.source, 'shopify');
  assert.equal(stripped.alt.startsWith('Image of'), false);
  assert.equal(stripped.alt, 'a walnut dining table in the showroom');
});

test('catalog keeps every published product, local image paths, and collection order', () => {
  const tree = [
    ['amish-dining-room-furniture', 'Dining', ['dining-tables']],
    ['living-room-furniture', 'Living', ['sofas-loveseats']],
  ];
  const table = {
    id: 1, handle: 'hartford-dining-table', title: 'Hartford Dining Table', vendor: 'West Point Woodworking',
    product_type: 'Dining Table', tags: ['Dining Room', 'Amish-Made'], published_at: '2024-01-02T00:00:00Z', created_at: '2024-01-02T00:00:00Z',
    body_html: '<p>Pictured in brown maple with a cherry stain.</p><p>Call or visit for options.</p>',
    images: [{ src: 'https://cdn.shopify.com/s/files/table.jpg?v=1', alt: null, width: 1200, height: 800 }],
    variants: [{ price: '2499.00', sku: 'HT-1' }],
  };
  const sofa = {
    id: 2, handle: 'city-sofa', title: 'City Sofa', vendor: 'Smith Brothers', product_type: 'Sofa',
    tags: 'Living Room, Leather', published_at: '2024-02-01T00:00:00Z', created_at: '2024-02-01T00:00:00Z',
    body_html: '<p>A sofa built in Berne, Indiana.</p>',
    images: [{ src: 'https://cdn.shopify.com/s/files/sofa.jpg', alt: 'City Sofa in blue leather' }],
  };
  const visit = {
    id: 3, handle: '60-minute-foothills-cabinetry-appointment', title: 'Foothills Cabinetry Appointment', vendor: 'Foothills Amish Furniture',
    product_type: '', tags: [], published_at: '2024-03-01T00:00:00Z', body_html: '', images: [{ src: 'https://cdn.shopify.com/a.jpg', alt: null }],
  };
  const catalog = shapeCatalog({
    tree,
    products: [table, sofa, visit],
    collections: [
      { handle: 'dining-tables', title: 'Dining Tables', products_count: 1, description: '<p>Tables for the dining room.</p>' },
      { handle: 'amish-dining-room-furniture', title: 'Dining Room', products_count: 1, description: '' },
      { handle: 'sofas-loveseats', title: 'Sofas & Loveseats', products_count: 1, description: '<p>Sofas.</p>' },
      { handle: 'living-room-furniture', title: 'Living Room', products_count: 1, description: '' },
      { handle: 'appointment', title: 'Appointment', products_count: 1, description: '' },
      { handle: 'mckinley-upholstery', title: 'McKinley Upholstery', products_count: 0, description: '' },
    ],
    membership: {
      'dining-tables': ['hartford-dining-table'],
      'amish-dining-room-furniture': ['hartford-dining-table'],
      'sofas-loveseats': ['city-sofa'],
      'living-room-furniture': ['city-sofa'],
      appointment: ['60-minute-foothills-cabinetry-appointment'],
      'mckinley-upholstery': [],
    },
  });

  assert.equal(catalog.collections.appointment, undefined);
  assert.equal(catalog.products['60-minute-foothills-cabinetry-appointment'], undefined);
  assert.deepEqual(catalog.collections['dining-tables'].products, ['hartford-dining-table']);
  assert.equal(catalog.collections['mckinley-upholstery'].label, 'McKinley');
  assert.equal(catalog.collections['mckinley-upholstery'].parent, null);
  assert.equal(catalog.products['hartford-dining-table'].primary, 'dining-tables');
  assert.equal(catalog.products['city-sofa'].primary, 'sofas-loveseats');
  assert.equal(catalog.products['hartford-dining-table'].image, 'catalog/hartford-dining-table.webp');
  assert.equal(catalog.products['city-sofa'].alt, 'City Sofa in blue leather');
  assert.equal(catalog.products['city-sofa'].alt_source, 'shopify');
  assert.equal(catalog.products['hartford-dining-table'].alt_source, 'generated');
  assert.equal(catalog.products['hartford-dining-table'].title.includes('Amish'), false);
  assert.equal(JSON.stringify(catalog.products).includes('cdn.shopify.com'), false);
  assert.equal(JSON.stringify(catalog.products).includes('2499.00'), false);
  assert.equal(catalog.products['hartford-dining-table'].price, undefined);
  assert.equal(catalog.stats.alt_shopify, 1);
  assert.equal(catalog.stats.alt_generated, 1);
  assert.deepEqual(catalog.stats.excluded.map((e) => e.handle), ['60-minute-foothills-cabinetry-appointment']);

  const piece = shapeProduct(table, 'dining-tables', tree);
  assert.equal(piece.wood, 'Brown Maple');
  assert.equal(piece.rooms[0], 'Dining room');
});

test('unmatched live product and collection paths become redirects', () => {
  const rows = unmatchedCatalogPaths(
    ['/products/hartford-dining-table', '/products/ghost-chair', '/collections/appointment', '/collections/mckinley-upholstery', '/pages/missing', '/products/mbc-60-minute-cabinetry-appointment'],
    ['/products/hartford-dining-table', '/collections/mckinley-upholstery'],
    ['/collections/appointment'],
  );
  assert.deepEqual(rows.map((r) => [r.path, r.dest]), [
    ['/products/ghost-chair', '/collections'],
    ['/products/mbc-60-minute-cabinetry-appointment', '/pages/book#cabinetry'],
  ]);
  const text = mergeRedirectBlock('# existing\n/collections/appointment  /pages/book  301\n', rows);
  assert.match(text, /# BEGIN catalog-unmatched/);
  assert.match(text, /\/products\/ghost-chair {2}\/collections {2}301/);
  assert.match(text, /# Live URL had no matching page in the catalog snapshot/);
  for (const line of text.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    assert.ok(trimmed.split(/\s+/).length <= 3, trimmed);
    assert.equal(/\s#/.test(trimmed), false, trimmed);
  }
  const again = mergeRedirectBlock(text, rows);
  assert.equal(again.split('# BEGIN catalog-unmatched').length, 2);
});
