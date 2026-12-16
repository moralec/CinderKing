"""cut.py FOE GEN.png SPEC  -- SPEC json: {"ref": figure index copying pose 0, "by": "h"|"w", "cells": {"fig": [cell, "bottom"|"vcenter"]}, "scale": opt, "dx": {"fig": px}}
Finds figures by empty column gaps, scales uniformly so the reference figure matches pose 0's size, remaps to the strip's own colours,
centres each new pose on pose 0's body and bottom-aligns (or centres vertically), pastes into the chosen cells. Run from the foe's folder."""
import sys, json, os
sys.path.insert(0, '/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2/art/machine')
import keyer
from pix import load, save
from PIL import Image, ImageDraw
foe, gen, spec = sys.argv[1], sys.argv[2], json.loads(sys.argv[3])
out = '/tmp/claude-1000/s/175909133383/scratchpad/repaint/%s/' % foe
A = '/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2/cinderking/'
fr = json.load(open(A + 'data/battle.json'))['moves'][foe]['frames']; w, h = fr['size']
strip = Image.open(A + 'assets/foes/arena/' + foe + '.png').convert('RGBA'); orig = strip.copy()
n = strip.width // w
cols = sorted({p[:3] for p in strip.getdata() if p[3] == 255})
pal = Image.new('RGB', (len(cols), 1)); pal.putdata(cols); pal.save(out + 'palette.png')
save(keyer.key(load(gen)), out + 'k.png'); k = Image.open(out + 'k.png').convert('RGBA'); W, H = k.size
col = [any(k.getpixel((x, y))[3] > 40 for y in range(0, H, 2)) for x in range(W)]
runs = []; x = 0
while x < W:
    if col[x]:
        s0 = x
        while x < W and col[x]: x += 1
        if x - s0 > 40: runs.append((s0, x))
    x += 1
print('figures', runs)
figs = [k.crop((a, 0, b, H)) for a, b in runs]; figs = [f.crop(f.getbbox()) for f in figs]
for i, f in enumerate(figs): print(' fig', i, f.size)
pb = strip.crop((0, 0, w, h)).getbbox()
ref = figs[spec['ref']]
s = ((pb[3] - pb[1]) / ref.height) if spec['by'] == 'h' else ((pb[2] - pb[0]) / ref.width)
s *= spec.get('scale', 1.0)
cx = (pb[0] + pb[2]) / 2; cy = (pb[1] + pb[3]) / 2
def headx(im):
    bb = im.getbbox(); top = bb[1]; xs = [x for y in range(top, top + max(4, (bb[3] - bb[1]) // 4)) for x in range(im.width) if im.getpixel((x, y))[3] == 255]
    return sum(xs) / len(xs)
hx = headx(strip.crop((0, 0, w, h)))
def lum(im):
    v = [0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2] for p in im.getdata() if p[3] == 255]; return sum(v) / len(v)
print('pose 0 mean light', round(lum(strip.crop((0, 0, w, h)))), [round(lum(f)) for f in figs])
new = []
for fi, (cell, mode) in spec['cells'].items():
    f = figs[int(fi)]
    if 'gain' in spec:   # brighten the painting so its mean light matches pose 0's
        from PIL import ImageEnhance
        a = f.getchannel('A'); f = ImageEnhance.Brightness(f.convert('RGB')).enhance(spec['gain']).convert('RGBA'); f.putalpha(a)
    f.save(out + 'fig.png')
    fs = s * spec.get('fs', {}).get(fi, 1.0)
    save(keyer.pixelate(load(out + 'fig.png'), round(f.width * fs), round(f.height * fs), fit=False,
                        palette=out + 'palette.png', outline=None), out + 'p.png')
    g = Image.open(out + 'p.png').convert('RGBA')
    g.putdata([p if p[3] == 255 else (0, 0, 0, 0) for p in g.getdata()])   # no shadow pixels
    g = g.crop(g.getbbox())
    if spec.get('align') == 'head':   # line up the head (top quarter) with pose 0's head
        x0 = round(hx - headx(g)) + spec.get('dx', {}).get(fi, 0)
    else:
        x0 = round(cx - g.width / 2) + spec.get('dx', {}).get(fi, 0)
    x0 = max(0, min(w - g.width, x0))
    y0 = h - g.height if mode == 'bottom' else round(cy - g.height / 2)
    y0 = max(0, min(h - g.height, y0))
    if g.width > w or g.height > h: print('  WARNING too big', fi, g.size)
    c = Image.new('RGBA', (w, h)); c.alpha_composite(g, (x0, y0))
    strip.paste(c, (cell * w, 0)); new.append(cell); print(' cell', cell, 'size', g.size, 'at', x0, y0, 'light', round(lum(g)))
for t in ('k.png', 'fig.png', 'p.png'): os.remove(out + t)
strip.save(out + foe + '.png')
S = 4; pad = 14
v = Image.new('RGBA', (n * (w * S + 6), h * S + pad), (40, 40, 40, 255)); d = ImageDraw.Draw(v)
for i in range(n):
    X = i * (w * S + 6)
    tile = Image.new('RGBA', (w * S, h * S), (143, 180, 106, 255))
    tile.alpha_composite(strip.crop((i * w, 0, i * w + w, h)).resize((w * S, h * S), Image.NEAREST))
    v.alpha_composite(tile, (X, pad))
    d.text((X + 2, 1), 'pose %d%s' % (i, '  NEW' if i in new else ''), fill=(255, 120, 120) if i in new else (230, 220, 120))
v.save(out + 'preview.png')
m = Image.new('RGBA', (strip.width * S, h * S), (255, 0, 255, 255)); m.alpha_composite(strip.resize((strip.width * S, h * S), Image.NEAREST)); m.save(out + 'preview-magenta.png')
print('unchanged cells:', [i for i in range(n) if list(strip.crop((i*w,0,i*w+w,h)).getdata()) == list(orig.crop((i*w,0,i*w+w,h)).getdata())], 'size', strip.size == orig.size)
