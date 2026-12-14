#!/usr/bin/env python3
"""Rebuild the committed catalog snapshot from the live Shopify storefront.

Read only. Delegates to tools/build-catalog.mjs, which writes src/data/catalog.json
and the image files under public/catalog/. Shopify has to be up. Re run this once
more before cutover. After Shopify is turned off, the committed files are the catalog.

    node tools/build-catalog.mjs
    python3 tools/build_catalog.py
"""
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCRIPT = os.path.join(ROOT, 'tools', 'build-catalog.mjs')
raise SystemExit(subprocess.call(['node', SCRIPT, *sys.argv[1:]], cwd=ROOT))
