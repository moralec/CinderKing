# Simple arena backgrounds, drawn at 160x120 and scaled 2x (nearest). Sky, one silhouette band, ground.
import random, sys
from PIL import Image, ImageDraw
out = sys.argv[1]
def hx(c): return tuple(int(c[i:i+2], 16) for i in (1, 3, 5))
def grad(d, y0, y1, a, b):
    a, b = hx(a), hx(b)
    for y in range(y0, y1):
        t = (y - y0) / max(1, y1 - y0 - 1)
        d.line([(0, y), (159, y)], fill=tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3)))
def ground(d, y0, a, b, flecks, rnd):
    grad(d, y0, 120, a, b)
    for _ in range(70):
        x, y = rnd.randrange(160), rnd.randrange(y0 + 2, 120)
        d.point((x, y), fill=hx(flecks))
def hills(d, base, amp, col, rnd, step=8):
    pts = [(0, 120)]
    for x in range(0, 168, step): pts.append((x, base - rnd.randint(0, amp)))
    pts.append((160, 120)); d.polygon(pts, fill=hx(col))
H = 82  # horizon (room floor starts at screen y 164 = 82 here)
def fields(rnd):
    im = Image.new('RGB', (160, 120)); d = ImageDraw.Draw(im)
    grad(d, 0, H, '#9cc8e8', '#dcecf0'); hills(d, H - 6, 6, '#a8c888', rnd, 12)
    d.rectangle([0, H - 8, 159, H + 2], fill=hx('#d8b858'))          # the wheat, far off
    for x in range(0, 160, 2): d.line([(x, H - 8 - rnd.randint(0, 3)), (x, H - 8)], fill=hx('#c8a040'))
    ground(d, H + 2, '#a8c070', '#8ca858', '#b8cc80', rnd); return im
def forest(rnd):
    im = Image.new('RGB', (160, 120)); d = ImageDraw.Draw(im)
    grad(d, 0, H, '#9cb8c0', '#c8d8c8'); hills(d, H - 22, 6, '#7c9c78', rnd, 10)
    x = -4
    while x < 164:
        w = rnd.randint(10, 16); top = H - rnd.randint(26, 40)
        d.polygon([(x, H + 2), (x + w // 2, top), (x + w, H + 2)], fill=hx('#3c5c44')); x += w - 4
    ground(d, H + 2, '#6c9050', '#587c40', '#80a060', rnd); return im
def graveyard(rnd):
    im = Image.new('RGB', (160, 120)); d = ImageDraw.Draw(im)
    grad(d, 0, H, '#283048', '#4c5468'); d.ellipse([124, 10, 134, 20], fill=hx('#e8e4c8'))
    hills(d, H - 10, 5, '#30383c', rnd, 10)
    for x in (14, 40, 70, 104, 136):
        h = rnd.randint(8, 12); d.rectangle([x, H - h, x + 6, H + 1], fill=hx('#5c6468')); d.pieslice([x, H - h - 3, x + 6, H - h + 3], 180, 360, fill=hx('#5c6468'))
    ground(d, H + 2, '#4c5c48', '#3c4a3a', '#5c6c58', rnd); return im
def wall(rnd, sky, mortar, floor):
    im = Image.new('RGB', (160, 120)); d = ImageDraw.Draw(im)
    grad(d, 0, H + 2, sky[0], sky[1])
    for row, y in enumerate(range(H + 2 - 8, -8, -8)):
        d.line([(0, y), (159, y)], fill=hx(mortar))
        for x in range(-(row % 2) * 8, 160, 16): d.line([(x, y), (x, y + 8)], fill=hx(mortar))
    ground(d, H + 2, floor[0], floor[1], mortar, rnd); return im
pics = {
    'town': fields, 'forest': forest, 'graveyard': graveyard,
    'cellar': lambda r: wall(r, ('#5a5048', '#6a5e54'), '#4a4038', ('#6e6a64', '#5a5650')),
    'crypt': lambda r: wall(r, ('#3a404c', '#464c58'), '#2c3038', ('#4c5462', '#3c4250')),
}
for name, f in pics.items():
    f(random.Random(name)).resize((320, 240), Image.NEAREST).save(f'{out}/{name}.png')
f(random.Random(0)) and fields(random.Random('town')).resize((320, 240), Image.NEAREST).save(f'{out}/default.png')
