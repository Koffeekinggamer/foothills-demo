import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MAX_LONG_EDGE,
  TARGET_BYTES,
  fitLongEdge,
  isAllowedPhotoType,
  nextCompressPass,
  orientedSize,
  photoErrorMessage,
  readJpegOrientation,
  readJpegSize,
  shouldApplyExif,
} from '../src/data/visualizer-photo.mjs';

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

test('resize keeps the long edge at 1600 and never upscales', () => {
  assert.equal(MAX_LONG_EDGE, 1600);
  assert.deepEqual(fitLongEdge(4000, 3000), { width: 1600, height: 1200 });
  assert.deepEqual(fitLongEdge(3000, 4000), { width: 1200, height: 1600 });
  assert.deepEqual(fitLongEdge(1600, 900), { width: 1600, height: 900 });
  assert.deepEqual(fitLongEdge(800, 600), { width: 800, height: 600 });
});

test('compression aims for about 1 MB and drops quality before shrinking again', () => {
  assert.equal(TARGET_BYTES, 1024 * 1024);
  const first = nextCompressPass({ quality: 0.82, bytes: 1_800_000, width: 1600, height: 1200 });
  assert.equal(first.done, false);
  assert.ok(first.quality < 0.82);
  assert.equal(first.width, 1600);
  const small = nextCompressPass({ quality: 0.7, bytes: 900_000, width: 1600, height: 1200 });
  assert.equal(small.done, true);
  const floor = nextCompressPass({ quality: 0.52, bytes: 1_400_000, width: 1600, height: 1200 });
  assert.equal(floor.done, false);
  assert.ok(floor.width < 1600);
  const last = nextCompressPass({ quality: 0.45, bytes: 1_200_000, width: 640, height: 480 });
  assert.equal(last.done, false);
  assert.ok(last.width < 640);
  const done = nextCompressPass({ quality: 0.45, bytes: 1_200_000, width: 320, height: 240 });
  assert.equal(done.done, true);
});

test('only JPEG, PNG, and WebP photos are accepted', () => {
  assert.equal(isAllowedPhotoType('image/jpeg', 'room.jpg'), true);
  assert.equal(isAllowedPhotoType('image/png', 'room.png'), true);
  assert.equal(isAllowedPhotoType('image/webp', 'room.webp'), true);
  assert.equal(isAllowedPhotoType('', 'room.JPG'), true);
  assert.equal(isAllowedPhotoType('image/heic', 'room.heic'), false);
  assert.equal(isAllowedPhotoType('application/pdf', 'notes.pdf'), false);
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
  assert.match(photoErrorMessage('type'), /JPEG, PNG, or WebP/);
  assert.match(photoErrorMessage('size'), /too large|smaller/i);
  assert.equal(/[\u2013\u2014]/.test(photoErrorMessage('type') + photoErrorMessage('size') + photoErrorMessage('read')), false);
});
