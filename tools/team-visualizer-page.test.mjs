import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { TEAM_TABS } from '../src/data/team-visualizer-tabs.mjs';
import { stainsForSpecies } from '../src/data/table-stains.mjs';
import { visualizerTableHandles } from '../src/data/visualizer.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));

function read(rel) {
  return readFileSync(join(root, rel), 'utf8');
}

function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, out);
    else out.push(path);
  }
  return out;
}

test('the team visualizer page is staff-only, noindex, and lists Furniture plus a disabled kitchen tab', () => {
  const page = read('src/pages/team/visualizer.astro');
  const layout = read('src/layouts/Team.astro');
  assert.match(layout, /noindex,nofollow/);
  assert.match(page, /See It in Your Room - Team/);
  assert.match(page, /data-team-visualizer/);
  assert.match(page, /Take a photo/);
  assert.match(page, /Upload a photo/);
  assert.match(page, /capture="environment"/);
  assert.match(page, /image\/heic/);
  assert.match(page, /VisualizerCompareSlider/);
  assert.match(page, /Download photo/);
  assert.match(page, /data-team-history/);
  assert.match(page, /\/api\/team\/visualize/);
  assert.equal(TEAM_TABS[0].id, 'furniture');
  assert.equal(TEAM_TABS[0].enabled, true);
  assert.equal(TEAM_TABS[1].label, 'Kitchen Design (coming soon)');
  assert.equal(TEAM_TABS[1].enabled, false);
  assert.match(page, /TEAM_TABS/);
  assert.deepEqual(stainsForSpecies('natural-walnut'), ['natural']);
  assert.deepEqual(stainsForSpecies('rustic-walnut'), ['natural']);
  assert.match(page, /TABLE_STAINS/);
  assert.match(page, /stainsForSpecies/);
});

test('team client code never includes the tester secret', () => {
  const files = [
    'src/scripts/team-visualizer-client.js',
    'src/pages/team/visualizer.astro',
    'src/layouts/Team.astro',
  ];
  for (const rel of files) {
    const text = read(rel);
    assert.equal(text.includes('VISUALIZER_TESTER_SECRET'), false, rel);
    assert.equal(text.includes('X-Visualizer-Tester-Secret'), false, rel);
  }
});

test('the team visualizer stays out of the sitemap and off the public site', () => {
  const routes = read('src/data/routes.ts');
  assert.equal(routes.includes('/team/visualizer'), false);
  const publicFiles = [
    'src/layouts/Base.astro',
    'src/pages/index.astro',
    'src/pages/sitemap.astro',
    'src/pages/sitemap.xml.ts',
    'src/pages/see-it-in-my-space.astro',
    'src/pages/llms.txt.ts',
    'src/pages/llms-full.txt.ts',
    'src/data/routes.ts',
  ];
  for (const rel of publicFiles) {
    const text = read(rel);
    assert.equal(text.includes('/team/visualizer'), false, rel);
    assert.equal(text.includes('See It in Your Room - Team'), false, rel);
  }
  const srcPages = walk(join(root, 'src')).filter((path) => /\.(astro|ts|mjs|js)$/.test(path));
  for (const path of srcPages) {
    if (path.includes('/pages/team/') || path.includes('/layouts/Team.astro')) continue;
    const text = readFileSync(path, 'utf8');
    assert.equal(text.includes('/team/visualizer'), false, path);
  }
});

test('the team picker uses the same dining tables as the public visualizer', () => {
  const catalog = JSON.parse(read('src/data/catalog.json'));
  const handles = visualizerTableHandles(catalog.collections['dining-tables'].products);
  assert.equal(handles.length, 84);
  const page = read('src/pages/team/visualizer.astro');
  assert.match(page, /visualizerTableHandles/);
});

test('team pages and APIs are private, uncached, and noindex', () => {
  const headers = read('public/_headers');
  assert.match(headers, /\/team\/\*/);
  assert.match(headers, /Cache-Control: private, no-store/);
  assert.match(headers, /X-Robots-Tag: noindex, nofollow/);
  assert.match(headers, /\/api\/team\/\*/);
  assert.match(headers, /\/team\n(?:.*\n)*?  ! Cache-Control\n  Cache-Control: private, no-store/);
  assert.match(headers, /\/team\/\*\n(?:.*\n)*?  ! Cache-Control\n  Cache-Control: private, no-store/);
});

test('Pages Functions include the team APIs and the built team page stays noindex', { skip: !existsSync(join(root, 'dist/team/visualizer.html')) && 'run npm run build first' }, () => {
  const html = read('dist/team/visualizer.html');
  assert.match(html, /noindex,nofollow/);
  assert.match(html, /See It in Your Room - Team/);
  assert.match(html, /Kitchen Design \(coming soon\)/);
  const sitemap = existsSync(join(root, 'dist/sitemap.xml')) ? read('dist/sitemap.xml') : '';
  if (sitemap) assert.equal(sitemap.includes('/team/visualizer'), false);
  const routes = JSON.parse(read('public/_routes.json'));
  assert.equal(routes.include.includes('/api/*'), true);
});

test('team pages set a strict Content-Security-Policy and X-Frame-Options DENY, and team APIs vary by JWT and Origin', () => {
  const headers = read('public/_headers');
  assert.match(headers, /\/team\n(?:.*\n)*?  Content-Security-Policy: .*frame-ancestors 'none'/);
  assert.match(headers, /\/team\n(?:.*\n)*?  X-Frame-Options: DENY/);
  assert.match(headers, /\/team\/\*\n(?:.*\n)*?  Content-Security-Policy: .*frame-ancestors 'none'/);
  assert.match(headers, /\/team\/\*\n(?:.*\n)*?  X-Frame-Options: DENY/);
  assert.match(headers, /\/api\/team\/\*\n(?:.*\n)*?  Cache-Control: private, no-store/);
  assert.match(headers, /\/api\/team\/\*\n(?:.*\n)*?  Vary: Cf-Access-Jwt-Assertion, Origin/);
});

test('team client preserves filename for HEIC fallback, revokes camera object URLs, caps history, and handles expired Access sessions', () => {
  const client = read('src/scripts/team-visualizer-client.js');
  assert.match(client, /decodeFile\(sourceBlob,\s*\{/);
  assert.match(client, /revokeObjectURL/);
  assert.match(client, /MAX_HISTORY/);
  assert.match(client, /opaqueredirect/);
});

test('team visualizer UI exposes step flow, accessible tabs, loading overlay, scalable picker controls, and focus-visible styles', () => {
  const page = read('src/pages/team/visualizer.astro');
  const tabNav = read('src/components/team/TeamTabNav.astro');
  const css = read('src/styles/team-visualizer.css');
  assert.match(page, /data-team-steps/);
  assert.match(page, /data-team-loading/);
  assert.match(page, /data-team-reload/);
  assert.match(page, /data-team-clear-search/);
  assert.match(page, /data-team-count/);
  assert.match(page, /data-team-show-more/);
  assert.match(page, /data-team-no-results/);
  assert.match(page, /role="tabpanel"/);
  assert.match(tabNav, /role="tablist"/);
  assert.match(tabNav, /role="tab"/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /prefers-reduced-motion/);
});

test('staff UI hides spend completely and reuses the shared public compare slider component', () => {
  const page = read('src/pages/team/visualizer.astro');
  const header = read('src/components/team/TeamHeader.astro');
  const client = read('src/scripts/team-visualizer-client.js');
  const slider = read('src/components/VisualizerCompareSlider.astro');
  const pubPage = read('src/pages/see-it-in-my-space.astro');

  for (const text of [page, header, client]) {
    assert.equal(text.includes('data-team-spend'), false);
    assert.equal(text.includes('/api/team/spend'), false);
    assert.equal(text.includes('Month spend'), false);
  }
  assert.match(page, /VisualizerCompareSlider/);
  assert.match(pubPage, /VisualizerCompareSlider/);
  assert.match(slider, /Drag to compare/);
  assert.match(slider, /Show original only/);
});
