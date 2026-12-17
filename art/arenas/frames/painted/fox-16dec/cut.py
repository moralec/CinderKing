# usage (from the repaint folder): <foe>/cut.py <foe> <painted.png> <cell>=<figure index>[,...]
# figure 0 is the painted copy of the walk pose, used for scale.
import sys
sys.path.insert(0, '/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2/art/machine')
import keyer
from pix import load, save
from PIL import Image, ImageDraw
A = '/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2/cinderking/assets/foes/arena/'
SIZE = {'giant-wolf-spider': (62, 41), 'fox': (42, 28), 'wolf': (58, 45)}
foe, src = sys.argv[1], sys.argv[2]
picks = {int(a): int(b) for a, b in (p.split('=') for p in sys.argv[3].split(','))}
w, h = SIZE[foe]
band = Image.open(src).convert('RGB'); bp = band.load()
rows = [y for y in range(band.height) if (lambda c: c[0] > 200 and c[1] < 80 and c[2] > 200)(bp[3, y])]
band.crop((0, rows[0] + 2, band.width, rows[-1] - 1)).save(f'{foe}/band.png'); src = f'{foe}/band.png'  # the painting had white bands around the magenta
save(keyer.key(load(src)), f'{foe}/keyed.png'); k = Image.open(f'{foe}/keyed.png').convert('RGBA'); W, H = k.size
# clear a painted ground line (rows drawn across most of the width) and everything below it
px = k.load()
line = [y for y in range(H) if sum(px[x, y][3] > 40 for x in range(0, W, 4)) > 0.9 * W / 4]
if line:
    print('ground line rows', line[0], line[-1])
    for y in range(max(0, line[0] - 5), H):
        for x in range(W): px[x, y] = (0, 0, 0, 0)
# figures = connected parts of the drawing (on a 4x smaller mask); small bits join the nearest big part
D = 4; mw, mh = W // D, H // D
m = [[any(px[x * D + i, y * D + j][3] > 40 for i in range(D) for j in range(D)) for x in range(mw)] for y in range(mh)]
lab = [[-1] * mw for _ in range(mh)]; comps = []
for y in range(mh):
    for x in range(mw):
        if m[y][x] and lab[y][x] < 0:
            st = [(x, y)]; lab[y][x] = len(comps); cells = []
            while st:
                cx, cy = st.pop(); cells.append((cx, cy))
                for dx in (-1, 0, 1):
                    for dy in (-1, 0, 1):
                        nx, ny = cx + dx, cy + dy
                        if 0 <= nx < mw and 0 <= ny < mh and m[ny][nx] and lab[ny][nx] < 0:
                            lab[ny][nx] = len(comps); st.append((nx, ny))
            comps.append(cells)
big = sorted([c for c in comps if len(c) > 400], key=lambda c: min(p[0] for p in c))
small = [c for c in comps if len(c) <= 400]
groups = [list(c) for c in big]
for c in small:
    cx = sum(p[0] for p in c) / len(c); cy = sum(p[1] for p in c) / len(c)
    best = min(range(len(big)), key=lambda i: min((p[0] - cx) ** 2 + (p[1] - cy) ** 2 for p in big[i][::7]))
    if min((p[0] - cx) ** 2 + (p[1] - cy) ** 2 for p in big[best][::7]) < 30 ** 2: groups[best] += c
figs = []
for g in groups:
    mask = Image.new('L', (W, H)); mp = mask.load()
    for cx, cy in g:
        for i in range(D):
            for j in range(D): mp[cx * D + i, cy * D + j] = 255
    f = Image.new('RGBA', (W, H)); f.paste(k, (0, 0), mask); figs.append(f.crop(f.getbbox()))
print('figures', [f.size for f in figs])
strip = Image.open(A + foe + '.png').convert('RGBA')
wb = strip.crop((0, 0, w, h)).getbbox()
PAL = None
if '--palette' in sys.argv:
    PAL = sorted({c[:3] for c in strip.crop((0, 0, 4 * w, h)).getdata() if c[3] > 200})
    print('walk palette', len(PAL), 'colours')
s = (wb[2] - wb[0]) / figs[0].width
print('walk bbox', wb, 'painted walk', figs[0].size, 'scale', round(s, 4))
for cell, fi in picks.items():
    f = figs[fi]
    tw, th = round(f.width * s), round(f.height * s)
    if tw > w or th > h:  # never cut at the cell edge
        r = min(w / tw, h / th); tw, th = int(tw * r), int(th * r); print('  shrunk to fit', r)
    f.save(f'{foe}/fig.png'); save(keyer.pixelate(load(f'{foe}/fig.png'), tw, th, fit=False), f'{foe}/p.png')
    g = Image.open(f'{foe}/p.png').convert('RGBA'); g = g.crop(g.getbbox())
    if PAL:  # map every pixel to the nearest colour of the walk poses (their own palette)
        gp = g.load()
        for yy in range(g.height):
            for xx in range(g.width):
                c = gp[xx, yy]
                if c[3] > 0:
                    q = min(PAL, key=lambda P: (P[0] - c[0]) ** 2 * 3 + (P[1] - c[1]) ** 2 * 4 + (P[2] - c[2]) ** 2 * 2)
                    gp[xx, yy] = (q[0], q[1], q[2], 255 if c[3] > 100 else 0)
    x0 = max(0, min(w - g.width, round((wb[0] + wb[2]) / 2 - g.width / 2)))
    y0 = max(0, min(h - g.height, wb[3] - g.height))
    c = Image.new('RGBA', (w, h)); c.alpha_composite(g, (x0, y0))
    strip.paste(c, (cell * w, 0)); print('cell', cell, 'fig', fi, g.size, 'at', (x0, y0))
strip.save(f'{foe}/{foe}.png')
for name, bg in (('preview.png', (143, 180, 106, 255)), ('preview-magenta.png', (255, 0, 255, 255))):
    n = strip.width // w; Z = 4; pad = 14
    v = Image.new('RGBA', (strip.width * Z + (n - 1) * 4, h * Z + pad), (40, 40, 40, 255)); d = ImageDraw.Draw(v)
    for i in range(n):
        X = i * (w * Z + 4)
        v.paste(Image.new('RGBA', (w * Z, h * Z), bg), (X, pad))
        v.alpha_composite(strip.crop((i * w, 0, i * w + w, h)).resize((w * Z, h * Z), Image.NEAREST), (X, pad))
        d.text((X + 2, 1), f'pose {i}' + ('  NEW' if i in picks else ''), fill=(255, 220, 90) if i in picks else (220, 220, 220))
    v.save(f'{foe}/{name}')
print('done')
