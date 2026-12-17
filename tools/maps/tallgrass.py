#!/usr/bin/env python3
"""tallgrass.py: tall grass where the random fights are (the author, 12 Dec: "areas that are explicitly areas of fight. Just like we
have the wheat, we can have some tall grass added... place them strategically"; placement approved 12 Dec, page 77CRY1QS1E6vi5cw6yKr6x,
"also south of the wall when there is an empty space... like grass has grown in areas that are not often visited").

Each walkable cell of each box gets a tuft of blades in the map's own greens (the darkest and lightest grass of the picture round the
box), rooted all over the cell, the tallest reaching into the cell above. Nothing goes on the over layer: Rowan is a cell and a half
tall, so grass drawn over his legs in one cell covers his head in the cell below (tried 12 Dec; hiding his legs needs the engine to
clip his sprite in grass, Pokémon's way). The over picture passes through unchanged. Seeded: a rerun from the same pictures gives
the same bytes. Run it on the pictures before grass (git show <commit>:cinderking/assets/maps/thornwood.png).

    python3 tools/maps/tallgrass.py <ground in> <over in> <map.tmj> <boxes.txt> <ground out> <over out>

boxes.txt: one box per line, "x0 y0 x1 y1 name" in cells (inclusive). Needs Pillow and numpy:
uv run --no-project --with pillow --with numpy python tools/maps/tallgrass.py ...
"""
import json, random, sys
import numpy as np
from PIL import Image

GI, OI, TMJ, BOXES, GO, OO = sys.argv[1:7]
T = 16
g = Image.open(GI).convert('RGBA'); o = Image.open(OI).convert('RGBA')
gp, op = g.load(), o.load()
m = json.load(open(TMJ)); W = m['width']
walk = [l for l in m['layers'] if l['name'] == 'walk'][0]['data']
boxes = [tuple(map(int, l.split()[:4])) for l in open(BOXES) if l.strip() and not l.startswith('#')]
cells = {(x, y) for x0, y0, x1, y1 in boxes for y in range(y0, y1 + 1) for x in range(x0, x1 + 1) if walk[y * W + x] == 1}

# the picture's own grass: green pixels, split into four shades by brightness (dark root to sunlit tip)
a = np.asarray(g)[..., :3].astype(int)
green = (a[..., 1] > a[..., 0] + 12) & (a[..., 1] > a[..., 2] + 12)
px = a[green]; lum = px.sum(1); px = px[np.argsort(lum)]
q = lambda f: tuple(int(v) for v in px[int(f * (len(px) - 1))])
ROOT, LOW, HIGH, TIP = q(0.01), q(0.12), q(0.55), q(0.97)

rnd = random.Random(12)
def edge(x, y):
    return any((x + dx, y + dy) not in cells for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
for (cx, cy) in sorted(cells):
    for _ in range(56):
        if edge(cx, cy) and rnd.random() < 0.4: continue   # ragged edges, no box
        x = cx * T + rnd.randrange(16); base = cy * T + rnd.randrange(3, 16); h = rnd.randrange(7, 14); lean = rnd.choice((-1, 0, 0, 1))
        for k in range(h):
            yy = base - k; xx = x + (lean if k > h * 2 // 3 else 0)
            if not (0 <= xx < g.width and 0 <= yy < g.height): continue
            c = ROOT if k < 2 else LOW if k < h // 2 else HIGH if k < h - 1 else TIP
            gp[xx, yy] = c + (255,)
g.save(GO); o.save(OO)
print(f'{len(cells)} cells of tall grass; greens {ROOT} {LOW} {HIGH} {TIP}')
