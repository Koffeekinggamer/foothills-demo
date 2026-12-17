#!/usr/bin/env python3
"""Build public/_redirects from the Shopify redirect map.

Only real redirects are emitted (not the keep-same-path rows). Appointment
targets go to /pages/book, with no query string (a destination query would
replace gclid/UTMs). Cross-host rules are comments: Cloudflare _redirects
cannot switch hostnames.

A note is a # line above the rule. A trailing inline comment makes Cloudflare
Pages ignore the rule. The catalog-unmatched block, if present, is kept.

Usage: python3 tools/build_redirects.py path/to/redirect-map.csv
"""
import csv, sys

OUT = 'public/_redirects'

# Active Google Ads sitelinks that are not rows in the map, plus fixes.
EXTRAS = [
    ('/collections/bedroom', '/collections/amish-bedroom-furniture', 'Ads sitelink; live Shopify 301'),
    ('/collections/living-room', '/collections/living-room-furniture', 'Ads sitelink; live Shopify 301'),
    ('/collections/office', '/collections/amish-office-furniture', 'Ads sitelink; live Shopify 301'),
    ('/pages/promotions', '/pages/december-sale', 'Ads promotion asset'),
    ('/pages/21st-anniversary-sale', '/pages/december-sale', 'Former November sale URL'),
    ('/collections/all', '/collections', 'Demo has no /collections/all page'),
    ('/visit/appointment', '/pages/book', 'Old map target; booking lives at /pages/book'),
    ('/products/arlington-amish-bedoom-collection', '/products/arlington-amish-bedroom-collection', 'Corrected misspelled product URL'),
    ('/products/madison-amish-bedoom-collection', '/products/madison-amish-bedroom-collection', 'Corrected misspelled product URL'),
    ('/products/livingston-amish-bedoom-collection', '/products/livingston-amish-bedroom-collection', 'Corrected misspelled product URL'),
    ('/products/carlston-amish-bedoom-collection', '/products/carlston-amish-bedroom-collection', 'Corrected misspelled product URL'),
    ('/products/canton-amish-bedoom-collection', '/products/canton-amish-bedroom-collection', 'Corrected misspelled product URL'),
    ('/products/livingston-amish-5-darwer-tall-chest', '/products/livingston-amish-5-drawer-tall-chest', 'Corrected misspelled product URL'),
    ('/products/livingston-amish-5-darwer-short-chest', '/products/livingston-amish-5-drawer-short-chest', 'Corrected misspelled product URL'),
    ('/products/saratoga-nighstand', '/products/saratoga-nightstand', 'Corrected misspelled product URL'),
    ('/products/victorias-1-drawer-2-door-nighstand', '/products/victorias-1-drawer-2-door-nightstand', 'Corrected misspelled product URL'),
    ('/products/old-english-nighstand', '/products/old-english-nightstand', 'Corrected misspelled product URL'),
    ('/products/prarie-mission-lift-coffee-table-w-drawer', '/products/prairie-mission-lift-coffee-table-w-drawer', 'Corrected misspelled product URL'),
    ('/products/prarie-mission-end-table-w-drawer', '/products/prairie-mission-end-table-w-drawer', 'Corrected misspelled product URL'),
    ('/products/prarie-mission-coffee-table-w-drawer', '/products/prairie-mission-coffee-table-w-drawer', 'Corrected misspelled product URL'),
    ('/products/carleston-1-drawer-nightstand', '/products/carlston-1-drawer-nightstand', 'Corrected misspelled product URL'),
    ('/products/louis-phillpe-sliding-curio', '/products/louis-phillipe-sliding-curio', 'Corrected misspelled product URL'),
    ('/products/louis-phillpe-sliding-curio-1', '/products/louis-phillipe-sliding-curio-1', 'Corrected misspelled product URL'),
]

SITEMAPS = [
    '/sitemap_products_1.xml', '/sitemap_products_2.xml', '/sitemap_products_3.xml',
    '/sitemap_products_4.xml', '/sitemap_products_5.xml',
    '/sitemap_pages_1.xml', '/sitemap_collections_1.xml', '/sitemap_blogs_1.xml',
]

def dest_for(old, new):
    cabinetry = 'cabinetry' in old
    if old in ('/products/appointment', '/collections/appointment') or new.startswith('/visit/appointment'):
        return '/pages/book#cabinetry' if cabinetry else '/pages/book'
    if '?' in new:
        new = new.split('?', 1)[0]
    if new == '/collections/all':
        return '/collections'
    return new or '/'

def expand(old):
    if '://' in old:
        return []
    if '*' in old and not (old.endswith('/*') or old.endswith('*')):
        return []  # mid-path globs such as /sitemap_*.xml are expanded separately
    if old.endswith('*') and not old.endswith('/*'):
        base = old[:-1].rstrip('/') or '/'
        return [base, base + '/*']
    return [old]

def catalog_block(path):
    """Keep the hand-added catalog section, with notes lifted off rule lines."""
    try:
        with open(path, encoding='utf-8') as f:
            text = f.read()
    except FileNotFoundError:
        return ''
    begin, end = '# BEGIN catalog-unmatched', '# END catalog-unmatched'
    start, stop = text.find(begin), text.find(end)
    if start == -1 or stop == -1 or stop < start:
        return ''
    block = text[start:stop + len(end)]
    lifted = []
    for line in block.split('\n'):
        stripped = line.strip()
        if stripped and not stripped.startswith('#') and ' #' in stripped:
            rule, note = stripped.split(' #', 1)
            note = note.strip()
            if note:
                lifted.append(f'# {note}')
            lifted.append(rule.rstrip())
        else:
            lifted.append(line.rstrip())
    return '\n'.join(lifted).rstrip() + '\n'

def main():
    path = sys.argv[1]
    kept = catalog_block(OUT)
    rules = []  # (source, dest, note)
    hosts = []
    with open(path, newline='', encoding='utf-8') as f:
        for row in csv.DictReader(f):
            action = (row.get('action') or '').strip()
            status = (row.get('http_status') or '').strip()
            if action != '301' and status != '301':
                continue
            old, new = (row.get('old_path') or '').strip(), (row.get('new_path') or '').strip()
            if '://' in old:
                hosts.append((old, new))
                continue
            sources = expand(old)
            if not sources and '*' in old:
                continue
            for src in sources:
                dest = dest_for(old, new)
                if src != dest:
                    rules.append((src, dest, ''))
    for src, dest, note in EXTRAS:
        rules.append((src, dest, note))
    for src in SITEMAPS:
        rules.append((src, '/sitemap.xml', 'Shopify child sitemap'))

    # First match wins. Exact paths before splats and placeholders.
    def rank(item):
        src = item[0]
        dynamic = 1 if (':' in src or '*' in src) else 0
        return (dynamic, -len(src), src)
    seen = set()
    ordered = []
    for item in sorted(rules, key=rank):
        if item[0] in seen:
            continue
        seen.add(item[0])
        ordered.append(item)

    lines = [
        '# Cloudflare Pages redirects for foothillsamishfurniture.com.',
        '# Generated by tools/build_redirects.py. Do not put ?query in a destination:',
        '# a destination query replaces the incoming query and drops gclid/UTMs.',
        '#',
        '# NOT in this file (Cloudflare _redirects cannot change host). Create Bulk',
        '# Redirects with preserve query string ON:',
    ]
    for old, new in hosts:
        lines.append(f'#   {old}  ->  {new}')
    lines.append('')
    for src, dest, note in ordered:
        if note:
            lines.append(f'# {note}')
        lines.append(f'{src}  {dest}  301')
    lines.append('')
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write('\n'.join(lines))
        if kept:
            f.write(kept)
    dynamic = sum(1 for s, _, _ in ordered if ':' in s or '*' in s)
    print(f'{OUT}: {len(ordered)} rules ({dynamic} dynamic)')

if __name__ == '__main__':
    main()
