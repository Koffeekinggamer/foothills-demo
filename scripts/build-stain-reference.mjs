/** Build the owner stain reference from src/data/table-stains.mjs. */
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { TABLE_STAINS, STAIN_ORDER, stainById } from '../src/data/table-stains.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const speciesOrder = [
  ['brown-maple', 'Brown Maple'],
  ['cherry', 'Cherry'],
  ['hickory', 'Hickory'],
  ['quarter-sawn-white-oak', 'Quarter Sawn White Oak'],
  ['oak', 'Oak'],
  ['natural-walnut', 'Walnut'],
  ['rustic-walnut', 'Rustic Walnut'],
  ['spalted-maple', 'Spalted Maple'],
  ['rustic-reclaimed', 'Rustic / Reclaimed'],
  ['painted-two-tone', 'Painted / Two-Tone'],
];

function esc(value) {
  return String(value || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function chipTag(stain, prefix) {
  const img = `<img src="${prefix}${stain.chip}" alt="${esc(stain.label)} chip" width="128" height="128" decoding="async">`;
  if (!stain.approximate) return img;
  return `<div class="chipwrap">${img}<span class="approx">Approximate</span></div>`;
}

const rows = STAIN_ORDER.map((id) => stainById(id));

const md = [
  '# Stain reference',
  '',
  'Owner reference for See It in My Space stain choices. Color notes come from official chips and builder sheets. Antique Mahogany and Weatherwood use approximate builder poly samples.',
  '',
  'One page owner sheet: `docs/stain-reference.html` and `docs/stain-reference.png`. The same page is published at `/stain-reference.html` on the site preview. This markdown file keeps the full species notes and every source.',
  '',
  '## Approximate and unverified',
  '',
  '- Antique Mahogany: approximate. The chip is the Outdoor Retreat builder poly sample. It is not an official hardwood stain chip.',
  '- Weatherwood: approximate. The chip is the Outdoor Retreat catalog Weathered Wood swatch. The Foothills sheets call that color Weatherwood. It is not an official hardwood stain chip.',
  '- FinishWorks is the FC maker. Public FinishWorks sample pages do not list Almond FC-42000 or Manchester FC-42633. The chips used here are Spectrum images that retailers publish under those FC codes, and they match retailer chips labeled FC-42000 and FC-42633.',
  '- Spalted Maple, Rustic / Reclaimed, and Painted / Two-Tone have no official chips for the tinted stains.',
  '',
];

for (const stain of rows) {
  md.push(`## ${stain.label}${stain.code ? ` (${stain.code})` : ''}`);
  md.push('');
  md.push(`- Type: ${stain.type}`);
  md.push(`- Verified: ${stain.verified ? 'yes' : 'no'}`);
  if (stain.approximate) md.push('- Approximate: yes');
  md.push(`- Color: ${stain.color}`);
  md.push(`- Undertone: ${stain.undertone}`);
  md.push(`- Chip: ${stain.chip || 'none'}`);
  md.push(`- Chip source: ${stain.chipSource}`);
  md.push('- Sources:');
  for (const source of stain.sources) md.push(`  - ${source}`);
  md.push('- On each species:');
  for (const [id, label] of speciesOrder) {
    const note = stain.speciesNotes[id];
    if (note) md.push(`  - ${label}: ${note}`);
  }
  md.push('');
}

mkdirSync(join(root, 'docs'), { recursive: true });
writeFileSync(join(root, 'docs/stain-reference.md'), md.join('\n'));

function shortNote(note) {
  const text = String(note || '');
  const cut = text.split('. ')[0];
  return cut.endsWith('.') ? cut : `${cut}.`;
}

function htmlPage(prefix) {
  const cards = rows.map((stain) => {
    const notes = speciesOrder
      .map(([id, label]) => stain.speciesNotes[id] ? `<span><strong>${esc(label)}:</strong> ${esc(shortNote(stain.speciesNotes[id]))}</span>` : '')
      .join(' ');
    const source = stain.sources[0] || stain.chipSource;
    return `<article class="card">
      ${chipTag(stain, prefix)}
      <div>
        <h2>${esc(stain.label)}${stain.code ? ` <span>${esc(stain.code)}</span>` : ''}${stain.approximate ? ' <em>Approximate</em>' : stain.verified ? '' : ' <em>unverified</em>'}</h2>
        <p><strong>Color:</strong> ${esc(stain.color)} <strong>Undertone:</strong> ${esc(stain.undertone)}</p>
        <p class="species">${notes}</p>
        <p class="src">${esc(source)}</p>
      </div>
    </article>`;
  }).join('\n');
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Stain reference</title>
  <style>
    @page { size: landscape; margin: 8mm; }
    body { margin: 0; font: 10px/1.25 Georgia, serif; color: #2b241c; background: #f6f1e8; }
    main { width: 1400px; margin: 0 auto; padding: 12px 14px 14px; box-sizing: border-box; }
    h1 { font-size: 20px; margin: 0 0 3px; }
    .lead { margin: 0 0 8px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
    .card { display: grid; grid-template-columns: 64px 1fr; gap: 8px; background: #fff; border: 1px solid #e2d8c8; padding: 6px; }
    img { width: 64px; height: 64px; object-fit: cover; background: #efe7da; }
    .chipwrap { width: 64px; }
    .approx { display: block; margin-top: 2px; font: 8px/1.1 sans-serif; color: #6a5c4c; text-align: center; }
    h2 { margin: 0 0 2px; font-size: 13px; }
    h2 span, h2 em { font-weight: normal; color: #6a5c4c; font-style: normal; }
    p { margin: 0 0 2px; }
    .species span { display: inline; }
    .species span + span::before { content: " "; }
    .src { font-size: 9px; color: #5a4e42; }
  </style>
</head>
<body>
  <main>
    <h1>Stain reference</h1>
    <p class="lead">Owner sheet for See It in My Space. Notes come from official OCS chips, retailer chips labeled FC-42000 and FC-42633, and builder sheets. Antique Mahogany and Weatherwood are approximate builder poly samples. Full notes and every source URL are in docs/stain-reference.md.</p>
    <div class="grid">
    ${cards}
    </div>
  </main>
</body>
</html>
`;
}

writeFileSync(join(root, 'docs/stain-reference.html'), htmlPage('../public/'));
writeFileSync(join(root, 'public/stain-reference.html'), htmlPage('/'));

const tile = 160;
const labelH = 52;
const cols = 5;
const rowsN = 2;
const sheetW = cols * tile;
const sheetH = rowsN * (tile + labelH) + 48;
const composites = [];
for (let i = 0; i < rows.length; i += 1) {
  const stain = rows[i];
  const col = i % cols;
  const row = Math.floor(i / cols);
  const left = col * tile;
  const top = 40 + row * (tile + labelH);
  if (stain.chip && existsSync(join(root, 'public', stain.chip))) {
    const buf = await sharp(join(root, 'public', stain.chip)).resize(tile, tile).png().toBuffer();
    composites.push({ input: buf, left, top });
  } else {
    const blank = await sharp({
      create: { width: tile, height: tile, channels: 3, background: '#efe7da' },
    }).png().toBuffer();
    composites.push({ input: blank, left, top });
  }
  const line1 = stain.label.replaceAll('&', '&amp;');
  const line2 = `${stain.code || ''}${stain.approximate ? 'Approximate' : ''}`.trim().replaceAll('&', '&amp;');
  const svg = Buffer.from(`<svg width="${tile}" height="${labelH}" xmlns="http://www.w3.org/2000/svg"><text x="${tile / 2}" y="18" text-anchor="middle" font-family="Georgia, serif" font-size="12" fill="#2b241c">${line1}</text><text x="${tile / 2}" y="36" text-anchor="middle" font-family="Georgia, serif" font-size="11" fill="#6a5c4c">${line2}</text></svg>`);
  composites.push({ input: svg, left, top: top + tile });
}
const title = Buffer.from(`<svg width="${sheetW}" height="40" xmlns="http://www.w3.org/2000/svg"><text x="16" y="26" font-family="Georgia, serif" font-size="20" fill="#2b241c">Stain reference chips</text></svg>`);
composites.unshift({ input: title, left: 0, top: 0 });
const png = await sharp({
  create: { width: sheetW, height: sheetH, channels: 3, background: '#f6f1e8' },
}).composite(composites).png().toBuffer();
writeFileSync(join(root, 'docs/stain-reference-chips.png'), png);
writeFileSync(join(root, 'public/stain-reference-chips.png'), png);

async function renderOwnerPage() {
  const htmlPath = join(root, 'docs/stain-reference.html');
  const outDocs = join(root, 'docs/stain-reference.png');
  const outPublic = join(root, 'public/stain-reference.png');
  const chrome = ['/usr/bin/google-chrome', '/usr/local/bin/google-chrome', '/usr/bin/chromium'].find((bin) => existsSync(bin));
  if (!chrome) {
    writeFileSync(outDocs, png);
    writeFileSync(outPublic, png);
    console.log('wrote chip sheet only', png.length);
    return;
  }
  const { spawnSync } = await import('node:child_process');
  const raw = join(root, 'docs/stain-reference-raw.png');
  const shot = spawnSync(chrome, [
    '--headless',
    '--disable-gpu',
    '--no-sandbox',
    '--hide-scrollbars',
    '--window-size=1420,1600',
    `--screenshot=${raw}`,
    `file://${htmlPath}`,
  ], { encoding: 'utf8', timeout: 20000 });
  if (!existsSync(raw)) {
    writeFileSync(outDocs, png);
    writeFileSync(outPublic, png);
    console.log('chrome screenshot failed, wrote chip sheet', shot.stderr || shot.status);
    return;
  }
  const page = sharp(raw);
  const meta = await page.metadata();
  const { data, info } = await page.raw().toBuffer({ resolveWithObject: true });
  let last = 0;
  for (let y = info.height - 1; y >= 0; y -= 1) {
    let content = false;
    for (let x = 0; x < info.width; x += 8) {
      const i = (y * info.width + x) * info.channels;
      if (!(data[i] > 230 && data[i + 1] > 220 && data[i + 2] > 200)) {
        content = true;
        break;
      }
    }
    if (content) {
      last = y;
      break;
    }
  }
  const cropped = await sharp(raw).extract({ left: 0, top: 0, width: meta.width, height: Math.min(meta.height, last + 40) }).png().toBuffer();
  writeFileSync(outDocs, cropped);
  writeFileSync(outPublic, cropped);
  console.log('wrote stain reference page', cropped.length);
}

await renderOwnerPage();
