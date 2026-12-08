#!/usr/bin/env python3
"""grassfill.py: paint grass over a box of a painted map (play notes 7 Dec #6: "remove the "Walls" of the wheat fields that now have
area to walk"). Each box is covered, 16 x 16 at a time, with grass cut from the same picture: tiles found to be plain grass (every
pixel green over red and blue, no flower or path), the 40 whose mean colour is nearest the grass round the box (so no shadow grass
lands in sunlit grass), each shifted to that grass's mean colour, chosen at random with a fixed seed: the palette and texture stay the map's and a rerun gives the same bytes.

    python3 tools/maps/grassfill.py <ground.png> <boxes.txt> <out.png> [<preview.png>]

boxes.txt: one box per line, "x0 y0 x1 y1 name [keepgreen]" in map pixels (inclusive); keepgreen: only the box's pixels that are not
green are painted over (a fence behind a tree's crown: the crown stays). Needs Pillow and numpy:
uv run --no-project --with pillow --with numpy python tools/maps/grassfill.py ...
"""
import sys, random
import numpy as np
from PIL import Image

G, BOXES, OUT = sys.argv[1:4]; PREV = sys.argv[4] if len(sys.argv) > 4 else None
T = 16
im = np.asarray(Image.open(G).convert('RGBA')).copy()
rgb = im[..., :3].astype(int)
green = (rgb[..., 1] > rgb[..., 0]) & (rgb[..., 1] > rgb[..., 2])
H, W = green.shape
boxes = []
for line in open(BOXES):
    f = line.split()
    if f and not f[0].startswith('#'): boxes.append((*map(int, f[:4]), f[4], 'keepgreen' in f[5:]))
def in_box(x, y):
    return any(x <= b[2] and x + T - 1 >= b[0] and y <= b[3] and y + T - 1 >= b[1] for b in boxes)
src = [(x, y) for y in range(0, H - T + 1, 8) for x in range(0, W - T + 1, 8)
       if green[y:y + T, x:x + T].all() and not in_box(x, y)]
print(f'{len(src)} plain grass tiles to draw from')
rnd = random.Random(8)
orig = im.copy()
means = {xy: orig[xy[1]:xy[1] + T, xy[0]:xy[0] + T, :3].reshape(-1, 3).mean(0) for xy in src}
for x0, y0, x1, y1, name, keep in boxes:
    ring = np.zeros((H, W), bool); ring[max(0, y0 - 8):y1 + 9, max(0, x0 - 8):x1 + 9] = True; ring[y0:y1 + 1, x0:x1 + 1] = False
    ring &= (rgb[..., 1] > rgb[..., 2] + 20) & (rgb[..., 1] >= rgb[..., 0] - 25)   # grass round the box, sunlit yellow-green too
    want = orig[ring][:, :3].mean(0)
    near = sorted(src, key=lambda xy: float(((means[xy] - want) ** 2).sum()))[:40]
    for y in range(y0, y1 + 1, T):
        for x in range(x0, x1 + 1, T):
            sx, sy = rnd.choice(near)
            w, h = min(T, x1 + 1 - x), min(T, y1 + 1 - y)
            tile = orig[sy:sy + h, sx:sx + w].copy()
            tile[..., :3] = np.clip(tile[..., :3].astype(int) + np.round(want - means[(sx, sy)]).astype(int), 0, 255)   # the box's light
            if keep:
                m = ~green[y:y + h, x:x + w]; im[y:y + h, x:x + w][m] = tile[m]
            else:
                im[y:y + h, x:x + w] = tile
    print(f'{name}: {x1 - x0 + 1} x {y1 - y0 + 1}')
Image.fromarray(im).save(OUT)
if PREV:
    p = im.copy()
    for x0, y0, x1, y1, *_ in boxes:
        p[y0, x0:x1 + 1] = p[y1, x0:x1 + 1] = [255, 0, 255, 255]; p[y0:y1 + 1, x0] = p[y0:y1 + 1, x1] = [255, 0, 255, 255]
    Image.fromarray(p).save(PREV)
