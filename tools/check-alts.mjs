import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { DECORATIVE_IDS, DECORATIVE_IMAGES } from '../src/data/decorative-images.mjs';

export function auditImgs(html, allowedIds = DECORATIVE_IDS) {
  const allowed = new Set(allowedIds);
  const problems = [];
  const tags = html.match(/<img\b[^>]*>/gi) || [];
  tags.forEach((tag, i) => {
    const alt = attr(tag, 'alt');
    const decorative = attr(tag, 'data-decorative');
    if (alt === null) {
      problems.push({ i, problem: 'missing alt', tag: tag.slice(0, 200) });
      return;
    }
    if (alt.trim() === '') {
      if (!decorative || !allowed.has(decorative)) {
        problems.push({ i, problem: 'empty alt is not a listed decorative image', decorative, tag: tag.slice(0, 200) });
      }
      return;
    }
    if (decorative && !allowed.has(decorative)) {
      problems.push({ i, problem: 'unknown decorative id on a content image', decorative, tag: tag.slice(0, 200) });
    }
  });
  return problems;
}

function attr(tag, name) {
  const m = tag.match(new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i'));
  if (m) return m[2] ?? m[3] ?? '';
  // HTML minifier writes empty alt as a boolean attribute: <img alt ...>
  if (new RegExp(`\\b${name}(?=\\s|/|>)`, 'i').test(tag)) return '';
  return null;
}

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, out);
    else if (name.endsWith('.html')) out.push(p);
  }
  return out;
}

export function isCatalogPage(rel) {
  const p = rel.replace(/\\/g, '/');
  return p === 'collections.html' || p.startsWith('collections/') || p.startsWith('products/');
}

export function scanCatalogHtml(distDir) {
  const files = walk(distDir);
  const problems = [];
  let pages = 0;
  let imgs = 0;
  for (const file of files) {
    const rel = file.slice(distDir.length).replace(/^[/\\]/, '');
    if (!isCatalogPage(rel)) continue;
    pages += 1;
    const html = readFileSync(file, 'utf8');
    imgs += (html.match(/<img\b/gi) || []).length;
    for (const problem of auditImgs(html)) problems.push({ file: rel, ...problem });
  }
  return { pages, imgs, problems, decorative: DECORATIVE_IMAGES };
}

function main() {
  const dist = process.argv[2] || 'dist';
  const report = scanCatalogHtml(dist);
  console.log(`catalog pages ${report.pages}  imgs ${report.imgs}  alt problems ${report.problems.length}`);
  console.log('decorative images allowed to use alt=""');
  for (const d of report.decorative) console.log(`  ${d.id}: ${d.reason}`);
  for (const p of report.problems.slice(0, 30)) console.log(`  ${p.problem} ${p.file} ${p.decorative || ''} ${p.tag || ''}`);
  if (!report.pages) {
    console.error('no catalog pages were built');
    process.exit(1);
  }
  if (report.problems.length) process.exit(1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
