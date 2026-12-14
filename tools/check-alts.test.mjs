import assert from 'node:assert/strict';
import test from 'node:test';
import { DECORATIVE_IDS, DECORATIVE_IMAGES } from '../src/data/decorative-images.mjs';
import { auditImgs, isCatalogPage } from './check-alts.mjs';

test('decorative image ids are unique and each one explains why the alt is empty', () => {
  assert.equal(new Set(DECORATIVE_IDS).size, DECORATIVE_IDS.length);
  for (const row of DECORATIVE_IMAGES) {
    assert.ok(row.reason.length > 20, row.id);
    assert.equal(row.id.includes(' '), false);
  }
});

test('catalog img tags need an alt, and empty alt only when the image is listed', () => {
  assert.deepEqual(auditImgs('<img alt="Hartford dining table in brown maple">'), []);
  assert.equal(auditImgs('<img src="/a.webp">').length, 1);
  assert.equal(auditImgs('<img alt="" src="/a.webp">')[0].problem.includes('empty'), true);
  assert.deepEqual(auditImgs('<img alt="" data-decorative="gallery-thumb" src="/a.webp">'), []);
  assert.deepEqual(auditImgs('<img alt data-decorative="gallery-thumb" src="/a.webp">'), []);
  assert.equal(auditImgs('<img alt src="/a.webp">')[0].problem.includes('empty'), true);
  assert.equal(auditImgs('<img alt="" data-decorative="not-listed" src="/a.webp">').length, 1);
  assert.equal(auditImgs('<img alt="A sofa" data-decorative="not-listed">')[0].problem.includes('unknown'), true);
  assert.equal(isCatalogPage('products/city-sofa.html'), true);
  assert.equal(isCatalogPage('collections.html'), true);
  assert.equal(isCatalogPage('collections/mckinley-upholstery.html'), true);
  assert.equal(isCatalogPage('pages/contact-us.html'), false);
});
