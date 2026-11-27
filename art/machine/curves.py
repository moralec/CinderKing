"""curves.py: walls and cliffs laid along a path (plan.json "curves"), one composed piece per tile, so an oval town wall or a ring of
cliffs round a plateau reads as a smooth line, with 45-degree runs drawn as slopes instead of square steps (author, 25 Nov, Highmarrow:
"teach the machine curves (generic, reused by every castle, walled town and hillside)").

plan.json (optional; plans without it build exactly as before):
  "curves": [{"style": "wall" | "cliff" | <any style of the region's "curves">,
              "ellipse": [cx, cy, rx, ry]            (tiles; centre and radii)
              or "points": [[x, y], ...], "closed": false,
              "gaps": [[x0, y0, x1, y1], ...],        (cells left open: a gate, a road down the hill)
              "solid": true}]                          (the path's cells become solid; default true)
The path is traced into an 8-connected line of cells, thinned (no corner cell where the line can step diagonally). Each cell's piece
follows the line's height at its left and right edges (half way to the neighbour on that side), so a run stepping one row per tile
draws as a straight 45-degree slope and the joints between flat and sloped runs bend by half a tile. A cell whose neighbours are both
above/below it is a north-south run (seen from above). Cells under a planned object's base (towers, the keep) are skipped, so towers
stand at the joints. A slope's face reaches into the cell below it: that cell becomes solid too.

Region file "curves": {"<style>": {"kind": "wall" | "cliff", "texture": <png, relative to art/library, or "machine:...">,
  "crop": [x, y, w, h] (optional), "ramp": [4 colours, dark to light], "outline", "light", "dark", "walk", "walkd", "foot"}}.
Pieces are composed here (no Retro Diffusion call): the texture is sampled at world pixel coordinates, so neighbouring tiles join.
"""
import math, os

from catalogue import LIB, MACHINE, T
from pix import load, save, Img


def _cells_along(pts, closed, steps_per_tile=8):
    seq = []
    n = len(pts)
    segs = [(pts[i], pts[(i + 1) % n]) for i in range(n if closed else n - 1)]
    for (x0, y0), (x1, y1) in segs:
        k = max(2, int(math.hypot(x1 - x0, y1 - y0) * steps_per_tile))
        for i in range(k):
            t = i / k
            seq.append((math.floor(x0 + (x1 - x0) * t), math.floor(y0 + (y1 - y0) * t)))
    if not closed: seq.append((math.floor(pts[-1][0]), math.floor(pts[-1][1])))
    return seq


def trace(spec):
    """The ordered cells of a curve spec, and whether it is a closed loop."""
    if 'ellipse' in spec:
        cx, cy, rx, ry = spec['ellipse']
        n = max(64, int(16 * (rx + ry)))
        pts = [(cx + rx * math.cos(2 * math.pi * i / n), cy + ry * math.sin(2 * math.pi * i / n)) for i in range(n)]
        closed = True
    else:
        pts, closed = [tuple(p) for p in spec['points']], bool(spec.get('closed'))
    raw = _cells_along(pts, closed)
    cells = []
    for c in raw:                                     # dedupe, and fill any jump so the line is 8-connected
        if cells and c == cells[-1]: continue
        while cells and max(abs(c[0] - cells[-1][0]), abs(c[1] - cells[-1][1])) > 1:
            p = cells[-1]
            cells.append((p[0] + (c[0] > p[0]) - (c[0] < p[0]), p[1] + (c[1] > p[1]) - (c[1] < p[1])))
        cells.append(c)
    if closed and len(cells) > 1 and cells[0] == cells[-1]: cells.pop()
    seen, out = set(), []
    for c in cells:                                   # a path that crosses itself keeps the first visit
        if c not in seen: seen.add(c); out.append(c)
    cells = out
    changed = True
    while changed and len(cells) > 4:                 # thin: drop a cell whose two neighbours already touch diagonally
        changed = False
        i = 0
        while i < len(cells):
            n = len(cells)
            if not closed and (i == 0 or i == n - 1): i += 1; continue
            a, b, c = cells[i - 1], cells[i], cells[(i + 1) % n]
            if max(abs(a[0] - c[0]), abs(a[1] - c[1])) <= 1 and a != c:
                cells.pop(i); changed = True
            else: i += 1
    return cells, closed


class Style:
    def __init__(self, cfg):
        self.cfg = cfg
        f = cfg['texture']
        tex = load(os.path.join(MACHINE, f[8:]) if f.startswith('machine:') else os.path.join(LIB, f))
        if cfg.get('crop'):
            x, y, w, h = cfg['crop']
            tex = tex.crop(x, y, w, h)
        self.tex = tex
        if cfg.get('kind') == 'strip':
            f2 = cfg['strip']
            self.strip = load(os.path.join(MACHINE, f2[8:]) if f2.startswith('machine:') else os.path.join(LIB, f2))
            self.face_top = int(cfg.get('face_top', 0))
        vals = sorted(sum(tex.px(x, y)[:3]) for y in range(tex.h) for x in range(tex.w))
        self.q = [vals[int(len(vals) * f)] for f in (0.12, 0.45, 0.85)]
        self.ramp = [tuple(c) for c in cfg['ramp']]
        c = lambda k, d: tuple(cfg.get(k, d))
        self.OUT, self.LIGHT, self.DARK = c('outline', (62, 56, 52)), c('light', self.ramp[3]), c('dark', self.ramp[0])
        self.WALK, self.WALKD, self.FOOT = c('walk', self.ramp[2]), c('walkd', self.ramp[1]), c('foot', (52, 60, 36))

    def tone(self, X, Y):
        if self.cfg.get('vary'):                      # style "vary": break the texture's repeat (every other tile mirrored, rows offset)
            n = X // self.tex.w
            X = (self.tex.w - 1 - X % self.tex.w) if n % 2 else X
            Y = Y + (n * 23) % self.tex.h
        if self.cfg.get('raw'):                       # style "raw": the texture's own colours (a Retro Diffusion rock face), not the 4-tone ramp
            return tuple(self.tex.px(X % self.tex.w, Y % self.tex.h)[:3])
        s = sum(self.tex.px(X % self.tex.w, Y % self.tex.h)[:3])
        return self.ramp[sum(s > t for t in self.q)]


def _shade(c, f):
    return tuple(max(0, min(255, int(v * f))) for v in c)


def _hv(*a):
    v = 2166136261
    for x in a: v = ((v ^ (x & 0xffffffff)) * 16777619) & 0xffffffff
    return v


def _rough_cliff(style, put, u, X, top, ft, H):
    """A rock face, not a wall band (style "rough": true): an uneven lit rim, a face whose height varies along the cliff, facets and
    cracks, a ragged ledge or two with a shrub here and there, boulders at the foot, grass at the foot. Everything is a function of
    the world column X, so neighbouring tiles join."""
    fh = int(style.cfg.get('rows', 1)) * T
    ph = _hv(int(style.cfg.get('seed', 7)))
    rim = round(2.2 * math.sin(X / 5.3 + ph % 7) + 1.4 * math.sin(X / 2.3 + ph % 5))
    h = fh - 3 - round(5 + 5 * math.sin(X / 9.7 + ph % 11) + 2 * math.sin(X / 3.1))     # the face's height in this column
    t = ft + rim                                     # the rim's row in this column
    grass = style.FOOT
    put(u, t - 3, _shade(grass, 1.25)); put(u, t - 2, _shade(grass, 1.05) if _hv(X, 3) % 3 else _shade(grass, 1.4))
    put(u, t - 1, style.LIGHT)
    ledges = [round(h * 0.42 + 3 * math.sin(X / 6.1 + 1)), round(h * 0.75 + 2 * math.sin(X / 4.3 + 2))] if h > 30 else []
    for d in range(h):
        Y = top + t + d
        f = 1.08 - 0.32 * d / max(1, h)
        f *= 0.9 + 0.2 * (((X + Y // 2) % 9) / 8)    # facets
        if _hv(X, Y // 7) % 11 == 0 or _hv(X // 2, Y // 13) % 23 == 0: f *= 0.62     # cracks
        col = _shade(style.tone(X, Y), f)
        for L in ledges:
            if d == L: col = _shade(style.ramp[3], 1.1)
            elif d == L + 1: col = _shade(style.DARK, 0.9)
            elif L - 4 <= d < L and _hv(X // 5, L) % 6 == 0 and _hv(X, d) % 3:   # a shrub on the ledge
                col = _shade(grass, 1.0 + 0.25 * (_hv(X, d, 1) % 3) / 2)
        put(u, t + d, col)
    put(u, t + h, style.DARK)
    bh = 4 + _hv(X // 6, 2) % 3 if _hv(X // 6, 1) % 3 == 0 else 0                 # a boulder at the foot
    for d in range(1, 4): put(u, t + h + d, _shade(grass, 0.75 + 0.1 * d))
    if bh:
        c = (X // 6) * 6 + 3
        r = abs(X - c)
        for d in range(bh):
            if r <= 3 - (d == 0) - (d == bh - 1):
                put(u, t + h + 3 - d, style.OUT if d == bh - 1 or r == 3 else _shade(style.ramp[2], 1.0 - 0.06 * d))


def compose(style, x, y, hl, hr, up, o, b, vertical, outer=0):
    """The piece of cell (x, y): 16 x (o + b) * 16, its top on world row y - o."""
    H = (o + b) * T
    im = Img(T, H)
    top = (y - o) * T
    kind = style.cfg.get('kind', 'wall')

    def put(u, cy, col):
        if 0 <= cy < H: im.buf[(cy * T + u) * 4:(cy * T + u) * 4 + 4] = bytes((*col, 255))

    for u in range(T):
        X = x * T + u
        if vertical:                                  # a north-south run seen from above
            for cy in range(H):
                Y = top + cy
                if kind == 'cliff':
                    if 3 <= u <= 12:
                        col = style.LIGHT if u == 3 else style.DARK if u == 12 else _shade(style.tone(X, Y), 0.95)
                        put(u, cy, col)
                    continue
                mer = (Y % 8) < 5
                if style.cfg.get('kind') == 'strip' and style.cfg.get('v_from_strip'):
                    # a north-south run drawn from the same strip as the east-west runs: the strip's top rows (battlements, walkway)
                    # turned on their side, the battlements on the outer edge
                    v = u if outer <= 0 else 15 - u
                    sp = style.strip
                    if v == 15: col = style.OUT
                    else:
                        q = (Y % sp.w, v)
                        i = (q[1] * sp.w + q[0]) * 4
                        if sp.buf[i + 3] <= 127: continue
                        col = tuple(sp.buf[i:i + 3])
                    put(u, cy, col)
                    continue
                if 'face' in style.cfg and outer:      # a tall wall's north-south run: the walk from above, the face on the outer side
                    v = u if outer < 0 else 15 - u     # v counts from the outer edge
                    if v == 0: col = style.OUT
                    elif v <= 3: col = _shade(style.tone(X, Y), 0.72 + 0.06 * v)            # the outer face, in shade
                    elif v == 4: col = style.OUT if not mer else style.LIGHT
                    elif v <= 6: col = style.tone(X, Y) if mer else style.WALKD              # the outer parapet's merlons
                    elif v == 7: col = style.DARK
                    elif v <= 13:                       # flagstones, staggered, no ladder rungs
                        row = (Y + (4 if v > 10 else 0)) % 9
                        col = style.WALKD if row == 0 or v == 10 else style.WALK
                    elif v == 14: col = style.LIGHT
                    else: col = style.OUT
                    put(u, cy, col)
                    continue
                if u in (0, 15): col = style.OUT
                elif u in (1, 2, 3, 12, 13, 14): col = (style.LIGHT if u in (1, 12) else style.tone(X, Y)) if mer else style.DARK
                elif u in (4, 11): col = style.DARK
                else: col = style.WALKD if Y % 8 == 7 else style.WALK
                put(u, cy, col)
            continue
        hc = hl + (hr - hl) * u / (T - 1)
        ft = round((o + hc) * T)                       # the face's top row in this column
        if kind == 'strip':                            # style kind "strip": a painted wall strip (a set piece cut to tile end to end),
            strip = style.strip                        # each column drawn whole, its face-top row on this column's line
            sx = X % strip.w
            for r in range(strip.h):
                if strip.buf[(r * strip.w + sx) * 4 + 3] > 127:
                    put(u, ft - style.face_top + r, tuple(strip.buf[(r * strip.w + sx) * 4:(r * strip.w + sx) * 4 + 3]))
            continue
        if kind == 'cliff' and style.cfg.get('rough'):
            _rough_cliff(style, put, u, X, top, ft, H)
            continue
        if kind == 'cliff':
            fh = int(style.cfg.get('rows', 1)) * T     # a tall cliff: its face runs down rows tiles (style "rows")
            put(u, ft - 3, _shade(style.FOOT, 1.35)); put(u, ft - 2, style.LIGHT); put(u, ft - 1, style.ramp[3])   # the lit rim
            for d in range(fh - 3):
                Y = top + ft + d
                f = 1.06 - 0.3 * d / fh                # lit at the top, shaded toward the foot
                if (X * 7 + (Y // 11) * 5) % 13 == 0: f *= 0.7      # cracks
                if fh > T and d % 20 == 12: f *= 1.22               # a ledge: a lit line ...
                elif fh > T and d % 20 == 13: f *= 0.72             # ... and its shadow
                put(u, ft + d, _shade(style.tone(X, Y), f))
            put(u, ft + fh - 3, style.DARK)
            put(u, ft + fh - 2, style.FOOT if (X * 5) % 7 else _shade(style.FOOT, 1.4))       # grass at the foot
            put(u, ft + fh - 1, _shade(style.FOOT, 0.85))
            if up:                                     # the cliff turns north: a rock band up to the cell above's middle
                for cy in range(0, ft - 2):
                    if 3 <= u <= 12: put(u, cy, style.LIGHT if u == 3 else style.DARK if u == 12 else style.tone(X, top + cy))
            continue
        if up:
            for cy in range(0, ft - 7):
                mer = ((top + cy) % 8) < 5
                if u in (0, 15): col = style.OUT
                elif u in (1, 2, 3, 12, 13, 14): col = (style.LIGHT if u in (1, 12) else style.tone(X, top + cy)) if mer else style.DARK
                elif u in (4, 11): col = style.DARK
                else: col = style.WALKD if (top + cy) % 8 == 7 else style.WALK
                put(u, cy, col)
        else:
            wk = int(style.cfg.get('walk_px', 5))          # style "walk_px": the wall-walk's depth in px (default 5); "face": the face's height
            P = -7 - wk
            put(u, ft + P - 4, style.OUT); put(u, ft + P - 3, style.LIGHT); put(u, ft + P - 2, style.tone(X, top + ft + P - 2)); put(u, ft + P - 1, style.DARK)
            for d in range(P, -7): put(u, ft + d, style.WALKD if (X % 8 == 7 and wk <= 5) or d == -8 or (wk > 5 and (d - P) % 8 == 7) else style.WALK)
        m = X % 8
        for d in range(-7, -2):                        # the front parapet's merlons
            if m >= 5: put(u, ft + d, style.WALKD if d < -3 else style.OUT)
            elif d == -7 or m in (0, 4): put(u, ft + d, style.OUT)
            else: put(u, ft + d, style.LIGHT if d == -6 else style.tone(X, top + ft + d))
        put(u, ft - 2, style.LIGHT); put(u, ft - 1, style.DARK)
        fc = int(style.cfg.get('face', 14))
        for d in range(fc):
            col = style.tone(X, top + ft + d)
            if 'face' in style.cfg: col = _shade(col, 1.06 - 0.3 * d / fc)       # a tall face darkens toward its foot
            put(u, ft + d, col)
        put(u, ft + fc, style.DARK); put(u, ft + fc + 1, style.OUT)
    return im


def apply(build):
    """Lay the plan's curves: mark their cells solid on the grid, add one object per cell to the plan (in memory), and register the
    composed pieces in the run's chosen.json. Returns a list of report lines."""
    plan, g, reg = build.plan, build.grid, build.reg
    specs = plan.get('curves') or []
    if not specs: return []
    styles = {k: Style(v) for k, v in reg.get('curves', {}).items()}
    sizes = build.sizes
    blocked = set()                                   # planned objects' bases (towers, keep) and their bottom rows (gatehouses)
    for o in plan.get('objects', []):
        s = sizes.get(o.get('kind'))
        if not s: continue
        ax, ay = int(o['x']), int(o['y'])
        for yy in range(ay - max(s['base_h'], 1) + 1, ay + 1):
            for xx in range(ax, ax + s['w']): blocked.add((xx, yy))
    rows = [list(r) for r in g.rows]
    d = os.path.join(build.run, 'pieces', 'curves')
    os.makedirs(d, exist_ok=True)
    notes, objs = [], []
    laid_cells = set()                                # cells already holding a curve piece's base (an earlier curve)
    for ci, spec in enumerate(specs):
        st = styles.get(spec.get('style', 'wall'))
        if st is None:
            notes.append(f'curve {ci}: style "{spec.get("style")}" is not in the region\'s curves; left out'); continue
        cells, closed = trace(spec)
        gaps = [tuple(b) for b in spec.get('gaps', [])]
        ingap = lambda c: any(x0 <= c[0] <= x1 and y0 <= c[1] <= y1 for x0, y0, x1, y1 in gaps)
        keep = [g.inside(*c) and not ingap(c) for c in cells]
        n = len(cells)
        pathset = {c for c, k in zip(cells, keep) if k}
        laid = 0
        # spec "towers" (optional): [{"angle": deg} or {"cell": [x, y]}, "body": png (run folder or library), "name": ...]: a tower
        # piece is composed from the wall's own pieces of three consecutive cells (the stubs, so walk and face heights match the
        # runs on either side) with the tower's body over the middle one; the runs then attach to its stubs
        groups, ingroup = [], {}
        for t in spec.get('towers', []):
            if 'cell' in t: want_c = tuple(t['cell'])
            else:
                cx, cy, rx, ry = spec['ellipse']
                want_c = (cx + rx * math.cos(math.radians(t['angle'])) - 0.5, cy + ry * math.sin(math.radians(t['angle'])) - 0.5)
            ks = [i for i in range(n) if keep[i]]
            if not ks: break
            i0 = min(ks, key=lambda i: (cells[i][0] - want_c[0]) ** 2 + (cells[i][1] - want_c[1]) ** 2)
            idx = [j % n for j in (i0 - 1, i0, i0 + 1)]
            if any(not keep[j] or j in ingroup for j in idx): continue
            for j in idx: ingroup[j] = len(groups)
            groups.append({'spec': t, 'centre': cells[i0], 'parts': []})
        for i, (x, y) in enumerate(cells):
            if not keep[i]: continue
            nb = []
            for j in ((i - 1) % n if closed or i > 0 else None, (i + 1) % n if closed or i < n - 1 else None):
                if j is not None and keep[j]: nb.append(cells[j])
            if spec.get('solid', True) and rows[y][x] not in 'DW': rows[y][x] = 'T'
            if (x, y) in blocked or (x, y) in laid_cells: continue
            L = next((c for c in nb if c[0] == x - 1), None)
            R = next((c for c in nb if c[0] == x + 1), None)
            up = any(c == (x, y - 1) for c in nb) or (L is not None and L[1] < y and R is not None and R[1] < y)
            vertical = L is None and R is None
            tall = int(st.cfg.get('rows', 1))
            if st.cfg.get('kind') == 'cliff' and tall > 1: vertical = False    # a tall cliff shows its face on north-south runs too
            hl = (L[1] - y) / 2 if L else 0.0
            hr = (R[1] - y) / 2 if R else 0.0
            if spec.get('north_up') and 'ellipse' in spec and y < spec['ellipse'][1] and st.cfg.get('kind') == 'cliff':
                # a plateau's north rim (curve option "north_up"): the face rises above the rim, outside, instead of hanging over
                # the plateau (seen from the south, the rock behind the north edge climbs to the land beyond)
                up_rows = 1
                while up_rows < tall and y - up_rows >= 0 and (x, y - up_rows) not in pathset and (x, y - up_rows) not in blocked \
                        and (x, y - up_rows) not in laid_cells and rows[y - up_rows][x] == 'T':
                    up_rows += 1
                im = compose(st, x, y - up_rows + 1, 0.2, 0.2, False, 0, up_rows, False)
                name = f'curve{ci}-{x}-{y}'
                path = os.path.join(d, name + '.png')
                save(im, path)
                build.pieces.chosen['obj:' + name] = {'src': os.path.relpath(path, build.run), 'origin': 'composed', 'id': name, 'k': 1,
                                                      'note': f'curves.py, style {spec.get("style")}, north rim, face {up_rows} rows up'}
                objs.append({'kind': f'curve-o0b{up_rows}', 'x': x, 'y': y, 'name': name})
                laid_cells.update((x, y - k) for k in range(up_rows))
                laid += 1
                continue
            o = 0 if vertical else (2 if min(hl, hr) < 0 else 1)
            want = 1 if vertical else tall + (1 if max(hl, hr) > 0 else 0)
            if st.cfg.get('kind') == 'strip' and not vertical:          # a painted strip: rows from its height above and below the face top
                o = math.ceil((st.face_top + max(0.0, -min(hl, hr)) * T) / T)
                want = math.ceil((st.strip.h - st.face_top + max(0.0, max(hl, hr)) * T) / T)
            if st.cfg.get('kind', 'wall') == 'wall' and 'face' in st.cfg and not vertical:     # a tall, thick wall: rows from its walk and face
                above = int(st.cfg.get('walk_px', 5)) + 11 + max(0.0, -min(hl, hr)) * T
                o = math.ceil(above / T)
                want = math.ceil((int(st.cfg['face']) + 2 + max(0.0, max(hl, hr)) * T) / T)
            b = 1                                      # the face runs down over free cells only (not another path cell or base)
            while b < want and y + b < g.H and (x, y + b) not in pathset and (x, y + b) not in blocked and (x, y + b) not in laid_cells \
                    and (x, y + b) not in g.road and rows[y + b][x] not in 'DW':
                b += 1
            for k in range(1, b):
                if spec.get('solid', True) and rows[y + k][x] in '.G': rows[y + k][x] = 'T'
            outer = 0
            if vertical and 'ellipse' in spec: outer = -1 if x + 0.5 < spec['ellipse'][0] else 1
            im = compose(st, x, y, hl, hr, up and not vertical, o, b, vertical, outer)
            if i in ingroup:                           # a tower's stub: kept for its composed piece
                groups[ingroup[i]]['parts'].append((x, y, o, b, im, vertical))
                laid_cells.update((x, y + k) for k in range(b))
                continue
            name = f'curve{ci}-{x}-{y}'
            path = os.path.join(d, name + '.png')
            save(im, path)
            build.pieces.chosen['obj:' + name] = {'src': os.path.relpath(path, build.run), 'origin': 'composed', 'id': name, 'k': 1,
                                                  'note': f'curves.py, style {spec.get("style", "wall")}, edges {hl:+.1f}/{hr:+.1f}'}
            objs.append({'kind': f'curve-o{o}b{b}', 'x': x, 'y': y + b - 1, 'name': name})
            laid_cells.update((x, y + k) for k in range(b))
            laid += 1
        for gi, grp in enumerate(groups):
            if not grp['parts']: continue
            t = grp['spec']
            bp = t['body']
            body = load(bp if os.path.isabs(bp) else os.path.join(build.run, bp) if os.path.exists(os.path.join(build.run, bp)) else os.path.join(LIB, bp))
            cxc, cyc = grp['centre']
            cpart = next((p for p in grp['parts'] if (p[0], p[1]) == (cxc, cyc)), grp['parts'][0])
            foot = cyc * T + (int(st.cfg.get('face', 14)) + 2 if not cpart[5] else T) + int(t.get('drop', 2))
            bx, by = cxc * T + T // 2 - body.w // 2, foot - body.h
            rects = [(px * T, (py - po) * T, T, (po + pb) * T) for px, py, po, pb, _, _ in grp['parts']] + [(bx, by, body.w, body.h)]
            x0 = min(r[0] for r in rects) // T; x1 = (max(r[0] + r[2] for r in rects) + T - 1) // T
            y0 = min(r[1] for r in rects) // T; y1 = (max(r[1] + r[3] for r in rects) + T - 1) // T
            y0 = max(y0, 0)
            cw, chh = x1 - x0, y1 - y0
            can = Img(cw * T, chh * T)
            def paste(src, ox, oy):
                for yy in range(src.h):
                    Y = oy + yy
                    if not 0 <= Y < can.h: continue
                    for xx in range(src.w):
                        X = ox + xx
                        if not 0 <= X < can.w: continue
                        a_ = src.buf[(yy * src.w + xx) * 4 + 3]
                        if a_ > 127: can.buf[(Y * can.w + X) * 4:(Y * can.w + X) * 4 + 4] = src.buf[(yy * src.w + xx) * 4:(yy * src.w + xx) * 4 + 4]
            for px, py, po, pb, im, _ in sorted(grp['parts'], key=lambda p: p[1] + p[3]):
                paste(im, px * T - x0 * T, (py - po) * T - y0 * T)
            paste(body, bx - x0 * T, by - y0 * T)
            kname = f'curve-tower-w{cw}h{chh}'
            if kname not in build.sizes:               # in memory only: a base-0 piece over Rowan, its cells made solid by the wall
                build.sizes[kname] = {'tier': 'landmark', 'w': cw, 'h': chh, 'base_h': 0, 'over_rows': chh}
            build.reg.setdefault('stand_on', {})[kname] = ['solid', 'floor', 'tall']
            name = t.get('name') or f'curve{ci}-tower{gi}'
            path = os.path.join(d, name + '.png')
            save(can, path)
            build.pieces.chosen['obj:' + name] = {'src': os.path.relpath(path, build.run), 'origin': 'composed', 'id': name, 'k': 1,
                                                  'note': f'curves.py tower: body {os.path.basename(bp)} over the wall stubs of {len(grp["parts"])} cells'}
            objs.append({'kind': kname, 'x': x0, 'y': y1 - 1, 'name': name})
            laid += 1
        notes.append(f'curve {ci} ({spec.get("style", "wall")}, {"closed" if closed else "open"}): {n} cells traced, {laid} pieces laid, {len(groups)} towers')
    build.pieces.save()
    g.rows = [''.join(r) for r in rows]
    plan['objects'] = list(plan.get('objects', [])) + objs
    return notes
