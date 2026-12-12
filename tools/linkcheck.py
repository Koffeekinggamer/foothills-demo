#!/usr/bin/env python3
"""Check every internal href/src in dist/ resolves (base /foothills-demo). Also checks noindex and that no
third-party script tag is live. Usage: python3 tools/linkcheck.py"""
import os, re, sys, html
ROOT = 'dist'; BASE = '/foothills-demo'
bad, pages, noidx, ext_scripts = {}, 0, [], []
def exists(path):
    p = path.split('#')[0].split('?')[0]
    if not p.startswith(BASE): return None
    p = p[len(BASE):] or '/'
    f = os.path.join(ROOT, p.lstrip('/'))
    if p == '/': f = os.path.join(ROOT, 'index.html')
    return os.path.isfile(f) or os.path.isfile(f + '.html') or os.path.isfile(os.path.join(f, 'index.html'))
for dp, _, fs in os.walk(ROOT):
    for fn in fs:
        if not fn.endswith('.html') or fn == 'booking-embed-placeholder.html': continue
        fp = os.path.join(dp, fn); s = open(fp, encoding='utf-8').read(); pages += 1
        if 'name="robots" content="noindex,nofollow"' not in s: noidx.append(fp)
        body = re.sub(r'<!--.*?-->', '', s, flags=re.S)
        for m in re.finditer(r'<script[^>]+src="(https?:[^"]+)"', body): ext_scripts.append((fp, m.group(1)))
        for m in re.finditer(r'(?:href|src)="([^"]+)"', body):
            u = html.unescape(m.group(1))
            if u.startswith(('http', 'tel:', 'sms:', 'mailto:', '#', 'data:')): continue
            ok = exists(u)
            if ok is None: bad.setdefault(u, []).append(fp)
            elif not ok: bad.setdefault(u, []).append(fp)
LIVE = ('GTM-K29PP6G', 'ftlaunchpad.ai', 'connect.facebook.net', 'omnisnippet1.com', 'tag.brandcdn.com', '773532643673688')
shop, leaks = [], []
for dp, _, fs in os.walk(ROOT):
    for fn in fs:
        if not fn.endswith('.html') or fn == 'booking-embed-placeholder.html': continue
        fp = os.path.join(dp, fn)
        raw = open(fp, encoding='utf-8').read()
        body = re.sub(r'<!--.*?-->', '', raw, flags=re.S)
        if 'cdn.shopify.com' in body or '/cdn/shop/' in body: shop.append(fp)
        if 'noindex,nofollow' in raw and any(tok in body for tok in LIVE): leaks.append(fp)
print(f'pages {pages}  broken targets {len(bad)}  missing-noindex {len(noidx)}  live external scripts {len(ext_scripts)}  shopify urls {len(shop)}  tag leaks {len(leaks)}')
for u, fps in sorted(bad.items())[:60]: print('  BROKEN', u, '<-', len(fps), 'pages, e.g.', fps[0])
for f in noidx[:10]: print('  NOINDEX MISSING', f)
for f, u in ext_scripts[:10]: print('  EXT SCRIPT', f, u)
for f in shop[:5]: print('  SHOPIFY URL', f)
for f in leaks[:5]: print('  TAG LEAK', f)
sys.exit(1 if bad or noidx or ext_scripts or shop or leaks else 0)
