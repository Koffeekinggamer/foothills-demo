/** Fail if town page or hub copy contains a dash. Phone numbers may keep their hyphens.
 *  Usage: node --experimental-strip-types tools/check-dashes.mjs
 *  Also scans built HTML under dist/ when that folder exists. */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { COPY, HUB, TOWNS, copyStrings, hubStrings } from '../src/data/towns.ts';

const DASH = /[\u2010\u2011\u2012\u2013\u2014\u2015\u2212-]/;
const PHONE = '(864) 457-2400';

export function stripPhones(text) {
  return text.split(PHONE).join('').split('{phone}').join('');
}

export function dashHits(text) {
  const cleaned = stripPhones(text);
  const hits = [];
  for (let i = 0; i < cleaned.length; i++) {
    if (DASH.test(cleaned[i])) hits.push(cleaned.slice(Math.max(0, i - 24), i + 24));
  }
  return hits;
}

function walkHtml(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walkHtml(p, out);
    else if (name.endsWith('.html')) out.push(p);
  }
  return out;
}

function visibleText(html) {
  const main = html.split('<main').slice(1).join('<main').split('</main>')[0] || '';
  const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1] || '';
  const desc = (html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '';
  const alts = [...main.matchAll(/alt="([^"]*)"/g)].map((m) => m[1]);
  const body = main
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"');
  return [title, desc, body, ...alts].join('\n');
}

export function findDashProblems() {
  const problems = [];
  const blobs = [
    ['hub', hubStrings().join('\n')],
    ...TOWNS.map((t) => [t.slug, copyStrings(t).join('\n')]),
  ];
  for (const [label, text] of blobs) {
    for (const hit of dashHits(text)) problems.push(`${label}: ${JSON.stringify(hit)}`);
  }
  const roots = ['dist', 'dist/foothills-demo'];
  const pages = new Set([HUB.slug, ...TOWNS.map((t) => t.slug)]);
  for (const root of roots) {
    for (const file of walkHtml(root)) {
      const base = file.split('/').pop().replace(/\.html$/, '');
      if (!pages.has(base) && !file.includes('areas-we-serve')) continue;
      for (const hit of dashHits(visibleText(readFileSync(file, 'utf8')))) {
        problems.push(`${file}: ${JSON.stringify(hit)}`);
      }
    }
  }
  return problems;
}

const isMain = process.argv[1] && process.argv[1].endsWith('check-dashes.mjs');
if (isMain) {
  const problems = findDashProblems();
  if (problems.length) {
    console.error(problems.join('\n'));
    process.exit(1);
  }
  console.log(`no dashes in ${TOWNS.length} town pages or ${HUB.slug}`);
  if (!COPY.order.includes('ship nationwide')) {
    console.error('missing nationwide shipping line');
    process.exit(1);
  }
}
