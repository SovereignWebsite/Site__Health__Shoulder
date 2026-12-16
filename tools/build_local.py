"""Rebuild the static local menu (the second navigation level, below the family bar).

The menu is this site's own entry ("id": "shoulder") in site/family/family.json, which is
copied byte for byte from Site__Health; nothing else is read, so the two cannot drift.
Run: python3 tools/build_local.py, then bash tools/check.sh; --check writes nothing and fails if a page is out of date. tests/nav.test.mjs checks the result.
"""
from pathlib import Path
from html import escape
import json, re, sys

check = '--check' in sys.argv  # report pages that would change; write nothing
stale = []

root = Path(__file__).resolve().parents[1]
site = root / 'site'
family = json.loads((site / 'family/family.json').read_text())
menu = next(s for s in family['sites'] if s['id'] == 'shoulder')['menu']
for page in sorted(site.rglob('*.html')):
    source = page.read_text()
    path = '/' + page.relative_to(site).as_posix().removesuffix('index.html')
    if 'data-health-family' not in source or not re.search(r'<header class="(?:top|mast)(?: guide-head)?">', source):
        continue
    def link(pair, clinic=False):
        title, url = pair
        if not re.fullmatch(r'/(?!/)[a-z0-9/?=.-]*|https://(?:platform\.)?health\.sovereignweb\.site/[a-z/#-]+', url):
            raise ValueError(url)
        if url.startswith('/') and not (site / url.split('?')[0].strip('/') / 'index.html').is_file():
            raise ValueError(url)
        active = ' aria-current="page"' if path == url else ''
        attr = ' class="clinic"' if clinic else ''
        suffix = ' <span aria-hidden="true">↗</span>' if clinic else ''
        return f'<a{attr} href="{escape(url)}"{active}>{escape(title)}{suffix}</a>'
    html = '<nav class="own local-links" aria-label="This site">' + ''.join(link(p) for p in menu['links']) + '</nav>'
    if menu.get('clinic'):
        html += '\n  ' + link(menu['clinic'], True)
    def replace_header(match):
        header = re.sub(r'\s*<a class="clinic".*?</a>', '', match[0], flags=re.S)
        pattern = r'<nav (?:class="own(?: local-links)?"|aria-label="Main")[^>]*>.*?</nav>'
        if re.search(pattern, header, re.S):
            return re.sub(pattern, lambda _: html, header, count=1, flags=re.S)
        return header.replace('</header>', '  ' + html + '\n</header>')
    source = re.sub(r'<header class="(?:top|mast)(?: guide-head)?">.*?</header>', replace_header, source, count=1, flags=re.S)
    if 'assets/local-nav.css' not in source:
        source = source.replace('</head>', '<link rel="stylesheet" href="/assets/local-nav.css">\n</head>', 1)
    if source != page.read_text():
        stale.append(page.relative_to(root).as_posix())
        if not check:
            page.write_text(source)
if check and stale:
    sys.exit('out of date: ' + ', '.join(stale))
