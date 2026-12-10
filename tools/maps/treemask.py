#!/usr/bin/env python3
"""treemask.py: walk behind big trees, the same logic as the big buildings' roofs (the author, 5 Dec: "You should be able to
walk behind some of the big trees ... It's the same logic as big buildings"). Roofs (roofmask.py) are found as non-grass; a
crown is green like the grass, so here the crown is what a flood of light pixels from the box's edge cannot reach: the
painting draws every crown inside a dark outline. Those pixels are copied onto the over layer; the crown's cells are made
walkable in the marks (art/machine/rooms/<id>.json rows), its trunk stays solid.

    python3 tools/maps/treemask.py <result.png> <over in or -> <over out> <trees.txt> [<mask preview.png>]

trees.txt: one tree per line, its crown's cells "x0 x1 y0 y1 name [pad]" (inclusive; pad: px of grass round the box, 8 by
default; more when the crown hangs past its last row, so the flood starts on grass, not inside the crown) and the word
"fill" (each pixel row of the crown filled from its leftmost to its rightmost pixel: for a crown whose outline has gaps),
and "e=cx,cy,rx,ry" (map pixels: an ellipse inside the crown added before the fill, where a gap lets the flood in). Needs Pillow and numpy:
uv run --no-project --with pillow --with numpy python tools/maps/treemask.py ...
"""
import sys
from collections import deque
import numpy as np
from PIL import Image
T = 16
G, OIN, OUT, TREES = sys.argv[1:5]; PREV = sys.argv[5] if len(sys.argv) > 5 else None
g = np.asarray(Image.open(G).convert('RGBA')).copy()
H, W = g.shape[:2]
over = np.zeros_like(g) if OIN == '-' else np.asarray(Image.open(OIN).convert('RGBA')).copy()
lum = (0.3 * g[..., 0] + 0.59 * g[..., 1] + 0.11 * g[..., 2]) / 255
allmask = np.zeros((H, W), bool)
for line in open(TREES):
    f = line.split()
    if not f or f[0].startswith('#'): continue
    x0, x1, y0, y1 = map(int, f[:4]); P = int(f[5]) if len(f) > 5 else 8
    X0, Y0, X1, Y1 = max(0, x0 * T - P), max(0, y0 * T - P), min(W, (x1 + 1) * T + P), min(H, (y1 + 1) * T + P)
    sub = lum[Y0:Y1, X0:X1]; h, w = sub.shape
    light = sub > 0.22                      # outlines and deep shade stop the flood
    seen = np.zeros((h, w), bool); q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if light[y, x] and not seen[y, x]: seen[y, x] = True; q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if light[y, x] and not seen[y, x]: seen[y, x] = True; q.append((y, x))
    # the map's own edge is not outside the tree: do not flood in from a box side that lies on the map edge
    for (y, x) in list(q):
        if (Y0 == 0 and y == 0) or (X0 == 0 and x == 0) or (X1 == W and x == w - 1) or (Y1 == H and y == h - 1):
            seen[y, x] = False
    q = deque((y, x) for y, x in zip(*np.nonzero(seen)))
    while q:
        y, x = q.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            a, b = y + dy, x + dx
            if 0 <= a < h and 0 <= b < w and light[a, b] and not seen[a, b]: seen[a, b] = True; q.append((a, b))
    crown = ~seen
    if 'fill' in f[5:]:                     # inside the crown's own columns only, then rows and columns filled end to end
        crown[:, :max(0, x0 * T - X0)] = False; crown[:, (x1 + 1) * T - X0:] = False
        crown[:max(0, y0 * T - Y0), :] = False; crown[(y1 + 1) * T - Y0:, :] = False
        for e in [v for v in f[5:] if v.startswith('e=')]:
            cx, cy, rx, ry = map(int, e[2:].split(','))
            yy, xx = np.mgrid[Y0:Y1, X0:X1]
            crown |= ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 <= 1
        crown[:max(0, y0 * T - Y0), :] = False; crown[(y1 + 1) * T - Y0:, :] = False
        lab = np.zeros((h, w), int); best, bn = 0, 0      # the largest connected piece is the crown; specks in the grass are not
        for sy, sx in zip(*np.nonzero(crown)):
            if lab[sy, sx]: continue
            k = lab.max() + 1; lab[sy, sx] = k; q2 = deque([(sy, sx)]); n2 = 0
            while q2:
                y, x = q2.popleft(); n2 += 1
                for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    a2, b2 = y + dy, x + dx
                    if 0 <= a2 < h and 0 <= b2 < w and crown[a2, b2] and not lab[a2, b2]: lab[a2, b2] = k; q2.append((a2, b2))
            if n2 > bn: best, bn = k, n2
        crown = lab == best
        for yy in range(h):
            xs = np.nonzero(crown[yy])[0]
            if len(xs): crown[yy, xs[0]:xs[-1] + 1] = True
        for xx in range(w):
            ys = np.nonzero(crown[:, xx])[0]
            if len(ys): crown[ys[0]:ys[-1] + 1, xx] = True
    crown[:max(0, y0 * T - Y0), :] = False; crown[(y1 + 1) * T - Y0:, :] = False      # keep inside the crown's rows
    allmask[Y0:Y1, X0:X1] |= crown
    print(f[4], int(crown.sum()), 'px')
over[allmask] = g[allmask]
Image.fromarray(over).save(OUT)
if PREV:
    p = g.copy(); p[allmask] = (p[allmask] * 0.5 + np.array([255, 0, 255, 255]) * 0.5).astype(np.uint8); Image.fromarray(p).save(PREV)
