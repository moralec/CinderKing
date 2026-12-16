# usage: cut.py <foe> <gen.png> <cell for middle> <cell for right>
import sys
sys.path.insert(0, '/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2/art/machine')
import keyer
from pix import load, save
from PIL import Image, ImageDraw
foe, src, cm, cr = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
CFG = {'gate-warden': dict(w=100, h=54, top=8, bot=53, fx=45), 'gravecaller': dict(w=60, h=40, top=3, bot=38, fx=30)}[foe]
w, h = CFG['w'], CFG['h']
G = f'/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2/cinderking/assets/foes/arena/{foe}.png'
save(keyer.key(load(f'{foe}/{src}')), f'{foe}/k.png'); k = Image.open(f'{foe}/k.png').convert('RGBA'); W, H = k.size
col = [any(k.getpixel((x, y))[3] > 40 for y in range(0, H, 2)) for x in range(W)]
runs = []; x = 0
while x < W:
    if col[x]:
        s0 = x
        while x < W and col[x]: x += 1
        if x - s0 > 40: runs.append((s0, x))
    x += 1
if len(runs) < 3:   # two figures touch: split the widest run at its thinnest column
    a, b = max(runs, key=lambda r: r[1] - r[0])
    cnt = lambda x: sum(1 for y in range(H) if k.getpixel((x, y))[3] > 40)
    m = min(range(a + (b - a) // 4, b - (b - a) // 4), key=cnt)
    i = runs.index((a, b)); runs[i:i + 1] = [(a, m), (m, b)]
print('figures', runs)
figs = [k.crop((a, 0, b, H)) for a, b in runs]; figs = [f.crop(f.getbbox()) for f in figs]
s = (CFG['bot'] - CFG['top'] + 1) / figs[0].height   # left figure = pose 0, sets the scale
strip = Image.open(G).convert('RGBA')
def feet(g):
    xs = [x for y in range(g.height - 3, g.height) for x in range(g.width) if g.getpixel((x, y))[3] > 40]
    return (min(xs) + max(xs)) / 2
for cell, f in ((None, figs[0]), (cm, figs[1]), (cr, figs[2])):
    f.save(f'{foe}/fig.png')
    save(keyer.pixelate(load(f'{foe}/fig.png'), round(f.width * s), round(f.height * s), fit=False), f'{foe}/p.png')
    g = Image.open(f'{foe}/p.png').convert('RGBA')
    # hard alpha, no half-transparent fringe
    px = g.load()
    for yy in range(g.height):
        for xx in range(g.width):
            r, gg, b, a = px[xx, yy]
            if a < 128 or (r > 150 and b > 150 and gg < 110): px[xx, yy] = (0, 0, 0, 0)
            else: px[xx, yy] = (r, gg, b, 255)
    g = g.crop(g.getbbox())
    x0 = round(CFG['fx'] - feet(g)); y0 = CFG['bot'] + 1 - g.height
    print('cell', cell, 'size', g.size, 'x0', x0, 'y0', y0, 'fits', x0 >= 0 and x0 + g.width <= w and y0 >= 0)
    x0 = max(0, min(w - g.width, x0)); y0 = max(0, y0)
    if cell is None: g.save(f'{foe}/check-pose0.png'); continue
    c = Image.new('RGBA', (w, h)); c.alpha_composite(g, (x0, y0)); strip.paste(c, (cell * w, 0))
strip.save(f'{foe}/{foe}.png')
# preview: 4x on grass, numbered, new ones marked
S = 4; n = strip.width // w; cols = 8 if n > 9 else n
rows = (n + cols - 1) // cols
v = Image.new('RGBA', (cols * w * S, rows * (h * S + 14)), (40, 40, 40, 255)); d = ImageDraw.Draw(v)
for i in range(n):
    X = (i % cols) * w * S; Y = (i // cols) * (h * S + 14)
    bg = Image.new('RGBA', (w * S, h * S), (143, 180, 106, 255)); bg.alpha_composite(strip.crop((i * w, 0, i * w + w, h)).resize((w * S, h * S), Image.NEAREST))
    v.alpha_composite(bg, (X, Y + 14)); new = i in (cm, cr)
    d.text((X + 3, Y + 1), f'pose {i}' + ('  NEW' if new else ''), fill=(255, 80, 80) if new else (240, 220, 120))
    if new: d.rectangle((X, Y + 14, X + w * S - 1, Y + 14 + h * S - 1), outline=(255, 60, 60))
v.save(f'{foe}/preview.png')
# magenta check of the new cells, 8x
m = Image.new('RGBA', (2 * w * 8, h * 8), (255, 0, 255, 255))
for j, i in enumerate((cm, cr)): m.alpha_composite(strip.crop((i * w, 0, i * w + w, h)).resize((w * 8, h * 8), Image.NEAREST), (j * w * 8, 0))
m.save(f'{foe}/check-magenta.png')
