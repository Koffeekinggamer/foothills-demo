import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import catalog from '../src/data/catalog.json' with { type: 'json' };
import { metaDescription, pageTitle } from '../src/data/seo.mjs';
import { COPY, HUB, TOWNS, copyStrings } from '../src/data/towns.ts';
import { findDashProblems } from './check-dashes.mjs';

const SITE_SRC = readFileSync(new URL('../src/data/site.ts', import.meta.url), 'utf8');
const ORIGIN = 'https://foothillsamishfurniture.com';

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
    const titled = pageTitle(town.h1);
    const described = metaDescription(town.description);
    assert.ok([...titled].length <= 60, `${titled} (${[...titled].length})`);
    assert.ok([...described].length <= 160, `${town.city} description ${[...described].length}`);
    assert.ok(titled.startsWith(town.h1));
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
    for (const link of town.collections) {
      if (link.href.startsWith('/collections/')) {
        const handle = link.href.slice('/collections/'.length);
        assert.ok(catalog.collections[handle], link.href);
      } else {
        assert.equal(link.href, '/pages/live-edge-furniture');
      }
    }
  }
  assert.equal(titles.size, TOWNS.length);
  assert.equal(descriptions.size, TOWNS.length);
  assert.ok([...pageTitle(HUB.h1)].length <= 60);
  assert.ok([...metaDescription(HUB.description)].length <= 160);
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

test('town pages use the SEO helpers and one showroom reference', () => {
  assert.match(SITE_SRC, /street: '106 E\. Rutherford St'/);
  assert.match(SITE_SRC, /tel: '\+18644572400'/);
  assert.match(SITE_SRC, /city: 'Landrum'/);
  assert.match(SITE_SRC, /zip: '29356'/);
  const slug = readFileSync(new URL('../src/pages/[slug].astro', import.meta.url), 'utf8');
  const hub = readFileSync(new URL('../src/pages/areas-we-serve.astro', import.meta.url), 'utf8');
  const ld = readFileSync(new URL('../src/data/ld.ts', import.meta.url), 'utf8');
  const fn = ld.slice(ld.indexOf('export function townPageLd'));
  assert.match(slug, /pageTitle\(town\.h1\)/);
  assert.match(slug, /metaDescription\(town\.description\)/);
  assert.match(slug, /breadcrumbLd\(/);
  assert.match(slug, /from '..\/data\/ld'/);
  assert.match(hub, /pageTitle\(HUB\.h1\)/);
  assert.match(hub, /breadcrumbLd\(/);
  assert.match(fn, /@id': `\$\{SITE\.origin\}\/#store`/);
  assert.match(fn, /spatialCoverage/);
  assert.equal(fn.includes('FurnitureStore'), false);
  assert.equal(fn.includes('areaServed'), false);
  assert.equal(ORIGIN.endsWith('foothillsamishfurniture.com'), true);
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
