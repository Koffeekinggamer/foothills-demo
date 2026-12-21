import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';

/**
 * Seam: the built home page HTML a visitor sees.
 * Catches: a missing Touchstone Electric recommendation, a link that does not
 * open the Tryon page in a new tab, the note landing in the home main content,
 * and em or en dashes in the new copy.
 * Misses: visual placement below the fold, which screenshots cover.
 */

const home = new URL('../dist/index.html', import.meta.url);
const HREF = 'https://www.touchstoneelectric.com/locations/tryon-nc';

function region(html, tag) {
  const open = html.indexOf(`<${tag}`);
  const close = html.indexOf(`</${tag}>`);
  assert.ok(open >= 0 && close > open, `missing <${tag}>`);
  return html.slice(open, close);
}

function touchstoneAnchor(footer) {
  const match = footer.match(/<a\b[^>]*>\s*Touchstone Electric\s*<\/a>/);
  assert.ok(match, 'footer is missing the Touchstone Electric link');
  return match[0];
}

test('home page footer recommends Touchstone Electric below the main content', { skip: !existsSync(home) && 'run npm run build first' }, () => {
  const html = readFileSync(home, 'utf8');
  const main = region(html, 'main');
  const footer = region(html, 'footer');
  const anchor = touchstoneAnchor(footer);

  assert.match(footer, /Local recommendations · Electrician:/);
  assert.match(anchor, new RegExp(`href="${HREF}"`));
  assert.match(anchor, /target="_blank"/);
  assert.match(anchor, /rel="noopener noreferrer"/);
  assert.equal(main.includes('Touchstone Electric'), false);
  assert.equal(main.includes(HREF), false);
  assert.equal(/[—–]/.test(footer), false);
  assert.equal(/<img\b[^>]*(touchstone|electrician)/i.test(footer), false);
});
