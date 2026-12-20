# Draws the Imperial crest for the Star Wars design (redrawn for the site after a reference picture): one even-odd path,
# so it works as a CSS mask and in every renderer. Writes static/images/seal.svg (black, the mask behind .seal).
# Run: python3 themes/starwars/crest.py
import math, pathlib
RO, RI, RD, RH = 149.5, 133, 102, 44   # radii: ring outside, ring inside, toothed disc, hub
SW, TW, TT = 6.5, 30, 115.5            # stem half-width, tooth half-width, tooth top (radius)
SPOKE = (9.5, 30, 17.5, 89)            # spoke half-width and radius at its foot (inside the hub), then at its tip

def rot(x, y, deg):
    a = math.radians(deg)
    return 150 + x * math.cos(a) - y * math.sin(a), 150 + x * math.sin(a) + y * math.cos(a)

def f(p): return f"{p[0]:.2f} {p[1]:.2f}"

def on_hub(x0, y0, x1, y1):  # where a spoke's edge crosses the hub's circle
    lo, hi = 0.0, 1.0
    for _ in range(60):
        t = (lo + hi) / 2
        lo, hi = (t, hi) if math.hypot(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t) < RH else (lo, t)
    return x0 + (x1 - x0) * lo, y0 + (y1 - y0) * lo

yr, yd = math.sqrt(RI * RI - SW * SW), math.sqrt(RD * RD - TW * TW)
d = [f"M{150 - RO} 150a{RO} {RO} 0 1 0 {2 * RO} 0a{RO} {RO} 0 1 0 {-2 * RO} 0Z"]
for k in range(6):  # the six gaps between the ring and the toothed disc, each between two stems
    a, b = 60 * k, 60 * (k + 1)
    d.append("M" + f(rot(SW, -yr, a)) + f"A{RI} {RI} 0 0 1 " + f(rot(-SW, -yr, b)) + "L" + f(rot(-SW, -TT, b))
             + "L" + f(rot(-TW, -TT, b)) + "L" + f(rot(-TW, -yd, b)) + f"A{RD} {RD} 0 0 0 " + f(rot(TW, -yd, a))
             + "L" + f(rot(TW, -TT, a)) + "L" + f(rot(SW, -TT, a)) + "Z")
w0, r0, w1, r1 = SPOKE
L, R = on_hub(-w0, -r0, -w1, -r1), on_hub(w0, -r0, w1, -r1)
star = "M" + f(rot(*L, 0))
for k in range(6):  # the hub and the six spokes, one hole
    a = 60 * k
    star += ("L" + f(rot(-w1, -r1, a)) + "L" + f(rot(w1, -r1, a)) + "L" + f(rot(*R, a))
             + f"A{RH} {RH} 0 0 1 " + f(rot(*L, a + 60)))
d.append(star + "Z")

def svg(fill, note):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300"><!-- {note} -->'
            f'<path fill="{fill}" fill-rule="evenodd" d="{"".join(d)}"/></svg>\n')

out = pathlib.Path(__file__).resolve().parent / 'static/images'
(out / 'seal.svg').write_text(svg('#000', "The Star Wars design's seal: the Imperial crest, drawn by themes/starwars/crest.py."))
