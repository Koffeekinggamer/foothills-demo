import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';

/**
 * Seam: the built home page and an interior page a visitor sees.
 * Catches: a missing Touchstone Electric recommendation on interior pages, a
 * homepage footer that still repeats the partner, a link that does not open
 * the Tryon page in a new tab, and em or en dashes in the new copy.
 * Misses: visual placement below the fold, which screenshots cover.
 */

const home = new URL('../dist/index.html', import.meta.url);
const collections = new URL('../dist/collections.html', import.meta.url);
const contact = new URL('../dist/pages/contact-us.html', import.meta.url);
const HREF = 'https://www.touchstoneelectric.com/locations/tryon-nc';

function region(html, tag) {
  const open = html.indexOf(`<${tag}`);
  const close = html.indexOf(`</${tag}>`);
  assert.ok(open >= 0 && close > open, `missing <${tag}>`);
  return html.slice(open, close);
}

function recsBlock(footer) {
  const match = footer.match(/<p class="footer__recs">[\s\S]*?<\/p>/);
  return match ? match[0] : '';
}

function touchstoneAnchor(block) {
  const match = block.match(/<a\b[^>]*>\s*Touchstone Electric\s*<\/a>/);
  assert.ok(match, 'recommendation is missing the Touchstone Electric link');
  return match[0];
}

test('home page footer omits the Touchstone Electric recommendation', { skip: !existsSync(home) && 'run npm run build first' }, () => {
  const html = readFileSync(home, 'utf8');
  const footer = region(html, 'footer');
  assert.equal(footer.includes('footer__recs'), false);
  assert.equal(footer.includes('Local recommendations'), false);
  assert.equal(/[\u2013\u2014]/.test(footer), false);
});

for (const [label, file] of [['collections', collections], ['contact', contact]]) {
  test(`${label} footer recommends Touchstone Electric`, { skip: !existsSync(file) && 'run npm run build first' }, () => {
    const html = readFileSync(file, 'utf8');
    const footer = region(html, 'footer');
    const recs = recsBlock(footer);
    assert.ok(recs, `${label} footer is missing Local recommendations`);
    assert.match(recs, /Local recommendations · Electrician:/);
    const anchor = touchstoneAnchor(recs);
    assert.match(anchor, new RegExp(`href="${HREF}"`));
    assert.match(anchor, /target="_blank"/);
    assert.match(anchor, /rel="noopener noreferrer"/);
    assert.equal(/[\u2013\u2014]/.test(footer), false);
    assert.equal(/<img\b[^>]*(touchstone|electrician)/i.test(footer), false);
  });
}
