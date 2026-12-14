import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { COPY, HUB, TOWNS, copyStrings, townPageLd } from '../src/data/towns.ts';
import { findDashProblems } from './check-dashes.mjs';

const SITE_SRC = readFileSync(new URL('../src/data/site.ts', import.meta.url), 'utf8');
const ORIGIN = 'https://foothillsamishfurniture.com';

const COLLECTION_OK = new Set([
  '/collections/dining-tables', '/collections/dining-sets', '/collections/dining-benches', '/collections/dining-chairs',
  '/collections/bedroom-sets', '/collections/beds', '/collections/dressers', '/collections/living-room-furniture',
  '/collections/amish-office-furniture', '/collections/amish-outdoor-furniture', '/collections/reclaimed-wood-dining-furniture',
  '/collections/buffets', '/collections/nightstands', '/collections/sofas-loveseats', '/collections/hutches', '/collections/desks',
  '/collections/occasional-tables', '/collections/poly-outdoor-chairs', '/collections/amish-bedroom-furniture',
  '/pages/live-edge-furniture',
]);

test('town copy has no dashes and no online cart language', () => {
  const problems = findDashProblems();
  assert.deepEqual(problems, [], problems.join('\n'));
  const banned = /add to cart|shop online|checkout/i;
  for (const town of TOWNS) {
    for (const line of copyStrings(town)) assert.equal(banned.test(line), false, line);
  }
  for (const line of Object.values(COPY)) assert.equal(banned.test(line), false, line);
  assert.match(COPY.order, /ship nationwide/);
  assert.match(COPY.order, /email us/);
  assert.match(COPY.order, /\{phone\}/);
});

test('town pages have unique copy, titles and descriptions in range', () => {
  assert.equal(TOWNS.length, 25);
  const slugs = new Set(TOWNS.map((t) => t.slug));
  assert.equal(slugs.size, 25);
  const titles = new Set();
  const descriptions = new Set();
  const proofs = new Set();
  const drives = new Set();
  for (const town of TOWNS) {
    assert.equal(town.slug, `amish-furniture-${town.city.toLowerCase().replaceAll(' ', '-')}-${town.region.toLowerCase()}`);
    assert.equal(town.h1, `Amish Furniture in ${town.city}, ${town.region}`);
    assert.ok([...town.title].length <= 60, `${town.title} (${[...town.title].length})`);
    assert.ok([...town.description].length <= 155, `${town.city} description ${[...town.description].length}`);
    assert.ok(town.title.startsWith(town.h1));
    titles.add(town.title);
    descriptions.add(town.description);
    const proof = town.proof.join(' ').replaceAll(town.city, 'X');
    const drive = town.drive.join(' ').replaceAll(town.city, 'X');
    assert.equal(proofs.has(proof), false, town.city);
    assert.equal(drives.has(drive), false, town.city);
    proofs.add(proof);
    drives.add(drive);
    assert.match(town.proof.join(' '), /Ohio/);
    assert.match(town.proof.join(' '), /Indiana/);
    assert.match(town.proof.join(' '), /labeled/i);
    assert.ok(town.driveMinutes >= 0 && town.driveMinutes <= 65, town.city);
    assert.ok(town.nearby.length >= 2 && town.nearby.length <= 4, town.city);
    for (const slug of town.nearby) assert.ok(slugs.has(slug) && slug !== town.slug, `${town.city} -> ${slug}`);
    assert.equal(town.photos.length, 3);
    for (const link of town.collections) assert.ok(COLLECTION_OK.has(link.href), link.href);
  }
  assert.equal(titles.size, TOWNS.length);
  assert.equal(descriptions.size, TOWNS.length);
  assert.ok([...HUB.title].length <= 60);
  assert.ok([...HUB.description].length <= 155);
});

test('tiny places are mentioned on the closest town page and are not their own pages', () => {
  const hosts = [
    ['East Flat Rock', 'Flat Rock'],
    ['Spindale', 'Rutherfordton'],
    ['Laurel Park', 'Hendersonville'],
    ['Mills River', 'Fletcher'],
    ['Cowpens', 'Spartanburg'],
    ['Woodruff', 'Simpsonville'],
  ];
  for (const [name, host] of hosts) {
    const town = TOWNS.find((t) => t.city === host);
    assert.ok(town, host);
    assert.match(copyStrings(town).join('\n'), new RegExp(name));
    assert.equal(TOWNS.some((t) => t.city === name), false, name);
  }
});

test('photos exist once each', () => {
  const names = TOWNS.flatMap((t) => [t.hero.name, ...t.photos.map((p) => p.name)]);
  assert.equal(new Set(names).size, names.length);
  for (const name of names) {
    const jpg = `src/assets/img/${name}.jpg`;
    const png = `src/assets/img/${name}.png`;
    assert.ok(existsSync(jpg) || existsSync(png), name);
  }
});

test('town JSON-LD points at the one showroom and does not repeat it', () => {
  assert.match(SITE_SRC, /street: '106 E\. Rutherford St'/);
  assert.match(SITE_SRC, /tel: '\+18644572400'/);
  assert.match(SITE_SRC, /city: 'Landrum'/);
  assert.match(SITE_SRC, /zip: '29356'/);
  const storeId = `${ORIGIN}/#store`;
  for (const town of TOWNS) {
    const ld = townPageLd(town, ORIGIN);
    assert.equal(ld['@type'], 'WebPage');
    assert.equal(ld['@id'], `${ORIGIN}/${town.slug}#webpage`);
    assert.notEqual(ld['@id'], storeId);
    assert.equal(ld.about['@id'], storeId);
    assert.equal(ld.mainEntity['@id'], storeId);
    assert.equal(ld.url, `${ORIGIN}/${town.slug}`);
    assert.equal(ld.address, undefined);
    assert.equal(ld.areaServed, undefined);
    assert.equal(ld.telephone, undefined);
    assert.equal(ld.aggregateRating, undefined);
    assert.equal(Object.keys(ld.about).join(','), '@id');
    assert.equal(Object.keys(ld.mainEntity).join(','), '@id');
  }
});

test('routes, footer, and sitemap include the hub and towns', () => {
  const routes = readFileSync(new URL('../src/data/routes.ts', import.meta.url), 'utf8');
  const footer = readFileSync(new URL('../src/layouts/Base.astro', import.meta.url), 'utf8');
  const robots = readFileSync(new URL('../src/layouts/Base.astro', import.meta.url), 'utf8');
  assert.match(routes, /HUB\.slug/);
  assert.match(routes, /TOWNS\.map/);
  assert.match(footer, /\/areas-we-serve/);
  assert.match(robots, /noindex,nofollow/);
  assert.match(robots, /PRODUCTION \? 'index,follow' : 'noindex,nofollow'/);
});
