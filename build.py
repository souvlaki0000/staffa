"""Puts the sources and the fonts into one HTML file.

    python3 build.py                                                      -> dist/index.html
    python3 build.py dist/live.html '{"token": "0x…", "pool": "0x…", …}'  -> the same page with addresses, for tests
"""
import base64, json, os, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
read = lambda p: open(os.path.join(ROOT, p), encoding='utf8').read()

def font(family, name):
    path = os.path.join(ROOT, f'node_modules/@fontsource-variable/{name}/files/{name}-latin-wght-normal.woff2')
    data = base64.b64encode(open(path, 'rb').read()).decode()
    return f'@font-face{{font-family:"{family} Variable";src:url(data:font/woff2;base64,{data}) format("woff2");font-weight:1 1000;font-display:swap}}\n'

out = sys.argv[1] if len(sys.argv) > 1 else 'dist/index.html'
config = read('src/config.js')
if len(sys.argv) > 2:
    for name, value in json.loads(sys.argv[2]).items():
        assert config.count(f"{name}: ''") == 1, name
        config = config.replace(f"{name}: ''", f"{name}: '{value}'")

page = read('src/page.html')
parts = {
    '/*FONTS*/': font('Sofia Sans Extra Condensed', 'sofia-sans-extra-condensed') + font('Sofia Sans', 'sofia-sans'),
    '/*CONFIG*/': config,
    '/*CHAIN*/': read('src/chain.js'),
    '/*SCENE*/': read('src/scene.js'),
    '/*SIM*/': read('src/sim.js'),
    '/*MAIN*/': read('src/main.js'),
}
for mark, text in parts.items():
    assert page.count(mark) == 1, mark
    assert '</script' not in text
    page = page.replace(mark, text)

target = os.path.join(ROOT, out)
os.makedirs(os.path.dirname(target), exist_ok=True)
open(target, 'w', encoding='utf8').write(page)
print(out, len(page) // 1024, 'KB')
