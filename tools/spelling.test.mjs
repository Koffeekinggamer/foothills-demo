import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';

/**
 * Seam: the public redirect map, the catalog records product pages build from,
 * and the customer-visible strings those pages print.
 * Catches: a misspelled URL that does not 301, a corrected page missing from
 * the sitemap route list, the old spelling still in the title or structured
 * data, and em or en dashes left in visible copy.
 * Misses: image filenames, which stay on the old spelling so current image
 * URLs keep resolving. Form handlers are out of scope.
 */

const RENAMES = [
  ['arlington-amish-bedoom-collection', 'arlington-amish-bedroom-collection', 'Arlington Amish Bedroom Collection'],
  ['madison-amish-bedoom-collection', 'madison-amish-bedroom-collection', 'Madison Amish Bedroom Collection'],
  ['livingston-amish-bedoom-collection', 'livingston-amish-bedroom-collection', 'Livingston Amish Bedroom Collection'],
  ['carlston-amish-bedoom-collection', 'carlston-amish-bedroom-collection', 'Carlston Amish Bedroom Collection'],
  ['canton-amish-bedoom-collection', 'canton-amish-bedroom-collection', 'Canton Amish Bedroom Collection'],
  ['livingston-amish-5-darwer-tall-chest', 'livingston-amish-5-drawer-tall-chest', 'Livingston Amish 5-Drawer Tall Chest'],
  ['livingston-amish-5-darwer-short-chest', 'livingston-amish-5-drawer-short-chest', 'Livingston Amish 5-Drawer Short Chest'],
  ['saratoga-nighstand', 'saratoga-nightstand', 'Saratoga Amish Nightstand'],
  ['victorias-1-drawer-2-door-nighstand', 'victorias-1-drawer-2-door-nightstand', "Victoria's Amish 1-Drawer 2-Door Nightstand"],
  ['old-english-nighstand', 'old-english-nightstand', 'Old English Amish Nightstand'],
  ['prarie-mission-lift-coffee-table-w-drawer', 'prairie-mission-lift-coffee-table-w-drawer', 'Prairie Mission Amish Lift Coffee Table with Drawer'],
  ['prarie-mission-end-table-w-drawer', 'prairie-mission-end-table-w-drawer', 'Prairie Mission Amish End Table with Drawer'],
  ['prarie-mission-coffee-table-w-drawer', 'prairie-mission-coffee-table-w-drawer', 'Prairie Mission Bottom Drawer Amish Coffee Table'],
  ['carleston-1-drawer-nightstand', 'carlston-1-drawer-nightstand', 'Carlston 1-Drawer Nightstand'],
  ['louis-phillpe-sliding-curio', 'louis-phillipe-sliding-curio', 'Contemporary Amish Curio Cabinet'],
  ['louis-phillpe-sliding-curio-1', 'louis-phillipe-sliding-curio-1', 'Louis Philippe Sliding Amish Curio Cabinet'],
];

const catalog = JSON.parse(readFileSync(new URL('../src/data/catalog.json', import.meta.url), 'utf8'));
const products = catalog.products;

function redirectRules() {
  const text = readFileSync(new URL('../public/_redirects', import.meta.url), 'utf8');
  const rules = new Map();
  for (const line of text.split('\n')) {
    if (!line || line.startsWith('#')) continue;
    const [src, dest, code] = line.split(/\s+/);
    rules.set(src, { dest, code });
  }
  return rules;
}

test('misspelled product URLs 301 to the corrected page', () => {
  const rules = redirectRules();
  const generator = readFileSync(new URL('../tools/build_redirects.py', import.meta.url), 'utf8');
  for (const [oldHandle, handle, title] of RENAMES) {
    const src = `/products/${oldHandle}`;
    const dest = `/products/${handle}`;
    const rule = rules.get(src);
    assert.ok(rule, `missing redirect ${src}`);
    assert.equal(rule.dest, dest, src);
    assert.equal(rule.code, '301', src);
    assert.equal(rule.dest.includes('?'), false, src);
    assert.ok(generator.includes(`'${src}', '${dest}'`), `build_redirects.py missing ${src}`);
    assert.equal(products[oldHandle], undefined, oldHandle);
    const piece = products[handle];
    assert.ok(piece, handle);
    assert.equal(piece.handle, handle);
    assert.equal(piece.title, title);
    const bad = oldHandle.match(/bedoom|darwer|nighstand|prarie|carleston/);
    if (bad) assert.equal(new RegExp(bad[0], 'i').test(`${piece.title} ${piece.alt}`), false, piece.alt);
    const listed = Object.values(catalog.collections).some((c) => c.products.includes(handle));
    assert.equal(listed, true, handle);
    assert.equal(Object.values(catalog.collections).some((c) => c.products.includes(oldHandle)), false, oldHandle);
  }
  const routes = readFileSync(new URL('../src/data/routes.ts', import.meta.url), 'utf8');
  const sitemap = readFileSync(new URL('../src/pages/sitemap.xml.ts', import.meta.url), 'utf8');
  const ld = readFileSync(new URL('../src/data/ld.ts', import.meta.url), 'utf8');
  assert.match(routes, /Object\.keys\(PRODUCTS\)\.map\(\(h\) => `\/products\/\$\{h\}`\)/);
  assert.match(sitemap, /ALL_ROUTES/);
  assert.match(ld, /name: p\.title, url: `\$\{SITE\.origin\}\/products\/\$\{p\.handle\}`/);
  assert.match(ld, /url: `\$\{SITE\.origin\}\/products\/\$\{p\.handle\}`/);
});

test('the corrected Arlington product page is in the build', { skip: !existsSync(new URL('../dist/products/arlington-amish-bedroom-collection.html', import.meta.url)) && 'run npm run build first' }, () => {
  const html = readFileSync(new URL('../dist/products/arlington-amish-bedroom-collection.html', import.meta.url), 'utf8');
  assert.match(html, /Arlington Amish Bedroom Collection/);
  assert.match(html, /\/products\/arlington-amish-bedroom-collection/);
  assert.equal(html.includes('Bedoom'), false);
  assert.equal(html.includes('/products/arlington-amish-bedoom-collection'), false);
  assert.equal(existsSync(new URL('../dist/products/arlington-amish-bedoom-collection.html', import.meta.url)), false);
  const redirects = readFileSync(new URL('../dist/_redirects', import.meta.url), 'utf8');
  assert.match(redirects, /\/products\/arlington-amish-bedoom-collection\s+\/products\/arlington-amish-bedroom-collection\s+301/);
});

test('visible catalog and page copy has no em or en dashes and the known misspellings are gone', () => {
  const pages = readFileSync(new URL('../src/data/pages.json', import.meta.url), 'utf8');
  const sort = readFileSync(new URL('../src/components/CollectionPage.astro', import.meta.url), 'utf8');
  const components = readFileSync(new URL('../src/styles/components.css', import.meta.url), 'utf8');
  const demo = readFileSync(new URL('../src/styles/demo.css', import.meta.url), 'utf8');
  const team = readFileSync(new URL('../src/data/team.ts', import.meta.url), 'utf8');
  const visible = [];
  for (const piece of Object.values(products)) {
    visible.push(piece.title, piece.alt, piece.dims || '', ...(piece.paras || []), ...(piece.bullets || []));
  }
  for (const collection of Object.values(catalog.collections)) {
    visible.push(collection.title, collection.label, collection.description || '');
  }
  const blob = visible.join('\n');
  assert.equal(/[—–]/.test(blob), false, 'catalog visible copy');
  assert.equal(/[—–]/.test(pages), false, 'pages.json');
  assert.equal(/[—–]/.test(sort), false, 'sort label');
  assert.match(sort, /Name, A-Z/);
  assert.equal(components.includes('content: "–"'), false);
  assert.match(components, /content: "-"/);
  assert.equal(demo.includes('content: "–"'), false);
  assert.match(demo, /content: "-"/);
  assert.match(team, /built-ins/);
  assert.equal(/[\u2011\u2013\u2014]/.test(team), false);
  assert.match(pages, /Monday-Saturday 10 a\.m\.-5 p\.m\./);
  assert.match(pages, /Monday-Saturday 10 a\.m\.-6 p\.m\./);
  assert.match(pages, /Standard wall heights \(36-39/);
  assert.match(pages, /hardware, you can truly make it yours/);
  assert.match(pages, /fan tail or straight slat/);
  assert.equal(pages.includes('fan tale'), false);
  assert.equal(blob.includes('Bedoom'), false);
  assert.equal(blob.includes('Darwer'), false);
  assert.equal(blob.includes('Nighstand'), false);
  assert.equal(blob.includes('Smoth'), false);
  assert.equal(blob.includes('Soilid'), false);
  assert.equal(blob.includes('Seath'), false);
  assert.equal(blob.includes('Chesnut'), false);
  assert.equal(blob.includes('Expresso'), false);
  assert.equal(blob.includes('Stellenbasch'), false);
  assert.equal(blob.includes('GentleAmish'), false);
  assert.equal(blob.includes("you' re"), false);
  assert.equal(blob.includes("you' ll"), false);
  assert.equal(blob.includes("We' re"), false);
  assert.equal(blob.includes('Poly Poly'), false);
  assert.equal(blob.includes('Without without'), false);
  assert.equal(/\band and\b/.test(blob), false);
  assert.equal(/\bor or\b/.test(blob), false);
  assert.equal(blob.includes('quality- conscious'), false);
  assert.equal(blob.includes('\u2212'), false);
  assert.equal(blob.includes('\u2011'), false);
  assert.equal(products['heart-magazine-rack'].title, 'Amish Solid Wood Heart Magazine Rack');
  assert.equal(products['meridian-gentlemans-chest'].title, "Meridian Amish Gentleman's Chest");
  assert.match(products['mission-loveseat-recliner'].dims, /Seat Height/);
  assert.match(products['hyde-live-edge-sofa-table'].bullets.join(' '), /Wormy Chestnut/);
  assert.match(products['a-frame-vinyl-swing-stand'].paras.join(' '), /4'-5'/);
  assert.match(products['smith-brothers-3131-fabric-midsize-sofa'].paras.join(' '), /The Smith Brothers 3000 Series/);
});

test('ads and analytics ids stay in place', () => {
  const ads = readFileSync(new URL('../src/data/google-ads.mjs', import.meta.url), 'utf8');
  const tags = readFileSync(new URL('../src/data/tags.ts', import.meta.url), 'utf8');
  assert.match(ads, /AW-17105196132/);
  assert.match(tags, /G-HKCHYPDBEJ/);
});
