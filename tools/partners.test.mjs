import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { PARTNERS } from '../src/data/partners.ts';

/**
 * Seam: the typed PARTNERS list, plus the built homepage HTML a visitor sees.
 * Catches: a missing partner record, a card that does not open Tryon in a new
 * tab, a logo that ships without width, height, lazy loading, or async decode,
 * the section landing in the wrong place, and em or en dashes in the new copy.
 * Misses: pixel layout and hover motion, which screenshots and overflow checks cover.
 */

const home = new URL('../dist/index.html', import.meta.url);
const HREF = 'https://www.touchstoneelectric.com/locations/tryon-nc';
const DASH = /[\u2013\u2014]/;

function region(html, tag) {
  const open = html.indexOf(`<${tag}`);
  const close = html.indexOf(`</${tag}>`);
  assert.ok(open >= 0 && close > open, `missing <${tag}>`);
  return html.slice(open, close);
}

test('PARTNERS starts with Touchstone Electric as a one-object record', () => {
  assert.ok(Array.isArray(PARTNERS));
  assert.ok(PARTNERS.length >= 1);
  const first = PARTNERS[0];
  assert.equal(first.name, 'Touchstone Electric');
  assert.equal(first.category, 'Electrician');
  assert.equal(first.location, 'Tryon, NC');
  assert.equal(first.description, 'Licensed electrical services in Tryon, NC and the Foothills, including panel upgrades, EV chargers, and whole-home generators.');
  assert.equal(first.href, HREF);
  assert.equal(typeof first.logo, 'string');
  assert.ok(first.logo.length > 0);
  assert.equal(typeof first.logoAlt, 'string');
  assert.ok(first.logoAlt.length > 0);
  for (const partner of PARTNERS) {
    const blob = [partner.name, partner.category, partner.location, partner.description, partner.logoAlt].join('\n');
    assert.equal(DASH.test(blob), false, partner.name);
  }
});

test('homepage Partner Network sits after Visit and links Touchstone Electric', { skip: !existsSync(home) && 'run npm run build first' }, () => {
  const html = readFileSync(home, 'utf8');
  const main = region(html, 'main');
  const visitAt = main.indexOf('id="visit"');
  const partnersAt = main.indexOf('id="partners"');
  assert.ok(visitAt >= 0, 'homepage is missing the Visit section');
  assert.ok(partnersAt > visitAt, 'Partner Network should follow the Visit section');
  assert.match(main, /Our partner network/);
  assert.match(main, /Companies we are proud to work with/);
  assert.match(main, /Local trades and businesses across the Foothills we trust to take care of homeowners with the same craftsmanship we expect in our showroom\./);

  const card = main.match(/<a\b[^>]*class="[^"]*partner-card[^"]*"[^>]*>[\s\S]*?<\/a>/);
  assert.ok(card, 'homepage is missing the partner card link');
  assert.match(card[0], new RegExp(`href="${HREF}"`));
  assert.match(card[0], /target="_blank"/);
  assert.match(card[0], /rel="noopener noreferrer"/);
  assert.match(card[0], /Touchstone Electric/);
  assert.match(card[0], /Electrician/);
  assert.match(card[0], /Tryon, NC/);
  assert.match(card[0], /Licensed electrical services in Tryon, NC and the Foothills/);

  const img = card[0].match(/<img\b[^>]*>/);
  assert.ok(img, 'partner card is missing a logo image');
  assert.match(img[0], /\bwidth="\d+"/);
  assert.match(img[0], /\bheight="\d+"/);
  assert.match(img[0], /loading="lazy"/);
  assert.match(img[0], /decoding="async"/);
  assert.match(img[0], /alt="[^"]+"/);
  assert.match(card[0], /<picture\b/);
  assert.match(card[0], /type="image\/webp"/);
  assert.equal(DASH.test(main.slice(partnersAt)), false);
  assert.equal(html.includes('TouchstoneElectricLogo.svg'), false);
});
