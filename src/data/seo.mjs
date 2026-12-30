/** Public SEO helpers. Tested at the module seam in tools/seo.test.mjs. */
import { claimsAmish } from './origin.mjs';
import catalog from './catalog.json' with { type: 'json' };

export const AI_CRAWLERS = [
  'Googlebot',
  'Bingbot',
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'PerplexityBot',
  'ClaudeBot',
  'Google-Extended',
  'Applebot-Extended',
];

const BRAND = 'Foothills Amish Furniture';
const SHORT = 'Foothills';
export const PRODUCTION_ORIGIN = 'https://foothillsamishfurniture.com';

export function robotsTxt(production, origin = PRODUCTION_ORIGIN) {
  if (!production) return 'User-agent: *\nDisallow: /\n';
  const blocks = AI_CRAWLERS.map((bot) => `User-agent: ${bot}\nAllow: /\n`);
  blocks.push(
    'User-agent: *\nAllow: /\n',
    `Sitemap: ${origin}/sitemap.xml\n`,
  );
  return blocks.join('\n');
}

/** Document title, at most 60 characters. Pass a product to disambiguate identical names. */
export function pageTitle(name, max = 60) {
  const clean = String(name).replace(/\s+/g, ' ').trim()
    .replace(/\s*\|\s*Foothills Amish Furniture\s*$/i, '')
    .replace(/\s*\|\s*Foothills\s*$/i, '');
  const full = `${clean} | ${BRAND}`;
  if (full.length <= max) return full;
  const mid = `${clean} | ${SHORT}`;
  if (mid.length <= max) return mid;
  const words = clean.split(' ');
  let tail = '';
  const last = words[words.length - 1] || '';
  if (words.length >= 2 && /\d/.test(last)) {
    const prev = words[words.length - 2];
    tail = /inch|in\.?|inches/i.test(last) ? `${prev} ${last}` : last;
  }
  const budget = max - ` | ${SHORT}`.length;
  if (tail && tail.length + 1 < budget) {
    const tailWords = tail.split(' ');
    const core = words.slice(0, -tailWords.length);
    const head = [];
    for (const word of core) {
      const trial = [...head, word].join(' ');
      if (trial.length <= budget - tail.length - 1) head.push(word);
      else break;
    }
    const cut = [...head, tail].join(' ').trim();
    if (cut && cut.length <= budget) return `${cut} | ${SHORT}`;
  }
  let cut = clean.slice(0, budget);
  const space = cut.lastIndexOf(' ');
  if (space > 24) cut = cut.slice(0, space);
  cut = cut.replace(/[|,;:\s]+$/g, '');
  return `${cut} | ${SHORT}`;
}

const titleGroups = new Map();
for (const product of Object.values(catalog.products || {})) {
  const base = pageTitle(product.title);
  if (!titleGroups.has(base)) titleGroups.set(base, []);
  titleGroups.get(base).push(product);
}

function titleHint(product, group) {
  const words = String(product.title).split(/\s+/);
  for (const word of words) {
    if (word.length < 3) continue;
    const unique = group.every((item) => item.handle === product.handle || !item.title.includes(word));
    if (unique) return word.replace(/[(),]/g, '');
  }
  return String(product.handle).split('-').pop();
}

/** Title for a catalog product. Identical generated titles pick up a word that sets them apart. */
export function productPageTitle(product) {
  const base = pageTitle(product.title);
  const group = titleGroups.get(base) || [product];
  if (group.length < 2) return base;
  const hint = titleHint(product, group);
  const brand = ` | ${SHORT}`;
  let name = base.replace(/ \| Foothills(?: Amish Furniture)?$/, '');
  const extra = ` (${hint})`;
  while (name.length + extra.length + brand.length > 60 && name.includes(' ')) {
    name = name.replace(/^\S+\s+/, '');
  }
  const titled = `${name}${extra}${brand}`;
  return titled.length <= 60 ? titled : `${name.slice(0, 60 - extra.length - brand.length)}${extra}${brand}`;
}

export function metaDescription(text, max = 160) {
  const clean = String(text).replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  let cut = clean.slice(0, max);
  const space = cut.lastIndexOf(' ');
  if (space > 80) cut = cut.slice(0, space);
  cut = cut.replace(/[,;:\s]+$/g, '');
  if (!/[.!?]$/.test(cut)) cut = `${cut}.`;
  if (cut.length > max) cut = `${cut.slice(0, max - 1).replace(/[,;:\s]+$/g, '')}.`;
  return cut;
}

export function productIsAmish(product) {
  if (!product) return false;
  return claimsAmish([product.vendor, product.title, ...(product.tags || []), ...(product.paras || []), ...(product.bullets || [])]);
}

function joinWithin(parts, max = 160) {
  let out = '';
  for (const part of parts) {
    const next = out ? `${out} ${part}` : part;
    if (next.length <= max) out = next;
  }
  return out;
}

/** Meta description that matches the product page: Amish only when the piece is tagged Amish-Made. */
export function productMetaDescription(product) {
  const title = productPageTitle(product).replace(/ \| Foothills(?: Amish Furniture)?$/, '');
  const vendor = product.vendor || 'the maker';
  const amish = productIsAmish(product);
  const sofa = /\bcouch(?:es)?\b/i.test(`${title} ${product.type || ''}`) ? 'Custom couch and sofa options.' : '';
  const origin = !amish
    ? 'This piece is not Amish made.'
    : product.wood === 'Mattress'
      ? 'Ask us about sizes and comfort.'
      : product.wood === 'Poly lumber'
        ? 'Amish made poly outdoor furniture, built to order.'
        : product.wood === 'Upholstered'
          ? 'Built to order.'
          : 'Amish made, built to order in your choice of wood and finish.';
  const parts = [`${title} by ${vendor}.`, origin];
  if (sofa) parts.push(sofa);
  parts.push('See it at our Landrum, SC showroom.', 'We ship nationwide.');
  return joinWithin(parts);
}

export function breadcrumbLd(items, origin = PRODUCTION_ORIGIN) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: origin + (item.path === '/' ? '/' : item.path),
    })),
  };
}

/** SearchAction shape current Google guidance accepts (EntryPoint urlTemplate). */
export function searchAction(searchUrl) {
  return {
    '@type': 'SearchAction',
    target: { '@type': 'EntryPoint', urlTemplate: `${searchUrl}?q={search_term_string}` },
    'query-input': 'required name=search_term_string',
  };
}

export const LLMS_FACTS = {
  name: 'Foothills Amish Furniture',
  owners: 'Judson and Patricia Miller',
  street: '106 E. Rutherford St',
  city: 'Landrum',
  region: 'SC',
  zip: '29356',
  phone: '(864) 457-2400',
  hours: 'Monday through Saturday, 10 a.m. to 5 p.m. Eastern. Closed Sunday.',
  origin: 'Most of the wood furniture is Amish made in Ohio and Indiana. Pieces that are not Amish made are labeled, including Smith Brothers upholstery.',
  delivery: 'We ship nationwide with white glove delivery. Delivery fees depend on the location.',
  buy: 'There is no online cart. Order by phone or the contact form. A showroom visit is the best way to choose wood and finish.',
  lead: 'Custom orders can take from 3 weeks to 16 weeks to ship. Most ship in 8 to 10 weeks. In-stock white glove delivery is usually within 10 days.',
};

export function llmsTxt() {
  const f = LLMS_FACTS;
  const o = PRODUCTION_ORIGIN;
  return `# ${f.name}

> Family-owned furniture showroom in ${f.city}, South Carolina, owned by ${f.owners}. ${f.origin} ${f.buy}

## Showroom

- Address: ${f.street}, ${f.city}, ${f.region} ${f.zip}
- Phone: ${f.phone}
- Hours: ${f.hours}
- Directions: https://maps.google.com/?daddr=106+E.+Rutherford+St,+Landrum,+SC+29356
- Book a visit: ${o}/pages/book
- Contact: ${o}/pages/contact-us

## What we sell

- Solid wood dining, bedroom, living room, office, and outdoor furniture. Most wood pieces are built to order.
- ${f.origin}
- Woods, stains, hardware, and fabrics are chosen in the showroom or with a specialist. See ${o}/pages/customize
- Custom cabinetry (MillerBilt) is booked separately: ${o}/pages/cabinetry-page

## Ordering and delivery

- ${f.buy}
- ${f.delivery}
- ${f.lead}
- Lead times are the ranges published on the FAQ: ${o}/pages/faq

## Pages worth citing

- [Our story](${o}/pages/our-story)
- [FAQ](${o}/pages/faq)
- [Shipping and delivery](${o}/pages/shipping-delivery)
- [Wood species](${o}/pages/wood-species-guide)
- [Finishes](${o}/pages/wood-finishes)
- [Shop by room](${o}/collections)
- [See It in My Space](${o}/see-it-in-my-space)
- [Search](${o}/search)

## Social

- [Facebook](https://www.facebook.com/FoothillsAmishFurniture)
- [Instagram](https://www.instagram.com/foothillsamishfurniture/)
- [Pinterest](https://www.pinterest.com/foothillsamish/)
`;
}

/** Longer companion file. FAQ answers are the published showroom FAQ, with the old damage-line phone normalized to the showroom number. */
export function llmsFull(faq) {
  const body = (faq || []).map((item) => {
    const answer = item.a.map((line) => line.replaceAll('843-371-4636', '(864) 457-2400')).join('\n\n');
    return `### ${item.q}\n\n${answer}`;
  }).join('\n\n');
  return `${llmsTxt()}
## Frequently asked questions

These are the questions and answers published on the FAQ page.

${body}
`;
}
