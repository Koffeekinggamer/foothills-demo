import assert from 'node:assert/strict';
import test from 'node:test';
import {
  TEAM_JPEG_QUALITY,
  TEAM_MAX_BYTES,
  TEAM_MAX_LONG_EDGE,
  fitLongEdge,
  isAllowedTeamPhotoType,
  isHeicPhoto,
  nextTeamFitPass,
  shouldLoadHeicConverter,
} from '../src/data/team-visualizer-photo.mjs';

test('team photos accept JPEG, PNG, WebP, and HEIC', () => {
  assert.equal(isAllowedTeamPhotoType('image/jpeg'), true);
  assert.equal(isAllowedTeamPhotoType('image/png'), true);
  assert.equal(isAllowedTeamPhotoType('image/webp'), true);
  assert.equal(isAllowedTeamPhotoType('image/heic'), true);
  assert.equal(isAllowedTeamPhotoType('', 'room.HEIC'), true);
  assert.equal(isAllowedTeamPhotoType('application/pdf'), false);
  assert.equal(isHeicPhoto('image/heif', 'room.heif'), true);
});

test('team photo prep targets 2048px, JPEG 0.85, and 4 MB', () => {
  assert.equal(TEAM_MAX_LONG_EDGE, 2048);
  assert.equal(TEAM_JPEG_QUALITY, 0.85);
  assert.equal(TEAM_MAX_BYTES, 4 * 1024 * 1024);
  assert.deepEqual(fitLongEdge(4000, 3000, TEAM_MAX_LONG_EDGE), { width: 2048, height: 1536 });
});

test('HEIC conversion loads only when the browser cannot decode the file', () => {
  assert.equal(shouldLoadHeicConverter({ type: 'image/heic', name: 'room.heic', nativeDecoded: false }), true);
  assert.equal(shouldLoadHeicConverter({ type: 'image/heic', name: 'room.heic', nativeDecoded: true }), false);
  assert.equal(shouldLoadHeicConverter({ type: 'image/jpeg', name: 'room.jpg', nativeDecoded: false }), false);
});

test('an oversized team JPEG steps quality down, then shrinks the long edge', () => {
  const first = nextTeamFitPass({ quality: 0.85, bytes: TEAM_MAX_BYTES + 10, width: 2048, height: 1536 });
  assert.equal(first.done, false);
  assert.equal(first.quality, 0.77);
  const later = nextTeamFitPass({ quality: 0.7, bytes: TEAM_MAX_BYTES + 10, width: 2048, height: 1536 });
  assert.equal(later.done, false);
  assert.ok(Math.max(later.width, later.height) < 2048);
});
