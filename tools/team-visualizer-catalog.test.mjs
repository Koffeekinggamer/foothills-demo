import assert from 'node:assert/strict';
import test from 'node:test';
import {
  TEAM_PAGE_SIZE,
  filterTeamCatalog,
  paginateCatalog,
  parseSearchTokens,
} from '../src/data/team-visualizer-catalog.mjs';
import { formatTeamError } from '../src/data/team-visualizer-errors.mjs';
import { formatRenderFilename, saveTeamRender } from '../src/data/team-visualizer-download.mjs';

const SAMPLE = [
  { handle: 'arts-crafts-pub-table', title: 'Arts and Crafts Pub Table', shape: 'round', base: 'pedestal', styles: ['mission'] },
  { handle: 'almanzo-reclaimed', title: 'Almanzo Reclaimed Dining Table', shape: 'rectangular', base: 'trestle', styles: ['rustic'] },
  { handle: 'shaker-round-leg', title: 'Shaker Round Leg Table', shape: 'round', base: 'leg', styles: ['shaker'] },
];

test('parseSearchTokens splits multi-token AND queries and -exclude terms', () => {
  assert.deepEqual(parseSearchTokens('round pedestal -shaker'), {
    include: ['round', 'pedestal'],
    exclude: ['shaker'],
  });
});

test('filterTeamCatalog matches multi-token AND, exclusions, and facet filters', () => {
  assert.deepEqual(
    filterTeamCatalog(SAMPLE, { query: 'round -shaker' }).map((r) => r.handle),
    ['arts-crafts-pub-table'],
  );
  assert.deepEqual(
    filterTeamCatalog(SAMPLE, { facet: 'trestle' }).map((r) => r.handle),
    ['almanzo-reclaimed'],
  );
  assert.deepEqual(
    filterTeamCatalog(SAMPLE, { query: 'table', facet: 'round' }).map((r) => r.handle),
    ['arts-crafts-pub-table', 'shaker-round-leg'],
  );
});

test('filterTeamCatalog and paginateCatalog handle 2,000 products quickly', () => {
  const big = Array.from({ length: 2000 }, (_, i) => ({
    handle: `table-${i}`,
    title: `Amish Dining Table ${i}`,
    shape: i % 2 === 0 ? 'rectangular' : 'round',
    base: i % 3 === 0 ? 'trestle' : 'leg',
    styles: ['mission'],
  }));
  const start = performance.now();
  const matched = filterTeamCatalog(big, { query: 'amish 199', facet: 'round' });
  const elapsed = performance.now() - start;
  assert.ok(elapsed < 100, `expected fast filter, took ${elapsed}ms`);
  assert.ok(matched.length > 0);

  const page = paginateCatalog(big, TEAM_PAGE_SIZE);
  assert.equal(page.visible.length, TEAM_PAGE_SIZE);
  assert.equal(page.total, 2000);
  assert.equal(page.remaining, 2000 - TEAM_PAGE_SIZE);
  assert.equal(page.hasMore, true);
});

test('formatTeamError maps auth expiry, budget pause, limits, size, and timeout to plain language', () => {
  const expired = formatTeamError({ opaqueRedirect: true });
  assert.equal(expired.reload, true);
  assert.match(expired.message, /sign-in expired/i);

  const auth401 = formatTeamError({ status: 401 });
  assert.equal(auth401.reload, true);

  assert.match(formatTeamError({ code: 'budget' }).message, /temporarily paused/i);
  assert.equal(formatTeamError({ code: 'budget' }).message.includes('$500'), false);
  assert.match(formatTeamError({ code: 'quota_paused' }).message, /temporarily paused/i);
  assert.match(formatTeamError({ code: 'daily_limit' }).message, /today's render limit/i);
  assert.match(formatTeamError({ code: 'concurrent_cap' }).message, /wait a few seconds/i);
  assert.match(formatTeamError({ status: 413 }).message, /4 MB/i);
  assert.match(formatTeamError({ status: 504 }).message, /timed out/i);
});

test('formatRenderFilename builds foothills-<slug>-<yyyymmdd>.jpg safely', () => {
  const fixedDate = new Date(2027, 0, 1);
  assert.equal(
    formatRenderFilename('Almanzo Reclaimed_Table!', fixedDate),
    'foothills-almanzo-reclaimed-table-20270101.jpg',
  );
  assert.equal(
    formatRenderFilename('', fixedDate),
    'foothills-room-preview-20270101.jpg',
  );
});

test('saveTeamRender uses Web Share API with file on iOS Safari and anchor download on desktop', async () => {
  const sampleDataUrl = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/';
  const fixedDate = new Date(2027, 0, 1);

  // iOS Safari Web Share path
  let shared = null;
  const iosRes = await saveTeamRender(sampleDataUrl, {
    handle: 'arts-crafts-pub-table',
    date: fixedDate,
    nav: {
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15',
      canShare: (data) => Array.isArray(data?.files) && data.files.length === 1,
      share: async (data) => { shared = data; },
    },
  });
  assert.equal(iosRes.ok, true);
  assert.equal(iosRes.method, 'share');
  assert.equal(iosRes.filename, 'foothills-arts-crafts-pub-table-20270101.jpg');
  assert.equal(shared.files[0].name, 'foothills-arts-crafts-pub-table-20270101.jpg');

  // Desktop anchor download path
  let clicked = false;
  let downloadAttr = '';
  const fakeAnchor = {
    download: '',
    href: '',
    click() { clicked = true; downloadAttr = this.download; },
    remove() {},
  };
  const deskRes = await saveTeamRender(sampleDataUrl, {
    handle: 'arts-crafts-pub-table',
    date: fixedDate,
    nav: { userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) Chrome/130.0' },
    doc: {
      createElement: () => fakeAnchor,
      body: { appendChild() {} },
    },
    urlApi: {
      createObjectURL: () => 'blob:local-test',
      revokeObjectURL: () => {},
    },
  });
  assert.equal(deskRes.ok, true);
  assert.equal(deskRes.method, 'anchor');
  assert.equal(clicked, true);
  assert.equal(downloadAttr, 'foothills-arts-crafts-pub-table-20270101.jpg');

  // Fallback to window.open when iOS Safari lacks file Web Share
  let openedUrl = '';
  const fallbackRes = await saveTeamRender(sampleDataUrl, {
    handle: 'arts-crafts-pub-table',
    date: fixedDate,
    nav: { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X)' },
    doc: { createElement: () => ({}) },
    win: { open: (u) => { openedUrl = u; } },
    urlApi: { createObjectURL: () => 'blob:ios-fallback', revokeObjectURL: () => {} },
  });
  assert.equal(fallbackRes.ok, true);
  assert.equal(fallbackRes.method, 'open');
  assert.equal(openedUrl, 'blob:ios-fallback');
});
