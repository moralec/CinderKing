"""rowhouses.py: blocks of town houses that join side by side along a street (plan.json "house_rows"), for dense medieval towns
(author, 25 Nov, Highmarrow after Carcassonne: "dense rows of stone houses packed along narrow winding cobbled lanes").

plan.json (optional; plans without it build as before):
  "house_rows": [{"style": "rowhouse", "street": [[x, y], ...], "side": "north" | "south", "gaps": [[x0, y0, x1, y1], ...]}]
Walking the street's cells west to east, units of the row-house kind (sizes.json "rowhouse": 2 x 3 tiles, base 2, over 1) are set on
the street's north side (their front on the street) or south side (their roof on it), wherever all six cells are walkable, free and
outside the gaps. Consecutive units at the same height make one block: a left end, middles and a right end, one slate roof running
along the whole block (the textures are sampled at world pixels, so the roof joins), facades varied so neighbours differ (door in the
middle, door at the side, a shop front with a sign), a chimney or a dormer on some. Each block gets its own slight tone, so blocks
read apart. Base cells become solid; no doors are made (shops and homes the game enters are planned as buildings).

Region file "rows": {"<style>": {"roof": <png>, "wall": <png>, "roof_ramp": [4 colours], "wall_ramp": [4 colours],
  "outline", "door", "window", "frame", "shutter", "awning"}} (textures relative to art/library, or "machine:...").
"""
import os

from catalogue import LIB, MACHINE, T
from curves import _cells_along, _shade
from pix import load, save, Img


class Tex:
    def __init__(self, f, ramp):
        self.im = load(os.path.join(MACHINE, f[8:]) if f.startswith('machine:') else os.path.join(LIB, f))
        vals = sorted(sum(self.im.px(x, y)[:3]) for y in range(self.im.h) for x in range(self.im.w))
        self.q = [vals[int(len(vals) * k)] for k in (0.12, 0.45, 0.85)]
        self.ramp = [tuple(c) for c in ramp]

    def tone(self, X, Y):
        return self.ramp[sum(sum(self.im.px(X % self.im.w, Y % self.im.h)[:3]) > t for t in self.q)]


def _h(*a):
    v = 2166136261
    for x in a: v = ((v ^ (x & 0xffffffff)) * 16777619) & 0xffffffff
    return v


def compose(cfg, roof, wall, X0, Y0, left, right, facade, extra, tint, uw=2, uh=3, sep=None):
    """One unit, uw x uh tiles (2 x 3 by default: 32 x 48 px), its top-left at world pixel (X0, Y0)."""
    W, H = uw * T, uh * T
    sx, sy = W / 32, H / 48                           # details scale with the unit (a 4 x 4 unit: windows and doors 2x wide)
    X = lambda v: int(round(v * sx))
    Yf = lambda v: int(round(v * sy))
    im = Img(W, H)
    c = lambda k, d: tuple(cfg.get(k, d))
    OUT, DOOR, WIN, FRAME, SHUT, AWN = c('outline', (40, 40, 48)), c('door', (96, 64, 40)), c('window', (44, 52, 66)), \
        c('frame', (226, 220, 200)), c('shutter', (70, 92, 110)), c('awning', (160, 60, 50))

    def put(x, y, col):
        if 0 <= x < W and 0 <= y < H: im.buf[(y * W + x) * 4:(y * W + x) * 4 + 4] = bytes((*col, 255))
    RB = round(H * 0.56)                              # the roof's bottom row (eaves); the facade below
    drop = 0
    if sep is not None:                               # region rows.<style>.separate: each house reads on its own within the block
        drop = (sep % 3) * 2                          # its ridge a little higher or lower than its neighbours'
        tint = tint * (0.93 + 0.12 * ((sep * 37) % 10) / 9)
    for y in range(H):
        for x in range(W):
            Xw, Yw = X0 + x, Y0 + y
            if y < drop: continue
            if y < RB:
                if y == drop: col = OUT
                elif y == drop + 1: col = _shade(roof.ramp[3], tint)
                elif y == RB - 1: col = OUT
                elif y == RB - 2: col = _shade(roof.ramp[0], tint * 0.9)
                else:
                    col = _shade(roof.tone(Xw, Yw), tint * (1.0 - 0.12 * y / RB))
                    if (y - 2) % 5 == 4: col = _shade(col, 0.82)      # slate courses
                if (left and x == 0) or (right and x == W - 1): col = OUT
                elif (left and x < 3) or (right and x > W - 4): col = _shade(col, 0.8)   # the hipped ends
                elif sep is not None and not left and x == 0: col = _shade(col, 0.55)       # where two houses' roofs meet
            else:
                col = _shade(wall.tone(Xw, Yw), tint)
                if y == RB: col = _shade(col, 0.6)                    # shadow under the eaves
                if sep is not None and not left and x == 0: col = _shade(col, 0.62)        # the party wall
                if y == H - 1: col = OUT
                if (left and x == 0) or (right and x == W - 1): col = OUT
            put(x, y, col)

    def window(x0, y0, w=5, h=6):
        x0, y0, w, h = X(x0), RB + Yf(y0 - 27), X(w), max(h, Yf(h))
        for y in range(y0, y0 + h):
            for x in range(x0, x0 + w):
                put(x, y, FRAME if x in (x0, x0 + w - 1) or y in (y0, y0 + h - 1) else WIN)
        for y in range(y0, y0 + h): put(x0 - 1, y, SHUT); put(x0 + w, y, SHUT)

    def door(x0, y0=36, w=6):
        x0, y0, w = X(x0), RB + Yf(y0 - 27), X(w)
        for y in range(y0, H - 1):
            for x in range(x0, x0 + w):
                put(x, y, OUT if x in (x0, x0 + w - 1) or y == y0 else DOOR)
    if facade == 0:
        door(13); window(4, 31); window(23, 31)
    elif facade == 1:
        door(5); window(16, 31); window(24, 31)
    else:                                             # a shop front: an awning over a wide window, a hanging sign
        a0, a1, ay = X(3), X(16), RB + Yf(3)
        for x in range(a0, a1):
            put(x, ay, AWN if (x // (2 * max(1, X(1)))) % 2 else FRAME); put(x, ay + 1, OUT)
        w0, w1 = RB + Yf(6), RB + Yf(12)
        for y in range(w0, w1 + 1):
            for x in range(a0, a1): put(x, y, FRAME if x in (a0, a1 - 1) or y in (w0, w1) else WIN)
        door(19)
        s0, s1 = RB + Yf(4), RB + Yf(7)
        for y in range(s0, s1 + 1):
            for x in range(X(26), X(31)): put(x, y, OUT if x in (X(26), X(31) - 1) or y in (s0, s1) else DOOR)
    if extra == 1:                                    # a chimney
        for y in range(1, Yf(9)):
            for x in range(X(22), X(27)): put(x, y, OUT if x in (X(22), X(27) - 1) or y == 1 else _shade(wall.tone(X0 + x, Y0 + y), tint * 0.95))
    elif extra == 2:                                  # a dormer
        d0, d1, e0, e1 = X(12), X(20) - 1, Yf(10), Yf(19) - 1
        for y in range(e0, e1 + 1):
            for x in range(d0, d1 + 1):
                put(x, y, OUT if x in (d0, d1) or y in (e0, e1) else (WIN if d0 + 1 < x < d1 - 1 and e0 + 2 < y < e1 - 1 else _shade(roof.ramp[2], tint)))
    return im


def apply(build):
    plan, g, reg = build.plan, build.grid, build.reg
    specs = plan.get('house_rows') or []
    if not specs: return []
    sizes = build.sizes
    blocked = set()
    for o in plan.get('objects', []):
        s = sizes.get(o.get('kind'))
        if not s: continue
        ax, ay = int(o['x']), int(o['y'])
        hh = s['base_h'] if o['kind'].startswith('curve-') else s['h']     # a wall's walk drawn over the cell behind it may sit over a house front
        for yy in range(ay - hh + 1, ay + 1):
            for xx in range(ax, ax + s['w']): blocked.add((xx, yy))
    rows = [list(r) for r in g.rows]
    d = os.path.join(build.run, 'pieces', 'rowhouses')
    os.makedirs(d, exist_ok=True)
    notes, objs, n_all = [], [], 0
    for ri, spec in enumerate(specs):
        cfg = reg.get('rows', {}).get(spec.get('style', 'rowhouse'))
        if cfg is None:
            notes.append(f'house row {ri}: style "{spec.get("style")}" is not in the region\'s rows; left out'); continue
        roof, wall = Tex(cfg['roof'], cfg['roof_ramp']), Tex(cfg['wall'], cfg['wall_ramp'])
        cells = _cells_along([tuple(p) for p in spec['street']], False)
        ys = {}
        for x, y in cells: ys[x] = min(ys.get(x, y), y) if spec.get('side', 'north') == 'north' else max(ys.get(x, y), y)
        gaps = [tuple(b) for b in spec.get('gaps', [])]
        north = spec.get('side', 'north') == 'north'
        kind = cfg.get('kind', 'rowhouse')               # the unit's kind in sizes.json (rowhouse 2 x 3 by default)
        uw, uh, ub = sizes[kind]['w'], sizes[kind]['h'], sizes[kind]['base_h']
        units, x = [], min(ys)
        while x + uw - 1 <= max(ys):
            if all(xx in ys and ys[xx] == ys[x] for xx in range(x, x + uw)):
                y = ys[x]
                top = y - uh if north else y + 1
                box = [(xx, yy) for xx in range(x, x + uw) for yy in range(top, top + uh)]
                ok = all(g.inside(*c) and rows[c[1]][c[0]] == '.' and c not in blocked and
                         not any(x0 <= c[0] <= x1 and y0 <= c[1] <= y1 for x0, y0, x1, y1 in gaps) for c in box)
                if ok:
                    units.append((x, top))
                    for xx, yy in box: blocked.add((xx, yy))
                    x += uw; continue
            units.append(None); x += 1
        blocks, cur = [], []
        for u in units + [None]:
            if u is not None and cur and (u[0] != cur[-1][0] + uw or u[1] != cur[-1][1]): blocks.append(cur); cur = []
            if u is None:
                if cur: blocks.append(cur); cur = []
            else: cur.append(u)
        prev_f = -1
        for bi, blk in enumerate(blocks):
            tint = 0.94 + 0.12 * (_h(ri, bi, blk[0][0]) % 100) / 100
            for k, (ux, top) in enumerate(blk):
                f = _h(ux, top, 3) % 3
                if f == prev_f: f = (f + 1) % 3
                prev_f = f
                extra = _h(ux, top, 9) % 4
                im = compose(cfg, roof, wall, ux * T, top * T, k == 0, k == len(blk) - 1, f, extra if extra < 3 else 0, tint, uw, uh,
                             _h(ux, top, 5) % 97 if cfg.get('separate') else None)
                name = f'row{ri}-{ux}-{top}'
                path = os.path.join(d, name + '.png')
                save(im, path)
                build.pieces.chosen['obj:' + name] = {'src': os.path.relpath(path, build.run), 'origin': 'composed', 'id': name, 'k': 1,
                                                      'note': f'rowhouses.py, block {bi}, unit {k + 1} of {len(blk)}, facade {f}'}
                objs.append({'kind': kind, 'x': ux, 'y': top + uh - 1, 'name': name})
                for xx in range(ux, ux + uw):
                    for yy in range(top + uh - ub, top + uh): rows[yy][xx] = 'T'
                n_all += 1
        notes.append(f'house row {ri}: {sum(len(b) for b in blocks)} houses in {len(blocks)} blocks')
    build.pieces.save()
    g.rows = [''.join(r) for r in rows]
    plan['objects'] = list(plan.get('objects', [])) + objs
    return notes
