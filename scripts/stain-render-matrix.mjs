#!/usr/bin/env node
/** Render Natural, Michaels, Onyx, and Weatherwood on Brown Maple and Cherry,
 *  plus Natural on Hickory.
 *  Usage: OPENAI_API_KEY=... node scripts/stain-render-matrix.mjs path/to/room.jpg [out-dir]
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import sharp from 'sharp';
import { editRoomImage, toDataUrl } from '../functions/_lib/visualize-provider.js';
import { stainById, stainChipPath, stainPromptFor } from '../src/data/table-stains.mjs';
import { WOOD_FINISHES } from '../src/data/visualizer.mjs';

const STAINS = ['natural', 'michaels', 'onyx', 'weatherwood'];
const SPECIES = ['brown-maple', 'cherry'];
const LABELS = Object.fromEntries(WOOD_FINISHES.map((row) => [row.id, row.label]));

function usage() {
  console.error('Usage: OPENAI_API_KEY=... node scripts/stain-render-matrix.mjs path/to/room.jpg [out-dir]');
}

async function loadBytes(path) {
  return new Uint8Array(await readFile(path));
}

function mimeFor(path) {
  if (/\.png$/i.test(path)) return 'image/png';
  if (/\.webp$/i.test(path)) return 'image/webp';
  return 'image/jpeg';
}

async function labelTile(jpegBytes, text) {
  const image = sharp(jpegBytes);
  const meta = await image.metadata();
  const width = meta.width || 512;
  const height = meta.height || 512;
  const bar = 36;
  const svg = Buffer.from(
    `<svg width="${width}" height="${bar}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#1f1a16"/><text x="12" y="24" fill="#f6f1ea" font-size="16" font-family="sans-serif">${text}</text></svg>`,
  );
  return sharp({
    create: { width, height: height + bar, channels: 3, background: '#1f1a16' },
  })
    .composite([
      { input: svg, top: 0, left: 0 },
      { input: await image.jpeg().toBuffer(), top: bar, left: 0 },
    ])
    .jpeg({ quality: 82 })
    .toBuffer();
}

async function main() {
  const roomPath = process.argv[2];
  const outDir = process.argv[3] || 'stain-render-matrix';
  if (!roomPath) {
    usage();
    process.exit(1);
  }
  if (!String(process.env.OPENAI_API_KEY || '').trim()) {
    console.error('OPENAI_API_KEY is not set. The stain render matrix did not run.');
    process.exit(2);
  }

  await mkdir(outDir, { recursive: true });
  const roomDataUrl = toDataUrl(mimeFor(roomPath), await loadBytes(roomPath));
  const tablePath = 'public/catalog/arts-crafts-pub-table.webp';
  const tableDataUrl = toDataUrl('image/webp', await loadBytes(tablePath));
  const tiles = [];
  const jobs = [];
  for (const speciesId of SPECIES) {
    for (const stainId of STAINS) jobs.push({ speciesId, stainId });
  }
  jobs.push({ speciesId: 'hickory', stainId: 'natural' });

  for (const { speciesId, stainId } of jobs) {
    const stain = stainById(stainId);
    const stainChip = stainChipPath(speciesId, stainId);
    const chipPath = stainChip || `swatches/${speciesId}.webp`;
    const chipDataUrl = toDataUrl('image/webp', await loadBytes(join('public', chipPath)));
    const finishLabel = LABELS[speciesId];
    const result = await editRoomImage(process.env, {
      roomDataUrl,
      tableDataUrl,
      swatchDataUrl: chipDataUrl,
      finishLabel,
      stainLabel: stainId === 'natural' ? '' : `${finishLabel}, ${stain.label}${stain.code ? ` ${stain.code}` : ''}`,
      stainPrompt: stainId === 'natural' ? '' : stainPromptFor(speciesId, stainId),
      stainType: stain.type,
      stainHasChip: Boolean(stainChip),
      tableTitle: 'Arts and Crafts Pub Table',
      tableHandle: 'arts-crafts-pub-table',
    });
    if (!result.ok) {
      throw new Error(`${speciesId} ${stainId}: ${result.error || 'render failed'}`);
    }
    const jpeg = Buffer.from(result.b64, 'base64');
    const file = join(outDir, `${speciesId}-${stainId}.jpg`);
    await writeFile(file, jpeg);
    tiles.push(await labelTile(jpeg, `${finishLabel} / ${stain.label}`));
    console.log('wrote', file);
  }

  const tileMeta = await sharp(tiles[0]).metadata();
  const tileW = tileMeta.width;
  const tileH = tileMeta.height;
  const cols = STAINS.length;
  const rows = Math.ceil(tiles.length / cols);
  const sheet = sharp({
    create: {
      width: cols * tileW,
      height: rows * tileH,
      channels: 3,
      background: '#1f1a16',
    },
  }).composite(tiles.map((input, index) => ({
    input,
    left: (index % cols) * tileW,
    top: Math.floor(index / cols) * tileH,
  })));
  const sheetPath = join(outDir, 'contact-sheet.jpg');
  await writeFile(sheetPath, await sheet.jpeg({ quality: 82 }).toBuffer());
  console.log('wrote', sheetPath, 'from', basename(roomPath));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
