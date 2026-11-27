"""ground.py: the ground layer of a map, from a region's tilesets, by dual-grid autotiling (DESIGN.md stage 4).

Reads: the region's tilesets (art/library/tiles/*.png, Retro Diffusion grass-to-X sets of 4 x 5 tiles of 16 px) and their layout contract
(regions/<r>.json "layout"); the walk grid and the plan's road cells. Writes nothing itself: build_ground() returns a W*16 x H*16 Img.

Taken from Brindlemere v16 (localAI docs/designs/map-redesign/topdown/compose_v16.py): each drawn tile sits on a cell corner and is
chosen from the four cells around that corner, so every transition falls on a cell edge of the walk grid. Ground types are laid over
the grass in the region's order (later wins its corners). Colours are shifted per ground type by the region's palette entries.
"""
import colorsys, os

from catalogue import LIB, MACHINE, T
from pix import load, Img

QUAD_BITS = (1, 2, 4, 8)          # TL, TR, BL, BR


def shift(c, p):
    """One palette entry: h' = h_to + (h - h_from) * h_keep, s' = s * s, v' = v * v (regions/<r>.json palette)."""
    r, g, b = (v / 255 for v in c[:3])
    h, s, v = colorsys.rgb_to_hsv(r, g, b)
    h = p.get('h_to', 0) + (h - p.get('h_from', 0)) * p.get('h_keep', 1)
    s, v = s * p.get('s', 1), v * p.get('v', 1)
    r, g, b = colorsys.hsv_to_rgb(h % 1, min(s, 1), min(v, 1))
    return (round(r * 255), round(g * 255), round(b * 255), c[3])


class Tileset:
    """A grass-to-X tileset. Learns which pixels are grass (the colours of its pure-grass tiles), recolours grass and X with the
    region palette, and files each tile under the corner pattern the layout contract gives it. check() measures the contract."""

    def __init__(self, name, spec, xkind, layout, palette):
        self.name, self.xkind, self.spec = name, xkind, spec
        f = spec['file']
        self.img = load(os.path.join(MACHINE, f[8:]) if f.startswith('machine:') else os.path.join(LIB, f))
        self.layout = {(c, r): b for c, r, b in layout}
        pure = [(c, r) for (c, r), b in self.layout.items() if b == 0]
        grass = set()
        for c, r in pure:
            t = self.img.crop(c * T, r * T, T, T)
            grass |= {t.px(x, y) for y in range(T) for x in range(T)}
        self.grass = grass
        self.tiles = {}
        cache = {}
        for (c, r), bits in self.layout.items():
            t = self.img.crop(c * T, r * T, T, T)
            mask = [t.px(x, y) not in grass for y in range(T) for x in range(T)]
            out = Img(T, T)
            for i in range(T * T):
                p = tuple(t.buf[i * 4:i * 4 + 4])
                kind = 'grass'
                if mask[i]:
                    kind = xkind
                    if xkind == 'water' and not (p[2] > p[0] and p[2] >= p[1]): kind = 'grass'   # the shore's green fringe
                key = (p, kind)
                if key not in cache: cache[key] = bytes(shift(p, palette[kind]))
                out.buf[i * 4:i * 4 + 4] = cache[key]
            self.tiles.setdefault(bits, []).append((out, mask, (c, r)))

    def check(self):
        """The layout contract (R12): the picture is 4 x 5 tiles of 16 px; every corner pattern 0..15 has a tile; and, where the
        set can be measured, each tile's quadrants (more than half X) give the bits the layout says. Returns a list of problems."""
        bad = []
        if (self.img.w, self.img.h) != (4 * T, 5 * T): bad.append(f'{self.name}: {self.img.w}x{self.img.h}, not 64x80')
        missing = [b for b in range(16) if b not in self.tiles]
        if missing: bad.append(f'{self.name}: no tile for corner patterns {missing}')
        if self.spec.get('measure', True):
            for (c, r), bits in self.layout.items():
                t = self.img.crop(c * T, r * T, T, T)
                got = 0
                for k, (qx, qy) in enumerate(((0, 0), (8, 0), (0, 8), (8, 8))):
                    n = sum(t.px(qx + x, qy + y) not in self.grass for y in range(8) for x in range(8))
                    if n > 32: got |= QUAD_BITS[k]
                if got != bits: bad.append(f'{self.name}: tile ({c},{r}) measures bits {got}, the contract says {bits}')
        return bad


def hsh(*a):
    v = 2166136261
    for x in a:
        v = ((v ^ (x & 0xffffffff)) * 16777619) & 0xffffffff
    return v


def load_tilesets(reg):
    sets = {}
    for xkind, spec in reg['tilesets'].items():
        sets[xkind] = Tileset(os.path.basename(spec['file'])[:-4], spec, xkind, reg['layout'], reg['palette'])
    return sets


# ---- the diagonal corner contract (regions/<r>.json ground.edges = "diagonal") ----
# A drawn tile spans from the centre of its top-left cell (0, 0) to the centre of its bottom-right cell (16, 16); its corner bits say
# which of the four cells are X. Marching squares with straight cuts: one corner in = the triangle within L1 distance 8 of it;
# two side by side = that half; two diagonal = a band joining them (the two other corners' triangles cut away); three = all but the
# missing corner's triangle. So a staircase of cells draws a straight 45-degree edge, and a straight run stays straight.
CORNERS = ((0, 0), (16, 0), (0, 16), (16, 16))     # TL, TR, BL, BR = bits 1, 2, 4, 8


def _near(px, py, c):
    return abs(px - c[0]) + abs(py - c[1]) < 8


def diag_inside(bits, px, py):
    ins = [k for k in range(4) if bits >> k & 1]
    out = [k for k in range(4) if not bits >> k & 1]
    if len(ins) == 0: return False
    if len(ins) == 4: return True
    if len(ins) == 1: return _near(px, py, CORNERS[ins[0]])
    if len(ins) == 3: return not _near(px, py, CORNERS[out[0]])
    if bits in (9, 6): return not any(_near(px, py, CORNERS[k]) for k in out)
    return {3: py < 8, 12: py > 8, 5: px < 8, 10: px > 8}[bits]


DIAG = {b: [diag_inside(b, x + .5, y + .5) for y in range(T) for x in range(T)] for b in range(16)}


def edge_colour(ts):
    """The colour a tileset draws on X's side of a grass edge: the commonest recoloured X pixel next to grass in its transition
    tiles, ignoring pixels that came out grass-coloured (the pond's green fringe)."""
    from collections import Counter
    grassy = {tuple(t.buf[i * 4:i * 4 + 4]) for t, _, _ in ts.tiles[0] for i in range(T * T)}
    cnt = Counter()
    for bits, lst in ts.tiles.items():
        if bits in (0, 15): continue
        for t, mask, _ in lst:
            for y in range(T):
                for x in range(T):
                    i = y * T + x
                    if not mask[i]: continue
                    if any(0 <= x + dx < T and 0 <= y + dy < T and not mask[(y + dy) * T + x + dx]
                           for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                        c = tuple(t.buf[i * 4:i * 4 + 4])
                        if c not in grassy: cnt[c] += 1
    return cnt.most_common(1)[0][0] if cnt else None


def face_cells(grid, rows):
    """Interiors (region ground.face): the cells of a wall seen from the front. Above every floor cell (walkable, or a road cell:
    floor under furniture) the solid, non-road cells straight up, at most `rows` of them, are wall face. Returns {(x, y): (x,
    y_floor)} where y_floor is the floor row the face stands on. Side and front walls have no floor below them and stay wall tops."""
    out = {}
    skip = getattr(grid, 'no_face', ())     # opt-in (plan.json "no_face"): these cells stay wall tops
    for x in range(grid.W):
        for y in range(1, grid.H):
            floor = grid.rows[y][x] in '.GD' or (x, y) in grid.road
            if not floor: continue
            yy = y - 1
            while yy >= 0 and y - yy <= rows and grid.rows[yy][x] == 'T' and (x, yy) not in grid.road:
                if (x, yy) not in skip: out[(x, yy)] = (x, y)
                yy -= 1
    return out


def face_texture(reg):
    f = reg['ground']['face']['file']
    return load(os.path.join(MACHINE, f[8:]) if f.startswith('machine:') else os.path.join(LIB, f))


def draw_face(g, grid, reg):
    """Draw the region's wall-face strip (ground.face: {"file", "rows"}: a picture rows*16 px tall, repeated left to right) on
    the face cells, its bottom edge on the floor's top edge."""
    fc = reg['ground']['face']
    tex = face_texture(reg)
    rows = fc.get('rows', 2)
    cells = face_cells(grid, rows)
    PW = grid.W * T
    for (x, y), (_, yf) in cells.items():
        for Y in range(y * T, (y + 1) * T):
            ty = tex.h - (yf * T - Y)
            if not 0 <= ty < tex.h: continue
            for X in range(x * T, (x + 1) * T):
                s = (ty * tex.w + X % tex.w) * 4
                if tex.buf[s + 3] == 0: continue
                d = (Y * PW + X) * 4
                g.buf[d:d + 3] = tex.buf[s:s + 3]
    return cells


def build_ground(grid, reg, sets, field_cells=(), extra=None):
    """The W*16 x H*16 ground picture. A cell's ground type: road (the plan's roads), field (the plan's fields, on walkable cells),
    or the region's type for its symbol. Kinds whose edge mode is "tileset" use the tileset's own corner tiles; kinds whose mode is
    "diagonal" (roads, ponds) are cut by the diagonal corner contract above, filled with the tileset's full tiles and outlined with
    its edge colour, one pixel, crisp."""
    W, H = grid.W, grid.H
    PW, PH = W * T, H * T
    cells = reg['ground']['cells']
    road_kind = reg['ground']['road']
    field_kind = reg['ground'].get('field')
    modes = reg['ground'].get('edges', {})
    fields = set(field_cells)

    extra = extra or {}       # plan.json "grounds": {cell: tileset kind} (e.g. a cliff ring round a hill town); water stays water

    def gtype(x, y):
        x, y = min(max(x, 0), W - 1), min(max(y, 0), H - 1)
        if (x, y) in extra and grid.rows[y][x] != 'W' and extra[(x, y)] in sets: return extra[(x, y)]
        if (x, y) in grid.road and grid.rows[y][x] not in 'WG': return road_kind
        # ground.field_on_solid (optional, default off): solid cells inside a field get the field too (props standing in a paved
        # market square sit on cobbles, not on a square of grass)
        if field_kind and (x, y) in fields and grid.rows[y][x] in ('.GT' if reg['ground'].get('field_on_solid') else '.G'): return field_kind
        return cells.get(grid.rows[y][x], 'grass')

    base = sets[road_kind].tiles[0] if road_kind in sets else next(iter(sets.values())).tiles[0]
    g = Img(PW, PH)
    texk = [k for k in reg['ground']['order'] if k in sets and sets[k].spec.get('x_texture')]
    lab = bytearray(PW * PH) if texk or next(iter(sets.values())).spec.get('plain_texture') else None   # 0 plain, 1+i texk[i], 255 other
    diag = {k: bytearray(PW * PH) for k in reg['ground']['order'] if modes.get(k) == 'diagonal' and k in sets}
    tex = {k: bytearray(PW * PH * 4) for k in diag}
    for j in range(H + 1):
        for i in range(W + 1):
            corners = [gtype(i - 1, j - 1), gtype(i, j - 1), gtype(i - 1, j), gtype(i, j)]
            tile = bytearray(base[hsh(i, j) % len(base)][0].buf)
            tlab = bytearray(T * T) if lab is not None else None
            ox, oy = i * T - 8, j * T - 8
            for kind in reg['ground']['order']:
                if kind not in sets: continue
                bits = sum(1 << k for k, c in enumerate(corners) if c == kind)
                if not bits: continue
                if kind in diag:
                    full = sets[kind].tiles[15]
                    t = full[hsh(i, j, 15, 7) % len(full)][0]
                    m = DIAG[bits]
                    for y in range(T):
                        Y = oy + y
                        if not 0 <= Y < PH: continue
                        for x in range(T):
                            X = ox + x
                            if 0 <= X < PW and m[y * T + x]:
                                diag[kind][Y * PW + X] = 1
                                tex[kind][(Y * PW + X) * 4:(Y * PW + X) * 4 + 4] = t.buf[(y * T + x) * 4:(y * T + x) * 4 + 4]
                    continue
                if kind == 'water' and reg['ground'].get('stream_fix') and bits in (6, 9): bits = {9: 13, 6: 14}[bits]
                cand = sets[kind].tiles[bits]
                t, mask, _ = cand[hsh(i, j, bits, 7) % len(cand)]
                for p in range(T * T):
                    if bits == 15 or mask[p]:
                        tile[p * 4:p * 4 + 4] = t.buf[p * 4:p * 4 + 4]
                        if tlab is not None: tlab[p] = texk.index(kind) + 1 if kind in texk else 255    # 255: drawn, no texture
            for y in range(T):
                Y = oy + y
                if not 0 <= Y < PH: continue
                x0, x1 = max(0, -ox), min(T, PW - ox)
                if x0 >= x1: continue
                d = (Y * PW + ox + x0) * 4
                g.buf[d:d + (x1 - x0) * 4] = tile[(y * T + x0) * 4:(y * T + x1) * 4]
                if lab is not None: lab[Y * PW + ox + x0:Y * PW + ox + x1] = tlab[y * T + x0:y * T + x1]
    for kind in reg['ground']['order']:        # the diagonal kinds over the rest, in the region's order
        if kind not in diag: continue
        m, tx = diag[kind], tex[kind]
        ec = edge_colour(sets[kind])
        pattern = sets[kind].spec.get('pattern')
        for Y in range(PH):
            for X in range(PW):
                i = Y * PW + X
                if not m[i]: continue
                edge = any(0 <= X + dx < PW and 0 <= Y + dy < PH and not m[(Y + dy) * PW + X + dx]
                           for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
                c = bytes(ec) if (edge and ec) else tx[i * 4:i * 4 + 4]
                if pattern == 'rows' and not edge:        # rows of stalks: a shadow line every 4 px, light ears on the row tops
                    f = 0.72 if Y % 4 == 3 else (1.18 if Y % 4 == 0 and (X + (Y // 4) * 2) % 3 == 0 else 1.0)
                    if f != 1.0: c = bytes([min(255, int(c[0] * f)), min(255, int(c[1] * f)), min(255, int(c[2] * f)), c[3]])
                g.buf[i * 4:i * 4 + 4] = c
                if lab is not None: lab[i] = 255
    if lab is not None: apply_textures(g, lab, texk, sets, reg)
    if reg['ground'].get('face'): draw_face(g, grid, reg)
    if reg['ground'].get('variation'): vary(g, grid, reg['ground']['variation'], gtype)
    return g


def vary(g, grid, cfg, gtype):
    """Region ground.variation (optional): {"<ground type>": {"amp": brightness swing, "scale": tiles per swing, "moss": [r, g, b],
    "moss_share": 0..1, "scree": share of single light/dark specks}}: gentle low-frequency light and shade over a ground type, moss
    patches and scree specks, so a large field of one tileset does not read flat. Every pixel stays one colour (no blur)."""
    import math
    W, H = grid.W, grid.H
    PW = W * T
    kinds = {(x, y): gtype(x, y) for y in range(H) for x in range(W)}
    for Y in range(H * T):
        for X in range(PW):
            c = cfg.get(kinds[(X // T, Y // T)])
            if not c: continue
            sc = c.get('scale', 3) * T
            n = math.sin(X / sc * 1.7 + 1.3) * math.sin(Y / sc * 1.3 + 0.7) + 0.5 * math.sin((X + Y) / sc * 0.9)
            f = 1 + c.get('amp', 0.08) * n
            i = (Y * PW + X) * 4
            col = [g.buf[i], g.buf[i + 1], g.buf[i + 2]]
            h = hsh(X, Y, 5) % 1000
            if c.get('moss') and n > 1.0 - 2 * c.get('moss_share', 0) and h % 3:
                col = [(a * 2 + b) // 3 for a, b in zip(col, c['moss'])]
            if h < c.get('scree', 0) * 500: f *= 1.25
            elif h < c.get('scree', 0) * 1000: f *= 0.72
            g.buf[i:i + 3] = bytes(max(0, min(255, int(v * f))) for v in col)


def _texture(f):
    return load(os.path.join(MACHINE, f[8:]) if f.startswith('machine:') else os.path.join(LIB, f))


def apply_textures(g, lab, texk, sets, reg):
    """Opt-in (a tileset spec's "x_texture" / the first tileset's "plain_texture": a picture file, repeated and world-aligned):
    the pixels the tilesets drew as that kind's X side (or as the plain floor) are taken from the picture instead, recoloured
    by the kind's palette entry. The tileset still gives the shapes (its masks and corner tiles); the texture gives the surface,
    for a set whose own inner side came out as noise (crypt-f1 r01, 25 Nov). Regions without these keys are unchanged."""
    PW = g.w
    first = next(iter(sets.values()))
    srcs = {0: (_texture(first.spec['plain_texture']), reg['palette'].get('grass', {})) if first.spec.get('plain_texture') else None}
    for n, k in enumerate(texk, 1): srcs[n] = (_texture(sets[k].spec['x_texture']), reg['palette'].get(k, {}))
    cache = {}
    for i in range(PW * g.h):
        src = srcs.get(lab[i])
        if not src: continue
        tex, pal = src
        X, Y = i % PW, i // PW
        s = ((Y % tex.h) * tex.w + X % tex.w) * 4
        c = tuple(tex.buf[s:s + 4])
        key = (c, lab[i])
        if key not in cache: cache[key] = bytes(shift((c[0], c[1], c[2], 255), pal))
        g.buf[i * 4:i * 4 + 4] = cache[key]
