import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const styles = ['tokens.css', 'components.css', 'demo.css', 'responsive.css'].map((name) =>
  join(root, 'src/styles', name),
);
const font = join(root, 'public/fonts/inter-var-latin.woff2');
const widths = [320, 390, 768, 1023, 1024, 1280, 1440, 1920];
const bodies = ['page-town', 'page-areas', 'page-home'];

function chromeBin() {
  const candidates = [
    process.env.CHROME_PATH,
    '/usr/bin/google-chrome-stable',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);
  return candidates.find((bin) => existsSync(bin));
}

function fixture() {
  const dir = mkdtempSync(join(tmpdir(), 'footer-headings-'));
  const links = styles.map((href) => `<link rel="stylesheet" href="${href}">`).join('');
  writeFileSync(join(dir, 'inner.html'), `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
${links}
<style>
@font-face{font-family:"Inter";src:url("${font}") format("woff2");font-weight:400 600;font-style:normal;font-display:block}
</style>
</head>
<body>
<main>
  <h2>Plan your visit</h2>
  <div class="prose"><h2>A short drive</h2></div>
  <div class="town-links"><div><h2>Rooms to look through</h2></div></div>
</main>
<footer class="footer">
  <div class="wrap">
    <div class="footer__top">
      <div class="footer__brand"><p>Family-owned in Landrum, South Carolina.</p></div>
      <div><h2>Visit</h2><p>106 E. Rutherford St</p></div>
      <div><h2>Hours</h2><p>Monday through Saturday</p></div>
      <div class="footer__signup"><form class="signup"><h2>Sales &amp; new arrivals</h2><p class="muted">A few emails a year.</p></form></div>
    </div>
    <nav class="footer__links">
      <div><h2>Shop</h2><ul><li>Dining</li></ul></div>
      <div><h2>Customize</h2><ul><li>Wood species</li></ul></div>
      <div><h2>About</h2><ul><li>Our story</li></ul></div>
      <div><h2>Help</h2><ul><li>FAQ</li></ul></div>
      <div><h2>Nearby</h2><ul><li>Greenville, SC</li></ul></div>
    </nav>
  </div>
</footer>
</body>
</html>`);
  const frames = bodies.flatMap((body) => widths.map((width) => ({ body, width })));
  writeFileSync(join(dir, 'probe.html'), `<!doctype html>
<meta charset="utf-8">
<pre id="result">pending</pre>
<script>
const jobs = ${JSON.stringify(frames)};
const pending = jobs.map((job) => new Promise((resolve) => {
  const frame = document.createElement('iframe');
  frame.style.cssText = 'width:' + job.width + 'px;height:900px;border:0;position:absolute;left:0;top:0';
  frame.src = 'inner.html';
  frame.addEventListener('load', async () => {
    const doc = frame.contentDocument;
    doc.body.className = job.body;
    await doc.fonts.ready;
    const headings = [...doc.querySelectorAll('footer h2')].map((h) => {
      const box = h.getBoundingClientRect();
      const column = h.parentElement.getBoundingClientRect();
      const range = doc.createRange();
      range.selectNodeContents(h);
      const text = range.getBoundingClientRect();
      const lineHeight = parseFloat(getComputedStyle(h).lineHeight);
      return {
        text: h.textContent.trim(),
        fontSize: getComputedStyle(h).fontSize,
        letterSpacing: getComputedStyle(h).letterSpacing,
        fontFamily: getComputedStyle(h).fontFamily,
        lines: lineHeight ? Math.round(box.height / lineHeight) : null,
        overflow: text.right - column.right,
        top: box.top,
        left: text.left,
        right: text.right,
      };
    });
    const overlaps = [];
    for (let i = 0; i < headings.length; i++) {
      for (let j = i + 1; j < headings.length; j++) {
        const a = headings[i];
        const b = headings[j];
        if (Math.abs(a.top - b.top) > 8) continue;
        const overlap = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        if (overlap > 0.5) overlaps.push([a.text, b.text, overlap]);
      }
    }
    const sample = headings[0];
    const newsletter = headings.find((h) => h.text === 'Sales & new arrivals');
    const mainSize = getComputedStyle(doc.querySelector('main > h2')).fontSize;
    const proseSize = getComputedStyle(doc.querySelector('main .prose > h2')).fontSize;
    const townLinksSize = getComputedStyle(doc.querySelector('.town-links h2')).fontSize;
    resolve({
      body: job.body,
      width: job.width,
      inner: frame.contentWindow.innerWidth,
      fontSize: sample.fontSize,
      letterSpacing: sample.letterSpacing,
      fontFamily: sample.fontFamily,
      fonts: [...doc.fonts].map((face) => face.family + ':' + face.status),
      mainSize,
      proseSize,
      townLinksSize,
      newsletterLines: newsletter.lines,
      overflows: headings.filter((h) => h.overflow > 1).map((h) => [h.text, h.overflow]),
      overlaps,
    });
  });
  document.body.appendChild(frame);
}));
Promise.all(pending).then((rows) => {
  document.getElementById('result').textContent = JSON.stringify(rows);
});
</script>`);
  return dir;
}

function measure() {
  const bin = chromeBin();
  assert.ok(bin, 'Chrome is required to measure footer headings');
  const dir = fixture();
  const run = spawnSync(bin, [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--disable-dev-shm-usage',
    '--allow-file-access-from-files',
    '--virtual-time-budget=20000',
    '--window-size=1440,900',
    '--dump-dom',
    `file://${join(dir, 'probe.html')}`,
  ], { encoding: 'utf8', timeout: 40000 });
  assert.equal(run.error, undefined, run.error && run.error.message);
  const html = run.stdout || '';
  const match = html.match(/<pre id="result">([\s\S]*?)<\/pre>/);
  assert.ok(match, `footer measurement did not finish\n${html.slice(0, 500)}`);
  assert.notEqual(match[1], 'pending', 'footer measurement timed out before fonts loaded');
  return JSON.parse(match[1].replaceAll('&quot;', '"').replaceAll('&amp;', '&'));
}

test('footer headings stay a modest label and inside their column from 320 to 1920', { timeout: 40000 }, () => {
  const rows = measure();
  assert.equal(rows.length, widths.length * bodies.length);
  for (const row of rows) {
    const where = `${row.body} at ${row.width}px`;
    assert.equal(row.inner, row.width, where);
    assert.ok(row.fonts.includes('Inter:loaded'), where);
    assert.equal(row.fontFamily, 'Inter, sans-serif', where);
    assert.equal(row.fontSize, '12px', where);
    assert.ok(Math.abs(parseFloat(row.letterSpacing) - 1.68) < 0.25, `${where} letter-spacing ${row.letterSpacing}`);
    const h2 = Math.min(44, Math.max(30, 24.8 + 1.333 * row.width / 100));
    const h3 = Math.min(28, Math.max(22, 19.776 + 0.571 * row.width / 100));
    assert.ok(Math.abs(parseFloat(row.mainSize) - h2) < 0.6, `${where} page heading ${row.mainSize}`);
    if (row.body === 'page-town' || row.body === 'page-areas') {
      assert.ok(Math.abs(parseFloat(row.proseSize) - h2) < 0.6, `${where} prose heading ${row.proseSize}`);
    }
    if (row.body === 'page-town') {
      assert.ok(Math.abs(parseFloat(row.townLinksSize) - h3) < 0.6, `${where} town links heading ${row.townLinksSize}`);
    }
    assert.ok(row.newsletterLines <= 2, `${where} newsletter lines ${row.newsletterLines}`);
    assert.deepEqual(row.overflows, [], where);
    assert.deepEqual(row.overlaps, [], where);
  }
});
