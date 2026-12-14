/** Precompute white-background flags, 320w card images, and the apple touch icon. */
import { existsSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { edgeIsWhite } from '../src/data/image-frame.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const catalog = JSON.parse(readFileSync(join(root, 'src/data/catalog.json'), 'utf8'));
const imgDir = join(root, 'public/catalog');

function samples(data, width, height) {
  const px = (x, y) => {
    const i = (y * width + x) * 3;
    return { r: data[i], g: data[i + 1], b: data[i + 2] };
  };
  const x2 = width - 3;
  const y2 = height - 3;
  const mx = Math.floor(width / 2);
  const my = Math.floor(height / 2);
  return [px(2, 2), px(x2, 2), px(2, y2), px(x2, y2), px(mx, 2), px(mx, y2), px(2, my), px(x2, my)];
}

async function classify(file) {
  const { data, info } = await sharp(file).resize(48, 48, { fit: 'fill' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return edgeIsWhite(samples(data, info.width, info.height));
}

async function pool(items, n, fn) {
  let cursor = 0;
  async function worker() {
    while (cursor < items.length) {
      const i = cursor;
      cursor += 1;
      await fn(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: n }, () => worker()));
}

const products = Object.values(catalog.products).filter((p) => p.image);
const flags = {};
let cards = 0;
let white = 0;
await pool(products, 8, async (product) => {
  const file = join(root, 'public', product.image);
  if (!existsSync(file)) {
    flags[product.handle] = { white: true, card: false, width: 0, height: 0 };
    return;
  }
  const meta = await sharp(file).metadata();
  const isWhite = await classify(file);
  if (isWhite) white += 1;
  const cardPath = file.replace(/\.webp$/i, '-320.webp');
  let card = existsSync(cardPath);
  const width = meta.width || product.image_w || 0;
  if (!card && width > 360) {
    await sharp(file).resize({ width: 320, withoutEnlargement: true }).webp({ quality: 62, effort: 4 }).toFile(cardPath);
    card = true;
    cards += 1;
  }
  flags[product.handle] = { white: isWhite, card, width, height: meta.height || product.image_h || 0 };
});

writeFileSync(join(root, 'src/data/image-flags.json'), JSON.stringify(flags));
console.log(`flags ${Object.keys(flags).length} white ${white} room ${Object.keys(flags).length - white} new320 ${cards}`);

const logo = join(root, 'src/assets/img/logo-ink.png');
const mark = await sharp(logo).resize({ width: 148, height: 72, fit: 'inside' }).toBuffer();
const icon = join(root, 'public/apple-touch-icon.png');
await sharp({ create: { width: 180, height: 180, channels: 3, background: '#FAF8F4' } })
  .composite([{ input: mark, gravity: 'centre' }])
  .png({ compressionLevel: 9, palette: true, colors: 24, effort: 10 })
  .toFile(icon);
console.log('apple-touch-icon', statSync(icon).size, 'bytes');
