"""Integrity checks with the Python standard library; run from any directory."""
from pathlib import Path
from html.parser import HTMLParser
from collections import Counter
import re
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
class Document(HTMLParser):
    def __init__(self):
        super().__init__()
        self.elements = []
    def handle_starttag(self, tag, attrs):
        self.elements.append((tag, dict(attrs)))

doc = Document()
doc.feed((ROOT / 'index.html').read_text())
ids = Counter(a['id'] for _, a in doc.elements if 'id' in a)
assert not [k for k,v in ids.items() if v > 1], 'Duplicate ID'
for _, a in doc.elements:
    for key in ('src','href'):
        value = a.get(key, '')
        if not value: continue
        u = urlsplit(value)
        if u.scheme or u.netloc: continue
        if u.path:
            assert (ROOT / u.path).is_file(), f'Missing resource: {u.path}'
        if not u.path and u.fragment:
            assert u.fragment in ids, f'Missing anchor: {u.fragment}'
    assert not any(k.startswith('on') for k in a), 'Inline event handler'
expected = ['mercury','venus','earth','mars','jupiter','saturn','uranus','neptune']
worlds = [a['data-world'] for t,a in doc.elements if t=='section' and 'data-world' in a]
assert worlds == expected, f'Unexpected world order: {worlds}'
assert [a['data-planet'] for _,a in doc.elements if 'data-planet' in a] == expected
assert len([a for _,a in doc.elements if 'data-open-demo' in a]) == 6
css = ROOT / 'assets/css/site.css'
for url in re.findall(r'url\(["\']?([^)"\']+)',css.read_text()):
    if not urlsplit(url).scheme and not url.startswith('#'):
        assert (css.parent / url).is_file(), f'Missing CSS asset: {url}'
js = (ROOT/'assets/js/planets.js').read_text()
for path in re.findall(r'"(assets/planets/[^"]+)"',js):
    assert (ROOT/path).is_file(), f'Missing texture: {path}'
assert len(re.findall(r'"(assets/planets/[^"]+)"',js)) == 10
assert (ROOT/'.nojekyll').is_file()
print(f'OK: {len(ids)} IDs únicos, 8 planetas, 10 texturas, 6 demos e recursos locais íntegros.')
