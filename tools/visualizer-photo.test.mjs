import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import {
  FALLBACK_LONG_EDGE,
  MAX_LONG_EDGE,
  MAX_UPLOAD_BYTES,
  fitLongEdge,
  isAllowedPhotoType,
  isHeicPhoto,
  nextFitPass,
  orientedSize,
  photoErrorMessage,
  readJpegOrientation,
  readJpegSize,
  shouldApplyExif,
  shouldLoadHeicConverter,
} from '../src/data/visualizer-photo.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));

function distFile(rel) {
  const direct = join(root, 'dist', rel);
  if (existsSync(direct)) return direct;
  const nested = join(root, 'dist/foothills-demo', rel);
  return existsSync(nested) ? nested : '';
}

/** Minimal JPEG with an EXIF Orientation tag. 1 is upright, 6 is 90 degrees clockwise. */
function jpegWithOrientation(orientation) {
  const bytes = new Uint8Array([
    0xff, 0xd8,
    0xff, 0xe1, 0x00, 0x22,
    0x45, 0x78, 0x69, 0x66, 0x00, 0x00,
    0x49, 0x49, 0x2a, 0x00,
    0x08, 0x00, 0x00, 0x00,
    0x01, 0x00,
    0x12, 0x01,
    0x03, 0x00,
    0x01, 0x00, 0x00, 0x00,
    orientation, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00,
    0xff, 0xd9,
  ]);
  return bytes;
}

async function startStatic() {
  const { default: fs } = await import('node:fs');
  const { default: path } = await import('node:path');
  const dist = existsSync(join(root, 'dist/see-it-in-my-space.html')) ? join(root, 'dist') : join(root, 'dist/foothills-demo');
  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
  const server = createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.startsWith('/foothills-demo')) p = p.slice('/foothills-demo'.length) || '/';
    let f = path.join(dist, p);
    if (!f.startsWith(dist)) { res.writeHead(403); res.end(); return; }
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    else if (!fs.existsSync(f) && fs.existsSync(f + '.html')) f = f + '.html';
    if (!fs.existsSync(f)) { res.writeHead(404); res.end('missing'); return; }
    res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' });
    res.end(fs.readFileSync(f));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return {
    origin: `http://127.0.0.1:${port}`,
    close: () => server.close(),
  };
}

function decodePostedImage(body) {
  const payload = JSON.parse(body);
  const raw = String(payload.image || '');
  const match = raw.match(/^data:([^;,]+);base64,(.+)$/);
  assert.ok(match, 'posted photo is a data URL');
  return { type: match[1], bytes: Buffer.from(match[2], 'base64'), imageType: payload.imageType };
}

test('JPEG EXIF orientation 6 is read from the APP1 tag', () => {
  assert.equal(readJpegOrientation(jpegWithOrientation(6)), 6);
  assert.equal(readJpegOrientation(jpegWithOrientation(1)), 1);
  assert.equal(readJpegOrientation(jpegWithOrientation(8)), 8);
});

test('a JPEG with no EXIF, or a PNG, is treated as upright', () => {
  const plain = Uint8Array.from([0xff, 0xd8, 0xff, 0xd9]);
  const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  assert.equal(readJpegOrientation(plain), 1);
  assert.equal(readJpegOrientation(png), 1);
});

test('orientations 5 through 8 swap width and height', () => {
  assert.deepEqual(orientedSize(4000, 3000, 1), { width: 4000, height: 3000 });
  assert.deepEqual(orientedSize(4000, 3000, 6), { width: 3000, height: 4000 });
  assert.deepEqual(orientedSize(4000, 3000, 8), { width: 3000, height: 4000 });
  assert.deepEqual(orientedSize(1200, 800, 3), { width: 1200, height: 800 });
});

test('resize keeps the long edge at 2048 and never upscales', () => {
  assert.equal(MAX_LONG_EDGE, 2048);
  assert.equal(FALLBACK_LONG_EDGE, 1600);
  assert.deepEqual(fitLongEdge(6000, 4000), { width: 2048, height: 1365 });
  assert.deepEqual(fitLongEdge(4000, 6000), { width: 1365, height: 2048 });
  assert.deepEqual(fitLongEdge(2048, 900), { width: 2048, height: 900 });
  assert.deepEqual(fitLongEdge(800, 600), { width: 800, height: 600 });
});

test('a photo over 4 MB steps JPEG quality down, then the long side to 1600', () => {
  assert.equal(MAX_UPLOAD_BYTES, 4 * 1024 * 1024);
  const first = nextFitPass({ quality: 0.85, bytes: 5_000_000, width: 2048, height: 1365 });
  assert.equal(first.done, false);
  assert.equal(first.quality, 0.75);
  assert.equal(first.width, 2048);
  const second = nextFitPass({ quality: 0.75, bytes: 4_500_000, width: 2048, height: 1365 });
  assert.equal(second.done, false);
  assert.equal(second.quality, 0.65);
  assert.equal(second.width, 2048);
  const shrink = nextFitPass({ quality: 0.65, bytes: 4_200_000, width: 2048, height: 1365 });
  assert.equal(shrink.done, false);
  assert.equal(shrink.quality, 0.65);
  assert.equal(Math.max(shrink.width, shrink.height), 1600);
  const fits = nextFitPass({ quality: 0.85, bytes: 900_000, width: 2048, height: 1365 });
  assert.equal(fits.done, true);
  assert.equal(fits.failed, false);
  const stuck = nextFitPass({ quality: 0.65, bytes: 4_200_000, width: 1600, height: 1067 });
  assert.equal(stuck.done, true);
  assert.equal(stuck.failed, true);
});

test('JPEG, PNG, WebP, and HEIC photos are accepted', () => {
  assert.equal(isAllowedPhotoType('image/jpeg', 'room.jpg'), true);
  assert.equal(isAllowedPhotoType('image/png', 'room.png'), true);
  assert.equal(isAllowedPhotoType('image/webp', 'room.webp'), true);
  assert.equal(isAllowedPhotoType('image/heic', 'room.heic'), true);
  assert.equal(isAllowedPhotoType('image/heif', 'room.heif'), true);
  assert.equal(isAllowedPhotoType('', 'room.HEIC'), true);
  assert.equal(isAllowedPhotoType('', 'room.JPG'), true);
  assert.equal(isAllowedPhotoType('application/pdf', 'notes.pdf'), false);
  assert.equal(isHeicPhoto('image/heic', 'room.heic'), true);
  assert.equal(isHeicPhoto('image/jpeg', 'room.jpg'), false);
});

test('the HEIC converter is used only when native decode fails', () => {
  assert.equal(shouldLoadHeicConverter({ type: 'image/jpeg', name: 'room.jpg', nativeDecoded: false }), false);
  assert.equal(shouldLoadHeicConverter({ type: 'image/heic', name: 'room.heic', nativeDecoded: true }), false);
  assert.equal(shouldLoadHeicConverter({ type: 'image/heic', name: 'room.heic', nativeDecoded: false }), true);
  assert.equal(shouldLoadHeicConverter({ type: '', name: 'room.heif', nativeDecoded: false }), true);
});

test('JPEG size is read from the start of frame, and EXIF is applied only to raw pixels', () => {
  const jpeg = Uint8Array.from([
    0xff, 0xd8,
    0xff, 0xc0, 0x00, 0x0b, 0x08, 0x00, 0x10, 0x00, 0x20, 0x01, 0x01, 0x11, 0x00,
    0xff, 0xd9,
  ]);
  assert.deepEqual(readJpegSize(jpeg), { width: 32, height: 16 });
  assert.equal(shouldApplyExif({ orientation: 6, bitmapWidth: 32, bitmapHeight: 16, jpegWidth: 32, jpegHeight: 16 }), true);
  assert.equal(shouldApplyExif({ orientation: 6, bitmapWidth: 16, bitmapHeight: 32, jpegWidth: 32, jpegHeight: 16 }), false);
  assert.equal(shouldApplyExif({ orientation: 1, bitmapWidth: 32, bitmapHeight: 16, jpegWidth: 32, jpegHeight: 16 }), false);
  assert.equal(shouldApplyExif({ orientation: 3, bitmapWidth: 32, bitmapHeight: 16, jpegWidth: 32, jpegHeight: 16 }), true);
});

test('photo errors stay friendly and free of dashes', () => {
  assert.match(photoErrorMessage('type'), /JPEG, PNG, WebP, or HEIC/);
  assert.match(photoErrorMessage('size'), /too large|smaller/i);
  assert.equal(/[\u2013\u2014]/.test(photoErrorMessage('type') + photoErrorMessage('size') + photoErrorMessage('read')), false);
});

test('the visualizer client lazy loads the HEIC converter and does not bundle it up front', () => {
  const client = readFileSync(join(root, 'src/scripts/visualizer-client.js'), 'utf8');
  assert.match(client, /import\(['"]heic2any['"]\)/);
  assert.equal(/from ['"]heic2any['"]/.test(client), false);
  assert.match(client, /imageOrientation:\s*['"]from-image['"]/);
  assert.match(client, /shouldLoadHeicConverter/);
});

test('a large photo is resized under 4 MB before the room check, and EXIF orientation is kept', {
  skip: !distFile('see-it-in-my-space.html') && 'run npm run build first',
}, async () => {
  const { chromium } = await import('playwright-core');
  const noise = Buffer.alloc(6000 * 4000 * 3);
  for (let i = 0; i < noise.length; i++) noise[i] = (i * 37 + (i >> 8) * 13) & 255;
  const large = await sharp(noise, { raw: { width: 6000, height: 4000, channels: 3 } }).jpeg({ quality: 95 }).toBuffer();
  assert.ok(large.length > 8 * 1024 * 1024, `large sample is ${large.length} bytes`);

  const oriented = await sharp({
    create: { width: 120, height: 60, channels: 3, background: { r: 220, g: 30, b: 30 } },
  }).composite([{
    input: await sharp({ create: { width: 60, height: 60, channels: 3, background: { r: 30, g: 40, b: 210 } } }).png().toBuffer(),
    left: 60,
    top: 0,
  }]).jpeg({ quality: 90 }).withMetadata({ orientation: 6 }).toBuffer();
  assert.equal(readJpegOrientation(oriented), 6);

  const server = await startStatic();
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const posted = [];
    await page.route('**/api/visualize-photo', async (route) => {
      posted.push(route.request().postData() || '');
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, token: 'test-token', hash: 'abc' }) });
    });
    await page.goto(`${server.origin}/see-it-in-my-space`, { waitUntil: 'load' });
    await page.setInputFiles('#viz-photo', { name: 'room-large.jpg', mimeType: 'image/jpeg', buffer: large });
    await page.locator('[data-viz-thumb]').waitFor({ state: 'visible', timeout: 20000 });
    await page.waitForFunction(() => true);
    const started = Date.now();
    while (!posted.length && Date.now() - started < 15000) await page.waitForTimeout(100);
    assert.equal(posted.length, 1, 'room check received the resized photo');
    const largePosted = decodePostedImage(posted[0]);
    assert.equal(largePosted.type, 'image/jpeg');
    assert.ok(largePosted.bytes.length < 4 * 1024 * 1024, `resized photo is ${largePosted.bytes.length} bytes`);
    const largeMeta = await sharp(largePosted.bytes).metadata();
    assert.ok(Math.max(largeMeta.width, largeMeta.height) <= 2048, `long side ${Math.max(largeMeta.width, largeMeta.height)}`);
    assert.ok(largeMeta.width > largeMeta.height, 'landscape sample stays landscape');

    posted.length = 0;
    await page.locator('[data-viz-change]').click();
    await page.setInputFiles('#viz-photo', { name: 'room-turned.jpg', mimeType: 'image/jpeg', buffer: oriented });
    await page.locator('[data-viz-thumb]').waitFor({ state: 'visible', timeout: 10000 });
    const turnedStart = Date.now();
    while (!posted.length && Date.now() - turnedStart < 10000) await page.waitForTimeout(100);
    assert.equal(posted.length, 1, 'room check received the oriented photo');
    const turned = decodePostedImage(posted[0]);
    const turnedMeta = await sharp(turned.bytes).metadata();
    assert.ok(turnedMeta.height > turnedMeta.width, `oriented photo is portrait, got ${turnedMeta.width}x${turnedMeta.height}`);
    const { data, info } = await sharp(turned.bytes).raw().toBuffer({ resolveWithObject: true });
    const top = data.subarray(0, 3);
    const bottomIndex = ((info.height - 1) * info.width) * info.channels;
    const bottom = data.subarray(bottomIndex, bottomIndex + 3);
    assert.ok(top[0] > top[2], `top of the oriented photo stays the original left red half, rgb=${[...top]}`);
    assert.ok(bottom[2] > bottom[0], `bottom of the oriented photo stays the original right blue half, rgb=${[...bottom]}`);
  } finally {
    await browser.close();
    server.close();
  }
});

test('HEIC uses the converter only when the browser cannot decode the file', {
  skip: !distFile('see-it-in-my-space.html') && 'run npm run build first',
}, async () => {
  const { chromium } = await import('playwright-core');
  const jpeg = await sharp({ create: { width: 64, height: 48, channels: 3, background: { r: 180, g: 140, b: 90 } } }).jpeg().toBuffer();
  const server = await startStatic();
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const converterHits = [];
    page.on('request', (req) => {
      if (/heic2any/i.test(req.url())) converterHits.push(req.url());
    });
    await page.route('**/api/visualize-photo', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, token: 'test-token', hash: 'abc' }) });
    });
    await page.goto(`${server.origin}/see-it-in-my-space`, { waitUntil: 'load' });
    await page.setInputFiles('#viz-photo', { name: 'room.jpg', mimeType: 'image/jpeg', buffer: jpeg });
    await page.locator('[data-viz-thumb]').waitFor({ state: 'visible', timeout: 10000 });
    await page.waitForTimeout(400);
    assert.equal(converterHits.length, 0, 'JPEG upload does not load the HEIC converter');

    await page.addInitScript(() => {
      const original = window.createImageBitmap.bind(window);
      window.createImageBitmap = async (source, options) => {
        if (source && source.type === 'image/heic') {
          const canvas = document.createElement('canvas');
          canvas.width = 32;
          canvas.height = 24;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#8a5a2b';
          ctx.fillRect(0, 0, 32, 24);
          return original(canvas, options);
        }
        return original(source, options);
      };
    });
    await page.reload({ waitUntil: 'load' });
    converterHits.length = 0;
    await page.setInputFiles('#viz-photo', { name: 'room.heic', mimeType: 'image/heic', buffer: Buffer.from('not-a-real-heic') });
    await page.locator('[data-viz-thumb]').waitFor({ state: 'visible', timeout: 10000 });
    await page.waitForTimeout(400);
    assert.equal(converterHits.length, 0, 'native HEIC decode does not load the converter');

    const fallback = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const fallbackHits = [];
    fallback.on('request', (req) => {
      if (/heic2any/i.test(req.url())) fallbackHits.push(req.url());
    });
    await fallback.route('**/api/visualize-photo', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, token: 'test-token', hash: 'abc' }) });
    });
    await fallback.goto(`${server.origin}/see-it-in-my-space`, { waitUntil: 'load' });
    await fallback.setInputFiles('#viz-photo', { name: 'room.heic', mimeType: 'image/heic', buffer: Buffer.from('not-a-real-heic') });
    const hitStart = Date.now();
    while (!fallbackHits.length && Date.now() - hitStart < 8000) await fallback.waitForTimeout(100);
    assert.ok(fallbackHits.length > 0, 'HEIC that the browser cannot decode loads the converter');
    await fallback.close();
  } finally {
    await browser.close();
    server.close();
  }
});

async function photoJpeg(width, height) {
  return sharp({
    create: { width, height, channels: 3, background: { r: 92, g: 74, b: 52 } },
  }).jpeg({ quality: 82 }).toBuffer();
}

async function openPhotoStep(browser, server, viewport, buffer, name) {
  const page = await browser.newPage({ viewport });
  await page.route('**/api/visualize-photo', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, token: 'test-token', hash: 'abc' }) });
  });
  await page.goto(`${server.origin}/see-it-in-my-space`, { waitUntil: 'load' });
  await page.setInputFiles('#viz-photo', { name, mimeType: 'image/jpeg', buffer });
  await page.locator('[data-viz-thumb]').waitFor({ state: 'visible', timeout: 10000 });
  await page.waitForFunction(() => {
    const img = document.querySelector('[data-viz-thumb-img]');
    return img && img.naturalWidth > 0 && img.getBoundingClientRect().height > 0;
  });
  return page;
}

test('the photo frame hugs a wide panorama and the actions sit 24px below', {
  skip: !distFile('see-it-in-my-space.html') && 'run npm run build first',
}, async () => {
  const { chromium } = await import('playwright-core');
  const server = await startStatic();
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const pano = await photoJpeg(2400, 700);
  try {
    for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      const page = await openPhotoStep(browser, server, viewport, pano, 'pano.jpg');
      const layout = await page.evaluate(() => {
        const frame = document.querySelector('.viz-thumb__frame').getBoundingClientRect();
        const img = document.querySelector('[data-viz-thumb-img]');
        const image = img.getBoundingClientRect();
        const change = document.querySelector('[data-viz-change]').getBoundingClientRect();
        const next = document.querySelector('[data-step="photo"] [data-viz-next="table"]');
        const nextBox = next.getBoundingClientRect();
        const nextVisible = getComputedStyle(next).display !== 'none' && nextBox.height > 0;
        const firstActionTop = nextVisible ? Math.min(change.top, nextBox.top) : change.top;
        return {
          frameH: frame.height,
          imgH: image.height,
          gap: firstActionTop - frame.bottom,
          natural: img.naturalWidth / img.naturalHeight,
          rendered: image.width / image.height,
        };
      });
      assert.ok(Math.abs(layout.frameH - layout.imgH) <= 4, `${viewport.width} panorama frame hugs the image, frame ${layout.frameH} image ${layout.imgH}`);
      assert.ok(Math.abs(layout.rendered - layout.natural) < 0.05, `${viewport.width} panorama keeps its natural aspect ratio`);
      assert.ok(layout.gap >= 20 && layout.gap <= 28, `${viewport.width} actions sit 24px below the photo, gap ${layout.gap}`);
      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
});

test('a small photo hugs the frame and a large landscape keeps Continue on screen at 1920', {
  skip: !distFile('see-it-in-my-space.html') && 'run npm run build first',
}, async () => {
  const { chromium } = await import('playwright-core');
  const server = await startStatic();
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  try {
    const small = await openPhotoStep(browser, server, { width: 1440, height: 900 }, await photoJpeg(420, 280), 'small.jpg');
    const smallLayout = await small.evaluate(() => {
      const frame = document.querySelector('.viz-thumb__frame').getBoundingClientRect();
      const image = document.querySelector('[data-viz-thumb-img]').getBoundingClientRect();
      const panel = document.querySelector('.viz-photo-panel').getBoundingClientRect();
      return { frameW: frame.width, imgW: image.width, panelW: panel.width };
    });
    assert.ok(Math.abs(smallLayout.frameW - smallLayout.imgW) <= 4, `small photo frame hugs the image, frame ${smallLayout.frameW} image ${smallLayout.imgW}`);
    assert.ok(smallLayout.frameW < smallLayout.panelW - 40, `small photo frame is narrower than the column, frame ${smallLayout.frameW} panel ${smallLayout.panelW}`);
    await small.close();

    const wide = await openPhotoStep(browser, server, { width: 1920, height: 1072 }, await photoJpeg(2400, 1400), 'wide.jpg');
    await wide.evaluate(() => window.scrollTo(0, 0));
    const next = await wide.locator('[data-step="photo"] [data-viz-next="table"]').boundingBox();
    assert.ok(next && next.y + next.height <= 1073, `1920x1072 Continue stays in view, bottom ${next && next.y + next.height}`);
    await wide.close();
  } finally {
    await browser.close();
    server.close();
  }
});

test('a tall portrait keeps the photo actions on screen', {
  skip: !distFile('see-it-in-my-space.html') && 'run npm run build first',
}, async () => {
  const { chromium } = await import('playwright-core');
  const server = await startStatic();
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const portrait = await photoJpeg(900, 1600);
  try {
    for (const viewport of [{ width: 1440, height: 900 }, { width: 1280, height: 800 }]) {
      const page = await openPhotoStep(browser, server, viewport, portrait, 'portrait.jpg');
      await page.evaluate(() => window.scrollTo(0, 0));
      const change = await page.locator('[data-viz-change]').boundingBox();
      const next = await page.locator('[data-step="photo"] [data-viz-next="table"]').boundingBox();
      assert.ok(change && change.y + change.height <= viewport.height + 1, `${viewport.width}x${viewport.height} Change photo stays in view`);
      assert.ok(next && next.y + next.height <= viewport.height + 1, `${viewport.width}x${viewport.height} Continue stays in view`);
      await page.close();
    }

    const mobile = await openPhotoStep(browser, server, { width: 390, height: 844 }, portrait, 'portrait.jpg');
    const mobileLayout = await mobile.evaluate(() => {
      const img = document.querySelector('[data-viz-thumb-img]').getBoundingClientRect();
      const frame = document.querySelector('.viz-thumb__frame');
      const change = document.querySelector('[data-viz-change]');
      const inlineNext = document.querySelector('[data-step="photo"] [data-viz-next="table"]');
      const dock = document.querySelector('[data-viz-dock]');
      const dockBtn = document.querySelector('[data-viz-dock-primary]');
      return {
        imgH: img.height,
        imgW: img.width,
        frameW: frame.getBoundingClientRect().width,
        frameBottom: frame.getBoundingClientRect().bottom,
        dockTop: dock.getBoundingClientRect().top,
        changeBottom: change.getBoundingClientRect().bottom,
        objectFit: getComputedStyle(document.querySelector('[data-viz-thumb-img]')).objectFit,
        changeVisible: getComputedStyle(change).display !== 'none' && !change.hidden,
        inlineNextHidden: getComputedStyle(inlineNext).display === 'none',
        dockVisible: !dock.hidden && getComputedStyle(dock).display !== 'none',
        dockLabel: dockBtn.textContent,
      };
    });
    assert.ok(mobileLayout.imgH <= 844 * 0.55 + 2, `390 portrait height stays within 55dvh, got ${mobileLayout.imgH}`);
    assert.ok(mobileLayout.frameBottom <= mobileLayout.dockTop + 1, `390 portrait frame stays above the Continue bar, frame ${mobileLayout.frameBottom} dock ${mobileLayout.dockTop}`);
    assert.ok(mobileLayout.changeBottom <= mobileLayout.dockTop + 1, `390 Change photo stays above the Continue bar, change ${mobileLayout.changeBottom} dock ${mobileLayout.dockTop}`);
    assert.ok(Math.abs(mobileLayout.frameW - mobileLayout.imgW) <= 4, `390 portrait frame hugs the image width, frame ${mobileLayout.frameW} image ${mobileLayout.imgW}`);
    assert.equal(mobileLayout.objectFit, 'contain');
    assert.equal(mobileLayout.changeVisible, true);
    assert.equal(mobileLayout.inlineNextHidden, true);
    assert.equal(mobileLayout.dockVisible, true);
    assert.match(mobileLayout.dockLabel || '', /Continue to table/);
    await mobile.close();
  } finally {
    await browser.close();
    server.close();
  }
});
