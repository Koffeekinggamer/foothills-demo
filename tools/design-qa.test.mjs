import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import sharp from 'sharp';
import { catalogSources } from '../src/data/catalog-src.mjs';
import { mobileCount } from '../src/data/count-label.mjs';
import { edgeIsWhite, frameForImage, usesCover } from '../src/data/image-frame.mjs';
import { podiumWidgetSrc } from '../src/data/podium.mjs';
import { presentSpecs } from '../src/data/spec-lines.mjs';

const root = new URL('../', import.meta.url);

test('white cutouts get a 3/2 frame with a little padding, room photos cover the frame', () => {
  assert.deepEqual(frameForImage({ whiteBg: true }), { fit: 'contain', padding: '3%', ratio: '3 / 2' });
  assert.deepEqual(frameForImage({ whiteBg: false, width: 1500, height: 1000 }), { fit: 'cover', padding: '0', ratio: '3 / 2' });
  assert.deepEqual(frameForImage({ whiteBg: false, width: 540, height: 1000 }), { fit: 'contain', padding: '3%', ratio: '3 / 2' });
});

test('cover is only for a non white photo close to 3/2', () => {
  assert.equal(usesCover({ white: true, width: 1500, height: 1000 }), false);
  assert.equal(usesCover({ white: false, width: 1500, height: 1000 }), true);
  assert.equal(usesCover({ white: false, width: 1300, height: 1000 }), true);
  assert.equal(usesCover({ white: false, width: 1800, height: 1000 }), true);
  assert.equal(usesCover({ white: false, width: 1290, height: 1000 }), false);
  assert.equal(usesCover({ white: false, width: 1810, height: 1000 }), false);
  assert.equal(usesCover({ white: false, width: 1000, height: 1000 }), false);
  assert.equal(usesCover({ white: false, width: 540, height: 1000 }), false);
  assert.equal(usesCover({ white: false }), false);
});

test('a near white border is a cutout and a dark border is a room photo', () => {
  const white = { r: 250, g: 250, b: 249 };
  const room = { r: 82, g: 64, b: 48 };
  assert.equal(edgeIsWhite(Array.from({ length: 8 }, () => white)), true);
  assert.equal(edgeIsWhite([...Array.from({ length: 7 }, () => white), room]), true);
  assert.equal(edgeIsWhite([...Array.from({ length: 5 }, () => white), room, room, room]), false);
  assert.equal(edgeIsWhite(Array.from({ length: 8 }, () => room)), false);
});

test('sizes become a list, SKUs drop, and wood or stain drops only when a spec row already shows it', () => {
  const raw = 'Nightstand | T-011 Dimensions: 29.75" H x 26.5" W x 16.75" D • 2 Drawers • Wood: Brown Maple • Stain: Sandstone';
  const open = presentSpecs({ dims: raw, paras: [raw], wood: 'Choice of wood', stain: '' });
  assert.deepEqual(open.sizes, ['29.75" high × 26.5" wide × 16.75" deep']);
  assert.deepEqual(open.notes, ['2 Drawers']);
  assert.equal(open.shown, 'Brown Maple, Sandstone stain');
  assert.equal(JSON.stringify(open.notes).includes('Wood:'), false);
  assert.equal(JSON.stringify(open).includes('T-011'), false);

  const shown = presentSpecs({ dims: raw, paras: [], wood: 'Brown Maple', stain: 'Sandstone' });
  assert.deepEqual(shown.sizes, ['29.75" high × 26.5" wide × 16.75" deep']);
  assert.deepEqual(shown.notes, ['2 Drawers']);
  assert.equal(shown.shown, '');
});

test('spec text never grows a size, a wood, or a stain that was not written', () => {
  assert.deepEqual(presentSpecs({ dims: 'SKU: WB-2044', paras: ['Item Code: W-06'] }), { sizes: [], notes: [], shown: '' });
  assert.deepEqual(presentSpecs({ dims: '', paras: ['Call or visit the showroom for details.'] }), { sizes: [], notes: [], shown: '' });
  assert.deepEqual(presentSpecs({ dims: '', paras: ['Pictured in Oak'], wood: 'Oak' }), { sizes: [], notes: [], shown: '' });
  const bottoms = presentSpecs({ dims: '1/2" Drawer Bottoms for Extra Support', paras: [] });
  assert.deepEqual(bottoms.sizes, []);
  assert.deepEqual(bottoms.notes, ['1/2" Drawer Bottoms for Extra Support']);
});

test('extra sizes stay labeled and a pictured stain survives when the wood row already names the wood', () => {
  const mirror = presentSpecs({ dims: 'Mirror | U-04 36.5" H x 41.5" W • No Bevel', paras: [] });
  assert.deepEqual(mirror.sizes, ['Mirror: 36.5" high × 41.5" wide']);
  assert.deepEqual(mirror.notes, ['No Bevel']);
  assert.equal(JSON.stringify(mirror).includes('U-04'), false);

  const files = presentSpecs({
    dims: '',
    paras: ['Two-Drawer File Dimensions : Height: 30.5" Width: 22" Depth: 23" Three-Drawer File Dimensions : Height: 43" Width: 22" Depth: 23"'],
  });
  assert.deepEqual(files.sizes, [
    'Two-Drawer File: 30.5" high × 22" wide × 23" deep',
    'Three-Drawer File: 43" high × 22" wide × 23" deep',
  ]);
  assert.equal(files.sizes.join(' ').includes('55.5'), false);

  const pictured = presentSpecs({
    dims: '',
    paras: ['Pictured in Cherry Wood with FC 7992 Asbury stain'],
    wood: 'Cherry',
  });
  assert.deepEqual(pictured.sizes, []);
  assert.deepEqual(pictured.notes, ['Stain: Asbury']);
  assert.equal(JSON.stringify(pictured).includes('7992'), false);

  const fraction = presentSpecs({ dims: 'Footboard: 15 1/4" H', paras: [] });
  assert.deepEqual(fraction.sizes, ['Footboard: 15 1/4" high']);

  const bed = presentSpecs({
    dims: 'Headboard: 52" H x 631/2" W x 21/2" D Footboard: 14.25" H x 631/2" W x 1.75" D Overall Length: 851/2"',
    paras: [],
  });
  assert.deepEqual(bed.sizes, [
    'Headboard: 52" high × 63 1/2" wide × 2 1/2" deep',
    'Footboard: 14.25" high × 63 1/2" wide × 1.75" deep',
    'Overall length: 85 1/2" long',
  ]);

  const available = presentSpecs({ dims: '', paras: ['Available in Low or High footboard'] });
  assert.deepEqual(available, { sizes: [], notes: ['Available in Low or High footboard'], shown: '' });
});

test('Edinburgh sizes keep the inch pairs and drop the SKU parentheses', () => {
  const table = presentSpecs({
    dims: 'Dimensions & Options:',
    paras: ['42" x 42" (SKU #153-4242) 42" x 60" (SKU #153-4260) 42" x 72" (SKU #153-4272)'],
    wood: 'Reclaimed Barnwood',
  });
  assert.deepEqual(table.sizes, ['42" × 42"', '42" × 60"', '42" × 72"']);
  assert.deepEqual(table.notes, []);
  assert.equal(table.shown, '');
  assert.equal(JSON.stringify(table).includes('SKU'), false);
  assert.equal(JSON.stringify(table).includes('('), false);
  assert.equal(/dimensions/i.test(JSON.stringify(table)), false);

  const chair = presentSpecs({
    dims: 'Dimensions & Options:',
    paras: ['SKU #240-ESC 19.5" W x 22" D x 41.75" H'],
    wood: 'Reclaimed Barnwood',
  });
  assert.deepEqual(chair.sizes, ['19.5" wide × 22" deep × 41.75" high']);
  assert.deepEqual(chair.notes, []);
  assert.equal(JSON.stringify(chair).includes('('), false);
});

test('thumbnails and catalog cards do not ask the browser for the 960 image', () => {
  const thumb = catalogSources({ file: 'catalog/hartford.webp', width: 960, variant: 'thumb', hasThumb: true, hasCard: true });
  assert.equal(thumb.src, 'catalog/hartford-480.webp');
  assert.equal(thumb.srcset, undefined);
  assert.equal(String(thumb.srcset || '').includes('960'), false);

  const card = catalogSources({ file: 'catalog/hartford.webp', width: 960, variant: 'card', hasThumb: true, hasCard: true });
  assert.equal(card.src, 'catalog/hartford-320.webp');
  assert.match(card.srcset, /hartford-320\.webp 320w/);
  assert.match(card.srcset, /hartford-480\.webp 480w/);
  assert.equal(card.srcset.includes('960'), false);
  assert.equal(card.src.includes('hartford.webp'), false);

  const full = catalogSources({ file: 'catalog/hartford.webp', width: 960, variant: 'full', hasThumb: true, hasCard: true });
  assert.equal(full.src, 'catalog/hartford.webp');
  assert.match(full.srcset, /960w/);
});

test('every catalog card flag has a 320 image and a white background bit', () => {
  const flags = JSON.parse(readFileSync(new URL('../src/data/image-flags.json', import.meta.url), 'utf8'));
  const products = JSON.parse(readFileSync(new URL('../src/data/catalog.json', import.meta.url), 'utf8')).products;
  let cards = 0;
  assert.equal(flags['madison-amish-2-drawer-nightstand'].white, true);
  assert.equal(flags['croft-amish-reclaimed-barnwood-dining-collection'].white, false);
  const shelf = flags['signature-amish-solid-wood-bookcase'];
  const dining = flags['croft-amish-reclaimed-barnwood-dining-collection'];
  assert.equal(shelf.width > 0 && shelf.height > 0, true);
  assert.equal(usesCover({ white: shelf.white, width: shelf.width, height: shelf.height }), false);
  assert.equal(usesCover({ white: dining.white, width: dining.width, height: dining.height }), true);
  for (const [handle, row] of Object.entries(flags)) {
    assert.equal(typeof row.white, 'boolean', handle);
    if (!row.card) continue;
    cards += 1;
    // Cards request the 320 file beside the catalog image, which is not always the handle.
    const image = products[handle]?.image || `catalog/${handle}.webp`;
    const card = image.replace(/\.webp$/, '-320.webp');
    assert.equal(existsSync(new URL(`../public/${card}`, import.meta.url)), true, handle);
  }
  assert.equal(cards > 1500, true);
});

test('the mobile collection counter names how many of the whole list are on the page', () => {
  assert.equal(mobileCount(48, 593), '48 of 593');
  assert.equal(mobileCount(1, 1), '1 of 1');
});

test('the store mascot photo is a real grayscale file and the alt still names the bird', async () => {
  const file = new URL('../src/assets/team/gilligan.jpg', import.meta.url);
  const meta = await sharp(file.pathname).metadata();
  assert.equal(meta.space, 'b-w');
  assert.equal(meta.channels, 1);
  const team = readFileSync(new URL('../src/data/team.ts', import.meta.url), 'utf8');
  assert.match(team, /Gilligan, the Foothills Amish Furniture store mascot, a blue and white parakeet/);
  const css = readFileSync(new URL('../src/styles/components.css', import.meta.url), 'utf8');
  assert.equal(/team-card[^\{]*\{[^}]*grayscale/.test(css), false);
});

test('the podium widget url has no auto open flag', () => {
  const src = podiumWidgetSrc('76756e51-28bc-4ccc-8d29-6c6d6f288881');
  assert.match(src, /^https:\/\/connect\.podium\.com\/widget\.js#API_TOKEN=76756e51-28bc-4ccc-8d29-6c6d6f288881$/);
  assert.equal(/auto-?open|open=1/i.test(src), false);
});

test('podium loads from a click, and the GTM text triggers stay in the markup', () => {
  const base = readFileSync(new URL('src/layouts/Base.astro', root), 'utf8');
  const site = readFileSync(new URL('public/site.js', root), 'utf8');
  const home = readFileSync(new URL('src/pages/index.astro', root), 'utf8');
  const contact = readFileSync(new URL('src/pages/pages/contact-us.astro', root), 'utf8');
  assert.equal(base.includes('window.addEventListener("load"'), false);
  assert.equal(base.includes('connect.podium.com/widget.js'), false);
  assert.match(site, /function loadPodium/);
  assert.match(site, /connect\.podium\.com\/widget\.js/);
  assert.equal(/auto-?open/i.test(site), false);
  assert.equal(site.includes('podium-facade'), false);
  assert.match(site, /hidePodiumBubble/);
  assert.match(site, /s\.onerror/);
  assert.match(base, />Text us</);
  const css = readFileSync(new URL('src/styles/components.css', root), 'utf8');
  assert.match(css, /#podium-bubble[\s\S]*display:\s*none\s*!important/);
  assert.match(css, /min-height:\s*44px/);
  assert.match(home, /View furniture/);
  assert.match(contact, />Directions</);
  assert.equal(contact.includes('>DIRECTIONS<'), false);
  assert.equal(base.includes('u-caps'), false);
  assert.match(contact, /id="contact-us-page"/);
  const product = readFileSync(new URL('src/pages/products/[handle].astro', root), 'utf8');
  assert.match(product, /id="contact_form"/);
});
