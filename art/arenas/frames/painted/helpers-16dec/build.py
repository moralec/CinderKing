# Build a candidate strip: cut chosen figures from generated pictures, scale them from a reference
# figure's height, pixelate, snap every colour to the foe's own palette, and paste into cells.
import sys, json
sys.path.insert(0, '/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2/art/machine')
import keyer
from pix import load, save
from PIL import Image, ImageDraw
A = '/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2/cinderking/assets/foes/arena/'
foe = sys.argv[1]; plan = json.loads(sys.argv[2])
# plan: {"refs": {gen: [x0, x1]} (each picture's copy of pose 0), "cells": {"10": [gen, x0, x1], ...}}  x-ranges in the generated picture
CFG = {'gate-warden': dict(w=100, h=54, top=8, bot=53, fx=45, keep=[i for i in range(24) if i not in (10, 11)]),
       'gravecaller': dict(w=60, h=40, top=3, bot=38, fx=30, keep=list(range(7)))}[foe]
w, h = CFG['w'], CFG['h']
strip = Image.open(A + foe + '.png').convert('RGBA')
src = Image.new('RGB', (len(CFG['keep']) * w, h), (0, 0, 0)); msk = Image.new('L', src.size, 0)
for j, i in enumerate(CFG['keep']):
    c = strip.crop((i * w, 0, i * w + w, h)); src.paste(c.convert('RGB'), (j * w, 0)); msk.paste(c.getchannel('A'), (j * w, 0))
pixels = [p for p, m in zip(src.getdata(), msk.getdata()) if m > 128]
pi = Image.new('RGB', (len(pixels), 1)); pi.putdata(pixels)
q = pi.quantize(colors=40, method=Image.Quantize.MEDIANCUT).getpalette()[:120]
pal = list({tuple(q[i:i + 3]) for i in range(0, 120, 3)})
pal += [p for p in set(pixels) if p[1] > p[0] + 30 and p[1] > p[2] + 20][:0]
gp = {}
for p in pixels:
    if p[1] > p[0] + 30 and p[1] > p[2] + 20: gp[p] = gp.get(p, 0) + 1
pal += [c for c, _ in sorted(gp.items(), key=lambda kv: -kv[1])[:8]]; greens = [c for c in pal if c[1] > c[0] + 30 and c[1] > c[2] + 20]
print('palette', len(pal), 'greens', len(greens))
def near(c, cs): return min(cs, key=lambda q: (q[0]-c[0])**2*3 + (q[1]-c[1])**2*4 + (q[2]-c[2])**2*2)
keyed = {}
def fig(gen, x0, x1):
    if gen not in keyed:
        save(keyer.key(load(f'{foe}/{gen}')), f'{foe}/k-{gen}'); keyed[gen] = Image.open(f'{foe}/k-{gen}').convert('RGBA')
    k = keyed[gen]; f = k.crop((x0, 0, x1, k.height)); return f.crop(f.getbbox())
S_ = {g: (CFG['bot'] - CFG['top'] + 1) / fig(g, *xr).height for g, xr in plan['refs'].items()}
def feet(g):
    xs = [x for y in range(g.height - 3, g.height) for x in range(g.width) if g.getpixel((x, y))[3] > 40]
    return (min(xs) + max(xs)) / 2
for cell, spec in plan['cells'].items():
    cell = int(cell); f = fig(*spec); s = S_[spec[0]]; f.save(f'{foe}/fig.png')
    save(keyer.pixelate(load(f'{foe}/fig.png'), round(f.width * s), round(f.height * s), fit=False), f'{foe}/p.png')
    g = Image.open(f'{foe}/p.png').convert('RGBA'); px = g.load()
    if spec[0] in plan.get('transfer', []):   # match the per-channel mean/spread of the foe's own poses
        op = [p for p in g.getdata() if p[3] >= 128 and not (p[0] > 150 and p[2] > 150 and p[1] < 110)]
        import statistics as st
        ms = [(st.mean(c), st.pstdev(c) or 1) for c in zip(*[p[:3] for p in op])]
        mt = [(st.mean(c), st.pstdev(c) or 1) for c in zip(*pixels)]
        for yy in range(g.height):
            for xx in range(g.width):
                c = px[xx, yy]
                if c[3] >= 128: px[xx, yy] = tuple(max(0, min(255, round((c[k] - ms[k][0]) / ms[k][1] * mt[k][1] + mt[k][0]))) for k in range(3)) + (255,)
    for yy in range(g.height):
        for xx in range(g.width):
            c = px[xx, yy]
            if c[3] < 128 or (c[0] > 150 and c[2] > 150 and c[1] < 110): px[xx, yy] = (0, 0, 0, 0); continue
            gr = greens and c[1] > c[0] + 12 and c[1] > c[2] + 5
            px[xx, yy] = near(c[:3], greens if gr else pal) + (255,)
    g = g.crop(g.getbbox())
    x0 = round(CFG['fx'] - feet(g)); y0 = CFG['bot'] + 1 - g.height
    print('cell', cell, 'size', g.size, 'at', x0, y0, 'FITS' if x0 >= 0 and x0 + g.width <= w and y0 >= 0 else 'CLAMPED')
    x0 = max(0, min(w - g.width, x0)); y0 = max(0, y0)
    c = Image.new('RGBA', (w, h)); c.alpha_composite(g, (x0, y0)); strip.paste(c, (cell * w, 0))
new = [int(c) for c in plan['cells']]
out = sys.argv[3] if len(sys.argv) > 3 else f'{foe}/{foe}.png'
strip.save(out)
S = 4; n = strip.width // w; cols = 8 if n > 9 else n; rows = (n + cols - 1) // cols
v = Image.new('RGBA', (cols * w * S, rows * (h * S + 14)), (40, 40, 40, 255)); d = ImageDraw.Draw(v)
for i in range(n):
    X = (i % cols) * w * S; Y = (i // cols) * (h * S + 14)
    bg = Image.new('RGBA', (w * S, h * S), (143, 180, 106, 255)); bg.alpha_composite(strip.crop((i * w, 0, i * w + w, h)).resize((w * S, h * S), Image.NEAREST))
    v.alpha_composite(bg, (X, Y + 14))
    d.text((X + 3, Y + 1), f'pose {i}' + ('  NEW' if i in new else ''), fill=(255, 80, 80) if i in new else (240, 220, 120))
    if i in new: d.rectangle((X, Y + 14, X + w * S - 1, Y + 14 + h * S - 1), outline=(255, 60, 60))
v.save(out.replace('.png', '') + '-preview.png' if len(sys.argv) > 3 else f'{foe}/preview.png')
m = Image.new('RGBA', (len(new) * w * 8, h * 8), (255, 0, 255, 255))
for j, i in enumerate(new): m.alpha_composite(strip.crop((i * w, 0, i * w + w, h)).resize((w * 8, h * 8), Image.NEAREST), (j * w * 8, 0))
m.save(f'{foe}/check-magenta.png')
