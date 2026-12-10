#!/usr/bin/env python3
"""signmask.py: a signpost hides Rowan when he stands behind it (play notes 7 Dec #1: "if we approach them from the back, the
characters body is covered"). The same logic as roofs (roofmask.py) and big trees (treemask.py): the sign's pixels above its
post's cell (the board and the top of the post) are copied from the ground picture onto the over layer. The post's own cell stays
solid; the cell behind it is walkable, so Rowan standing there is drawn under the board.

    python3 tools/maps/signmask.py <ground.png> <over in> <over out> <signs.txt> [<preview.png>]

signs.txt: one sign per line, "x0 y0 x1 y1 name" in map pixels (inclusive x0..x1, y0..y1): a box round the board and the post down to
the top of the post's cell. Inside the box a pixel is the sign's when it is wood, not grass: red at least 10 over green and green under 150, so no yellow flower (the boards and posts
are brown with dark-brown outlines; the grass is green). Needs Pillow and numpy:
uv run --no-project --with pillow --with numpy python tools/maps/signmask.py ...
"""
import sys
import numpy as np
from PIL import Image

G, OIN, OUT, SIGNS = sys.argv[1:5]; PREV = sys.argv[5] if len(sys.argv) > 5 else None
g = np.asarray(Image.open(G).convert('RGBA')).copy()
over = np.asarray(Image.open(OIN).convert('RGBA')).copy()
mask = np.zeros(g.shape[:2], bool)
for line in open(SIGNS):
    f = line.split()
    if not f or f[0].startswith('#'): continue
    x0, y0, x1, y1 = map(int, f[:4])
    box = g[y0:y1 + 1, x0:x1 + 1].astype(int)
    wood = (box[..., 0] - box[..., 1] >= 10) & (box[..., 1] < 150)   # brown: red well over green; not a yellow flower
    mask[y0:y1 + 1, x0:x1 + 1] |= wood
    print(f'{f[4]}: {int(wood.sum())} pixels')
over[mask] = g[mask]
Image.fromarray(over).save(OUT)
if PREV:
    p = g.copy(); p[mask] = [255, 0, 255, 255]; Image.fromarray(p).save(PREV)
