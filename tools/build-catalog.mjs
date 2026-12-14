#!/usr/bin/env node
/**
 * Refresh the committed catalog from the live Shopify storefront (read only GET).
 * Writes src/data/catalog.json, src/data/catalog-meta.json, public/catalog/*.webp,
 * and any missing product or collection redirects.
 *
 *   node tools/build-catalog.mjs
 *
 * Shopify has to stay up for this to run. After cutover, the committed snapshot is the catalog.
 * Re run it once more just before cutover. Cached JSON lives in /tmp/foothills-live-json.
 * Pass --refresh to ignore that cache. Image files that already exist are reused.
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import {
  mergeRedirectBlock,
  shapeCatalog,
  unmatchedCatalogPaths,
} from './catalog-model.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const STORE = 'https://foothillsamishfurniture.com';
const CACHE = '/tmp/foothills-live-json';
const IMG = join(ROOT, 'public/catalog');
const REFRESH = process.argv.includes('--refresh');
const UA = 'Mozilla/5.0 (foothills catalog snapshot; read-only)';

mkdirSync(CACHE, { recursive: true });
mkdirSync(IMG, { recursive: true });

function cacheKey(url) {
  return join(CACHE, url.replace(/[^a-z0-9]+/gi, '_').slice(-140) + '.json');
}

async function getJson(url) {
  const key = cacheKey(url);
  if (!REFRESH && existsSync(key)) return JSON.parse(readFileSync(key, 'utf8'));
  let last = '';
  for (let attempt = 1; attempt <= 5; attempt++) {
    const res = await fetch(url, { headers: { 'user-agent': UA, accept: 'application/json' } });
    const text = await res.text();
    if (res.ok && text.trim().startsWith('{')) {
      const data = JSON.parse(text);
      writeFileSync(key, JSON.stringify(data));
      return data;
    }
    last = `${res.status} ${text.slice(0, 120)}`;
    await sleep(400 * attempt);
  }
  throw new Error(`GET failed ${url} ${last}`);
}

async function getBuf(url) {
  let last = '';
  for (let attempt = 1; attempt <= 4; attempt++) {
    const res = await fetch(url, { headers: { 'user-agent': UA } });
    if (res.ok) return Buffer.from(await res.arrayBuffer());
    last = String(res.status);
    await sleep(300 * attempt);
  }
  throw new Error(`image failed ${url} ${last}`);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function pagedProducts(url) {
  const out = [];
  const seen = new Set();
  for (let page = 1; page <= 40; page++) {
    const join = url.includes('?') ? '&' : '?';
    const data = await getJson(`${url}${join}limit=250&page=${page}`);
    const batch = data.products || [];
    if (!batch.length) break;
    let fresh = 0;
    for (const p of batch) {
      if (seen.has(p.id || p.handle)) continue;
      seen.add(p.id || p.handle);
      out.push(p);
      fresh += 1;
    }
    if (!fresh || batch.length < 250) break;
  }
  return out;
}

function downloadUrl(src) {
  const clean = String(src).split('?')[0];
  if (clean.toLowerCase().endsWith('.png')) return clean;
  return `${src}${String(src).includes('?') ? '&' : '?'}width=1400`;
}

async function saveImage(handle, src) {
  const dest = join(IMG, `${handle}.webp`);
  const thumb = join(IMG, `${handle}-480.webp`);
  if (existsSync(dest)) {
    const meta = await sharp(dest).metadata();
    const hasThumb = existsSync(thumb);
    return { width: meta.width || 0, height: meta.height || 0, thumb: hasThumb };
  }
  const buf = await getBuf(downloadUrl(src));
  const rotated = sharp(buf, { failOn: 'none' }).rotate();
  const meta = await rotated.metadata();
  let input = buf;
  if (meta.hasAlpha) input = await sharp(buf, { failOn: 'none' }).rotate().flatten({ background: '#ffffff' }).toBuffer();
  const large = await sharp(input, { failOn: 'none' }).rotate().resize({ width: 960, withoutEnlargement: true }).webp({ quality: 68, effort: 4 }).toBuffer();
  const info = await sharp(large).metadata();
  writeFileSync(dest, large);
  let hasThumb = false;
  if ((info.width || 0) > 520) {
    const small = await sharp(large).resize({ width: 480 }).webp({ quality: 64, effort: 4 }).toBuffer();
    writeFileSync(thumb, small);
    hasThumb = true;
  }
  return { width: info.width || 0, height: info.height || 0, thumb: hasThumb };
}

async function pool(items, n, fn) {
  let cursor = 0;
  async function worker() {
    while (cursor < items.length) {
      const i = cursor;
      cursor += 1;
      await fn(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: n }, () => worker()));
}

function redirectSources(text) {
  const srcs = [];
  for (const line of text.split('\n')) {
    if (!line || line.startsWith('#')) continue;
    srcs.push(line.split(/\s+/)[0]);
  }
  return srcs;
}

async function sitemapPaths() {
  const index = await (await fetch(`${STORE}/sitemap.xml`, { headers: { 'user-agent': UA } })).text();
  const locs = [...index.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const paths = [];
  for (const loc of locs) {
    if (!/sitemap_(products|collections)_/i.test(loc)) continue;
    const xml = await (await fetch(loc, { headers: { 'user-agent': UA } })).text();
    for (const m of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
      paths.push(new URL(m[1]).pathname.replace(/\/$/, '') || '/');
    }
  }
  return paths;
}

async function main() {
  console.log('fetch collections');
  const collections = (await getJson(`${STORE}/collections.json?limit=250`)).collections || [];
  if (collections.length >= 250) throw new Error('collections.json filled a page; add pagination');
  console.log('collections', collections.length);

  console.log('fetch products.json');
  const products = await pagedProducts(`${STORE}/products.json`);
  console.log('products.json', products.length);
  const byHandle = new Map(products.map((p) => [p.handle, p]));

  const membership = {};
  const collectionProducts = {};
  for (const c of collections) {
    process.stdout.write(`collection ${c.handle} `);
    const list = await pagedProducts(`${STORE}/collections/${c.handle}/products.json`);
    membership[c.handle] = list.map((p) => p.handle);
    collectionProducts[c.handle] = list;
    for (const p of list) if (!byHandle.has(p.handle)) byHandle.set(p.handle, p);
    console.log(list.length, 'of', c.products_count);
  }

  const catalog = shapeCatalog({
    products: [...byHandle.values()],
    collections,
    membership,
    collectionProducts,
  });

  const pieces = Object.values(catalog.products).filter((p) => p.image);
  console.log('download images', pieces.length);
  let done = 0;
  let bytes = 0;
  const failed = [];
  await pool(pieces, 6, async (p) => {
    const raw = byHandle.get(p.handle);
    const src = raw && raw.images && raw.images[0] && raw.images[0].src;
    if (!src) {
      p.image = '';
      p.alt = '';
      p.alt_source = '';
      return;
    }
    try {
      const saved = await saveImage(p.handle, src);
      p.image_w = saved.width;
      p.image_h = saved.height;
      p.thumb = saved.thumb;
      bytes += statSync(join(IMG, `${p.handle}.webp`)).size;
      if (saved.thumb) bytes += statSync(join(IMG, `${p.handle}-480.webp`)).size;
    } catch (err) {
      failed.push(`${p.handle} ${err.message}`);
    }
    done += 1;
    if (done % 50 === 0) console.log(`  images ${done}/${pieces.length}`);
  });
  if (failed.length) {
    console.error(failed.slice(0, 20).join('\n'));
    throw new Error(`${failed.length} images failed`);
  }

  const mckinleyList = (catalog.collections['mckinley-upholstery'] && catalog.collections['mckinley-upholstery'].products) || [];
  const heroSrc = mckinleyList.map((h) => catalog.products[h]).find((p) => p && p.image);
  const heroFile = join(ROOT, 'src/assets/img/coll-mckinley-upholstery.jpg');
  if (heroSrc && !existsSync(heroFile)) {
    await sharp(join(IMG, `${heroSrc.handle}.webp`)).resize({ width: 1400, withoutEnlargement: true }).jpeg({ quality: 80 }).toFile(heroFile);
    writeFileSync('/tmp/mckinley-hero.txt', `${heroSrc.handle}\n${heroSrc.alt}\n${heroSrc.title}\n${heroSrc.vendor}\n`);
    console.log('mckinley hero', heroSrc.handle, heroSrc.alt);
  }

  writeFileSync(join(ROOT, 'src/data/catalog.json'), JSON.stringify({ tree: catalog.tree, collections: catalog.collections, products: catalog.products }));
  console.log('wrote catalog', Object.keys(catalog.products).length, 'products', Object.keys(catalog.collections).length, 'collections');

  let unmatched = [];
  try {
    const live = await sitemapPaths();
    const site = new Set([
      '/collections',
      ...Object.keys(catalog.collections).map((h) => `/collections/${h}`),
      ...Object.keys(catalog.products).map((h) => `/products/${h}`),
    ]);
    const redirectFile = join(ROOT, 'public/_redirects');
    const current = readFileSync(redirectFile, 'utf8');
    unmatched = unmatchedCatalogPaths(live, site, redirectSources(current));
    writeFileSync(redirectFile, mergeRedirectBlock(current, unmatched));
    console.log('unmatched live urls', unmatched.length);
  } catch (err) {
    console.error('sitemap compare failed', err);
    throw err;
  }

  const meta = {
    fetched_at: new Date().toISOString(),
    source: STORE,
    live_products: products.length,
    product_pages: Object.keys(catalog.products).length,
    collections: Object.keys(catalog.collections).length,
    alt_shopify: Object.values(catalog.products).filter((p) => p.alt_source === 'shopify').length,
    alt_generated: Object.values(catalog.products).filter((p) => p.alt_source === 'generated').length,
    images_missing: Object.values(catalog.products).filter((p) => !p.image).length,
    image_bytes: bytes,
    excluded: catalog.stats.excluded,
    gaps: catalog.stats.gaps,
    unmatched,
  };
  writeFileSync(join(ROOT, 'src/data/catalog-meta.json'), JSON.stringify(meta, null, 2));
  console.log(JSON.stringify({ ...meta, unmatched: unmatched.length, excluded: meta.excluded.length, gaps: meta.gaps.length }, null, 2));
  if (catalog.stats.gaps.length) {
    console.log('count gaps', catalog.stats.gaps.slice(0, 15));
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
