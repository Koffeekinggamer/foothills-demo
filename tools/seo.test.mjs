import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  AI_CRAWLERS,
  breadcrumbLd,
  llmsFull,
  llmsTxt,
  metaDescription,
  pageTitle,
  productIsAmish,
  productMetaDescription,
  productPageTitle,
  robotsTxt,
  searchAction,
} from '../src/data/seo.mjs';
import { collectionPageCount, collectionPagePath, collectionPageSlice } from '../src/data/paging.mjs';

const cat = JSON.parse(readFileSync(new URL('../src/data/catalog.json', import.meta.url), 'utf8'));
const products = cat.products;

test('demo robots disallow crawlers and production names the search and AI bots', () => {
  const demo = robotsTxt(false);
  assert.equal(demo.includes('Allow: /'), false);
  assert.match(demo, /User-agent: \*\nDisallow: \//);
  const prod = robotsTxt(true);
  for (const bot of AI_CRAWLERS) assert.match(prod, new RegExp(`User-agent: ${bot}\\nAllow: /`));
  assert.match(prod, /Sitemap: https:\/\/foothillsamishfurniture\.com\/sitemap\.xml/);
  assert.match(prod, /Disallow: \/booking-embed-placeholder\.html/);
  assert.equal(prod.includes('noindex'), false);
});

test('product and collection titles stay unique and within 60 characters', () => {
  const titles = new Map();
  for (const piece of Object.values(products)) {
    const title = productPageTitle(piece);
    assert.ok(title.length <= 60, `${piece.handle} title is ${title.length}: ${title}`);
    assert.equal(titles.has(title), false, `duplicate title ${title}`);
    titles.set(title, piece.handle);
  }
  for (const collection of Object.values(cat.collections)) {
    const title = pageTitle(collection.title);
    assert.ok(title.length <= 60, collection.title);
  }
  assert.equal(pageTitle('Amish Furniture Near Greenville, SC | Foothills Amish Furniture').length <= 60, true);
});

test('product descriptions match the Amish-Made tag and stay within 160 characters', () => {
  const descriptions = new Map();
  for (const piece of Object.values(products)) {
    const description = productMetaDescription(piece);
    assert.ok(description.length <= 160, `${piece.handle} description is ${description.length}`);
    assert.equal(descriptions.has(description), false, `duplicate description for ${piece.handle}`);
    descriptions.set(description, piece.handle);
    if (productIsAmish(piece)) {
      assert.equal(/not Amish made/i.test(description), false);
    } else {
      assert.match(description, /not Amish made/i);
      assert.equal(/Amish made,/i.test(description), false);
    }
  }
  const smith = Object.values(products).find((piece) => piece.vendor === 'Smith Brothers');
  assert.equal(productIsAmish(smith), false);
  const wood = Object.values(products).find((piece) => (piece.tags || []).includes('Amish-Made') && piece.wood === 'Oak');
  assert.match(productMetaDescription(wood), /Amish made/);
});

test('llms files state the showroom facts and do not invent ratings or prices', () => {
  const text = llmsTxt();
  for (const fact of [
    '106 E. Rutherford St',
    'Landrum',
    '(864) 457-2400',
    'Monday through Saturday',
    'Judson and Patricia Miller',
    'Ohio and Indiana',
    'not Amish made',
    'no online cart',
    'nationwide',
    '8 to 10 weeks',
    'https://foothillsamishfurniture.com/pages/book',
    'https://www.facebook.com/FoothillsAmishFurniture',
    'https://www.instagram.com/foothillsamishfurniture/',
    'https://www.pinterest.com/foothillsamish/',
  ]) assert.ok(text.includes(fact), fact);
  assert.equal(/[—–]/.test(text), false);
  assert.equal(/aggregateRating|\$\d|priceRange|5 out of 5/i.test(text), false);
  const full = llmsFull([{ q: 'Where is the showroom?', a: ['106 E. Rutherford St. Call 843-371-4636 if a piece is damaged.'] }]);
  assert.match(full, /Where is the showroom/);
  assert.match(full, /\(864\) 457-2400/);
  assert.equal(full.includes('843-371-4636'), false);
});

test('large collections paginate and every Smith Brothers piece is labeled not Amish made', () => {
  const hardwood = cat.collections['amish-hardwood-furniture'];
  assert.equal(collectionPageCount(hardwood.products.length), 34);
  assert.equal(collectionPagePath('amish-hardwood-furniture', 1), '/collections/amish-hardwood-furniture');
  assert.equal(collectionPagePath('amish-hardwood-furniture', 2), '/collections/amish-hardwood-furniture/page/2');
  assert.equal(collectionPageSlice(hardwood.products, 2).length, 48);
  const smith = Object.values(products).filter((piece) => piece.vendor === 'Smith Brothers');
  assert.ok(smith.length > 200);
  for (const piece of smith) {
    assert.equal(productIsAmish(piece), false, piece.handle);
    assert.match(productMetaDescription(piece), /not Amish made/);
  }
});

test('shipping copy says nationwide', () => {
  const pages = readFileSync(new URL('../src/data/pages.json', import.meta.url), 'utf8');
  const promise = readFileSync(new URL('../src/components/Promise.astro', import.meta.url), 'utf8');
  assert.equal(pages.includes('anywhere in the world'), false);
  assert.equal(promise.includes('around the world'), false);
  assert.equal(promise.includes('We ship anywhere'), false);
  assert.match(pages, /ships Amish-made furniture nationwide/);
  assert.match(promise, /We ship nationwide/);
});

test('structured data helpers do not publish a price or a rating', async () => {
  const action = searchAction('https://foothillsamishfurniture.com/search');
  assert.equal(action.target.urlTemplate, 'https://foothillsamishfurniture.com/search?q={search_term_string}');
  assert.equal(action['query-input'], 'required name=search_term_string');
  const crumbs = breadcrumbLd([{ name: 'Home', path: '/' }, { name: 'FAQ', path: '/pages/faq' }]);
  assert.equal(crumbs.itemListElement[0].item, 'https://foothillsamishfurniture.com/');
  assert.equal(crumbs.itemListElement[1].position, 2);
  const ld = readFileSync(new URL('../src/data/ld.ts', import.meta.url), 'utf8');
  const base = readFileSync(new URL('../src/layouts/Base.astro', import.meta.url), 'utf8');
  assert.equal(/aggregateRating|reviewCount|priceRange/.test(ld + base), false);
  const { GOOGLE_RATING } = await import('../src/data/google-rating.mjs');
  assert.equal(GOOGLE_RATING.score, 4.8);
  assert.equal(GOOGLE_RATING.count, 311);
  assert.equal(GOOGLE_RATING.href, 'https://www.google.com/maps/search/?api=1&query=Foothills+Amish+Furniture,+106+E.+Rutherford+St,+Landrum,+SC+29356');
  const rating = readFileSync(new URL('../src/components/GoogleRating.astro', import.meta.url), 'utf8');
  assert.match(rating, /GOOGLE_RATING\.score/);
  assert.match(rating, /Google reviews/);
  assert.equal(/aggregateRating|reviewCount/.test(rating), false);
  assert.equal(/[—–]/.test(rating), false);
  assert.match(readFileSync(new URL('../src/pages/index.astro', import.meta.url), 'utf8'), /GoogleRating/);
  assert.match(readFileSync(new URL('../src/pages/pages/contact-us.astro', import.meta.url), 'utf8'), /GoogleRating/);
  assert.match(readFileSync(new URL('../src/components/Visit.astro', import.meta.url), 'utf8'), /GoogleRating/);
  assert.ok(metaDescription('x'.repeat(200)).length <= 160);
});
