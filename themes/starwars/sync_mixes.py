# Copies the colour mixes from archive.css (its second :root block) into starwars.css, between the markers there, under
# the three theme selectors. archive.css pins each existing theme's mixes to fixed values; this design sets its own
# colour roles, so it needs the mixes worked out from those roles again. Run after archive.css gains or changes a mix:
#   python3 themes/starwars/sync_mixes.py
import re, pathlib
root = pathlib.Path(__file__).resolve().parents[2]
lines = (root / 'static/css/archive.css').read_text().split('\n')
start = next(i for i, l in enumerate(lines) if l.startswith('/* Colours mixed from the roles')) + 1
while not lines[start].startswith(':root {'): start += 1
end = lines.index('}', start)
block = ':root:not([data-theme]), :root[data-theme="light"], :root[data-theme="dark"] {\n' + '\n'.join(lines[start + 1:end]) + '\n}'
css = root / 'themes/starwars/static/css/starwars.css'
text = css.read_text()
a, b = '/* mixes: start (sync_mixes.py) */', '/* mixes: end */'
text = re.sub(re.escape(a) + '.*?' + re.escape(b), lambda m: a + '\n' + block + '\n' + b, text, flags=re.S)
css.write_text(text)
print(end - start - 1, 'mixes copied')
