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
const cabinetry = new URL('../dist/pages/cabinetry-page.html', import.meta.url);
const HREF = 'https://www.touchstoneelectric.com/locations/tryon-nc';
const DASH = /[\u2013\u2014]/;
const ADDED = [
  {
    name: 'Vintage Homes',
    category: 'Builder',
    location: 'North Charleston, SC',
    description: 'Full-service residential construction company building custom homes in the greater Charleston area.',
    href: 'https://www.myvintagehomes.com/',
  },
  {
    name: 'Bridgeman Builders',
    category: 'Builder',
    location: 'Landrum, SC',
    description: 'Our recommended contractor for new home builds and large remodel projects in the South Carolina Upstate and in North Carolina.',
    href: 'https://ig.me/m/bridgeman_builders',
  },
  {
    name: 'Brittanya Tammearu Interiors',
    category: 'Interior designer',
    location: 'Charleston, Greenville & Asheville',
    description: 'Full-service interior design in Charleston, Greenville, and Asheville.',
    href: 'https://brittanyatammearuinteriors.com/',
  },
];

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
  assert.equal(PARTNERS.some((partner) => partner.logo === 'vintage-homes.webp'), false);
  for (const expected of ADDED) {
    const partner = PARTNERS.find((item) => item.name === expected.name);
    assert.ok(partner, expected.name);
    assert.equal(partner.category, expected.category);
    assert.equal(partner.location, expected.location);
    assert.equal(partner.description, expected.description);
    assert.equal(partner.href, expected.href);
    assert.ok(partner.logo.length > 0);
    assert.ok(partner.logoAlt.length > 0);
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
  for (const expected of ADDED) {
    assert.match(main, new RegExp(expected.name));
    assert.match(main, new RegExp(`href="${expected.href}"`));
    assert.match(main, new RegExp(expected.location.replaceAll('&', '&amp;')));
  }
  assert.match(main, /Bridgeman Builders/);
});

function partnerNetwork(html) {
  const start = html.indexOf('id="partner-network"');
  assert.ok(start >= 0, 'cabinetry page is missing the Partner Network section');
  const end = html.indexOf('</section>', start);
  assert.ok(end > start, 'cabinetry Partner Network section is not closed');
  return html.slice(start, end);
}

function recommendedPartners(html) {
  const start = html.indexOf('Designers and builders we recommend');
  assert.ok(start >= 0, 'cabinetry page is missing the recommended partners heading');
  const end = html.indexOf('</section>', start);
  assert.ok(end > start, 'recommended partners section is not closed');
  return html.slice(start, end);
}

test('cabinetry page Partner Network lists the added partners', { skip: !existsSync(cabinetry) && 'run npm run build first' }, () => {
  const html = readFileSync(cabinetry, 'utf8');
  const main = region(html, 'main');
  const network = partnerNetwork(main);
  assert.match(main, /id="partner-network"/);
  assert.match(main, /Our partner network/);
  assert.match(network, /Touchstone Electric/);
  assert.match(network, new RegExp(`href="${HREF}"`));
  for (const expected of ADDED) {
    assert.match(main, new RegExp(expected.name));
  }
  const cards = [...network.matchAll(/<a\b[^>]*class="[^"]*partner-card[^"]*"[^>]*>[\s\S]*?<\/a>/g)];
  assert.equal(cards.length, 1, 'cabinetry Partner Network should keep only partners missing from the recommended list');
  for (const card of cards) {
    const img = card[0].match(/<img\b[^>]*>/);
    assert.ok(img, 'partner card is missing a logo image');
    assert.match(img[0], /\bwidth="\d+"/);
    assert.match(img[0], /\bheight="\d+"/);
  }
  assert.equal(DASH.test(network), false);
});

test('cabinetry page lists each partner once', { skip: !existsSync(cabinetry) && 'run npm run build first' }, () => {
  const html = readFileSync(cabinetry, 'utf8');
  const main = region(html, 'main');
  const recommended = recommendedPartners(main);
  const network = partnerNetwork(main);
  const recommendedNames = [...recommended.matchAll(/<h3 class="h4">([^<]+)<\/h3>/g)].map((match) => match[1]);
  const networkNames = [...network.matchAll(/<h3 class="partner-card__title">([^<]+)<\/h3>/g)].map((match) => match[1]);
  const listed = [...recommendedNames, ...networkNames];
  const counts = new Map();
  for (const name of listed) counts.set(name, (counts.get(name) ?? 0) + 1);

  assert.deepEqual(recommendedNames, ['Brittanya Tammearu Interiors', 'Vintage Homes', 'Bridgeman Builders']);
  assert.deepEqual(networkNames, ['Touchstone Electric']);
  for (const partner of PARTNERS) {
    assert.equal(counts.get(partner.name), 1, `${partner.name} should appear once on the cabinetry page`);
  }
  assert.equal(listed.length, PARTNERS.length);
  assert.equal(network.includes('Vintage Homes'), false);
  assert.equal(network.includes('Bridgeman Builders'), false);
  assert.equal(network.includes('Brittanya Tammearu Interiors'), false);
  assert.match(network, /partner-grid--solo/);
  assert.match(main.slice(main.indexOf('id="partner-network"')), /Touchstone Electric/);
});
