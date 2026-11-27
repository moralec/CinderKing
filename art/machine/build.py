"""build.py: the script stages of the map machine (DESIGN.md stages 2 and 4-8): rules on the plan, ground, fill, assemble, checks,
and the hand-over files. Called by run.py build / fix.

Reads: <run>/run.json (written by run.py read), <run>/plan.json (written by the agent, the eyes), the walk grid named in run.json,
the size catalogue, the region file, the library, <run>/pieces/chosen.json.
Writes, all inside the run folder: result.png (W*16 x H*16), over.png (what draws above Rowan), paint-fragment.json (merge into the
game's data/paint.json), maps-rows.json (the map's grid rows in the game's MAPS format), side-by-side.png (painting | result),
grid-overlay.png (the result with the walk grid, 2x), report.md and report.json, placed.json (every object where it ended up),
check/side-by-side.png and check/ask.md (for the agent's look), and the pieces (see pieces.py).
"""
import json, os, subprocess, time

from catalogue import LIB, T, Grid, sizes as load_sizes, region as load_region, is_building, load_grid
from ground import load_tilesets, build_ground
from pieces import Pieces, base_opacity, is_small, fill_share, fill_kind, SMALL_FILL
from pix import Img, save, blit
from ground import hsh

WALK_COVER_MAX = 0.25      # a walkable cell more than this covered by a piece's base = something solid drawn over it (v16's test)
BASE_OPAQUE_MIN = 0.90     # the lost-wall check


def seg_dist(px, py, a, b):
    (ax, ay), (bx, by) = a, b
    dx, dy = bx - ax, by - ay
    L = dx * dx + dy * dy
    t = 0 if L == 0 else max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / L))
    return ((px - ax - t * dx) ** 2 + (py - ay - t * dy) ** 2) ** .5


def road_cells(grid, plan):
    """The plan's roads (polylines in cell units, brushed onto walkable cells only) and its extra road cells."""
    road = set()
    for r in plan.get('roads', []):
        pts, wdt = r['points'], r.get('width', 0.9)
        for y in range(grid.H):
            for x in range(grid.W):
                if grid.c(x, y) not in '.D': continue
                if any(seg_dist(x + .5, y + .5, pts[i], pts[i + 1]) <= wdt for i in range(len(pts) - 1)): road.add((x, y))
    for x, y in plan.get('road_cells', []): road.add((x, y))
    return road


class Build:
    def __init__(self, run, budget=None, log=print):
        self.run, self.log = run, log
        self.meta = json.load(open(os.path.join(run, 'run.json')))
        self.plan = json.load(open(os.path.join(run, 'plan.json')))
        self.sizes = load_sizes()
        # opt-in (27 Nov, Brindlemere v3): plan.json "kinds" adds or overrides size-catalogue kinds for this build only (set pieces
        # drawn at the 27 Nov scale that no catalogue kind fits); plans without "kinds" are untouched, sizes.json is never changed
        self.sizes.update(self.plan.get('kinds', {}))
        self.reg = load_region(self.meta['region'])
        if self.meta.get('grid'):
            g = load_grid(self.meta['grid'])
            self.grid = Grid(g['rows'], g.get('exits'))
        else:
            self.grid = Grid(self.plan['rows'], self.plan.get('exits'))
        W, H = self.meta['size']
        assert (self.grid.W, self.grid.H) == (W, H), f'grid is {self.grid.W}x{self.grid.H}, the run says {W}x{H}'
        self.grid.road = road_cells(self.grid, self.plan)
        self.grid.no_face = {tuple(c) for c in self.plan.get('no_face', [])}     # opt-in: cells the wall face skips (wall tops)
        self.budget = budget if budget is not None else self.meta.get('budget', 3.0)
        self.pieces = Pieces(run, self.reg, self.sizes, self.budget, self.meta.get('style'), log)
        self.report = {'rules': [], 'notes': []}
        self.objs = []
        self.arrival = None
        if self.meta.get('grid'):
            a = load_grid(self.meta['grid']).get('arrival')
            if a: self.arrival = (a['x'], a['y'])
        self.rows_given = list(self.grid.rows)
        if self.plan.get('curves'):           # walls and cliffs along a path (curves.py); plans without "curves" are untouched
            import curves
            self.report['curves'] = curves.apply(self)
        if self.plan.get('house_rows'):       # row houses along streets (rowhouses.py); plans without "house_rows" are untouched
            import rowhouses
            self.report['house_rows'] = rowhouses.apply(self)

    # ---------------- stage 2: rules on the plan ----------------
    def cells_checked(self, spec, ax, ay):
        bh = spec['base_h']
        if bh == 0: return [(x, ay) for x in range(ax, ax + spec['w'])]
        return [(x, y) for y in range(ay - bh + 1, ay + 1) for x in range(ax, ax + spec['w'])]

    def mask_cells(self, o, ax, ay):
        """A piece's walk mask (plan object "walk_mask": {"cells": [[dx, dy], ...], "doors": [[dx, dy], ...]}, footprint-relative: dx from
        the footprint's left column, dy from its top row; r19, 26 Nov 2026): cells inside the base that stay walkable (a castle's courtyard
        and gate passage) and door cells drawn inside the piece (not on its bottom row). The rules skip these cells, they are not taken,
        and the 'solid over walkable' check does not count the piece's pixels over them. Any landmark with a courtyard can use it."""
        m = o.get('walk_mask') or {}
        top = ay - o['spec']['h'] + 1
        return {(ax + dx, top + dy) for dx, dy in list(m.get('cells', [])) + list(m.get('doors', []))}

    def legal(self, kind, ax, ay, taken, filler=False, cov=None, skip=()):
        spec, g = self.sizes[kind], self.grid
        w, bh = spec['w'], spec['base_h']
        if filler:      # a filler may stand partly off the map's left, right or bottom edge (a forest runs on past the border)
            if ax + w <= 0 or ax >= g.W or ay - max(bh, 1) + 1 >= g.H or ay - max(bh, 1) + 1 < 0: return False
        elif ax < 0 or ax + w > g.W or ay >= g.H or ay - max(bh, 1) + 1 < 0: return False
        allowed = set(self.reg['stand_on'].get(kind, self.reg['stand_on']['default']))
        door = (ax + w // 2, ay) if is_building(spec) else None
        for c in self.cells_checked(spec, ax, ay):
            if not g.inside(*c) or c in skip: continue
            cls = g.classes(*c)
            if c == door and 'door' in cls: continue
            if 'door' in cls or 'exit' in cls: return False
            if bh == 0 and 'road' in cls: return False
            if not cls & allowed: return False
            if bh > 0 and c in taken:
                if not filler: return False
                if cov is not None and cov(*c) >= self.reg['fill']['bare_below']: return False
        return True

    def rules(self):
        g, rep = self.grid, self.report['rules']
        objs = []
        for i, o in enumerate(self.plan.get('objects', [])):
            if o.get('kind') not in self.sizes:
                rep.append(f'object {i} ({o.get("name", "")}): kind "{o.get("kind")}" is not in the size catalogue; left out')
                continue
            objs.append(dict(o, i=i, name=o.get('name') or f'{o["kind"]}-{i}', spec=self.sizes[o['kind']]))
        order = sorted(objs, key=lambda o: (not is_building(o['spec']), -o['spec']['w'] * o['spec']['h'], o['i']))
        taken, doors_used = set(), set()
        for o in order:
            spec, kind = o['spec'], o['kind']
            ax, ay = int(o['x']), int(o['y'])
            want = (ax, ay)
            o['door'] = None
            if is_building(spec):           # a door cell in the planned front row: put the building's front-centre on it
                for d in g.doors():
                    if d[1] == ay and ax <= d[0] < ax + spec['w'] and d not in doors_used:
                        want = (d[0] - spec['w'] // 2, ay)
                        o['door'] = d
                        break
            got = want if self.legal(kind, *want, taken, skip=self.mask_cells(o, *want)) else None
            if got is None:
                cands = []
                for r in range(1, 4):
                    for dy in range(-r, r + 1):
                        for dx in range(-r, r + 1):
                            if max(abs(dx), abs(dy)) == r: cands.append((abs(dx) + abs(dy), abs(dy), dx, dy))
                for _, _, dx, dy in sorted(cands):
                    if self.legal(kind, want[0] + dx, want[1] + dy, taken, skip=self.mask_cells(o, want[0] + dx, want[1] + dy)):
                        got = (want[0] + dx, want[1] + dy)
                        break
            if got is None:
                rep.append(f'{o["name"]} ({kind} {spec["w"]}x{spec["h"]}, base {spec["base_h"]}) at {ax},{ay}: no legal anchor within 3 '
                           f'cells (its base needs {", ".join(self.reg["stand_on"].get(kind, self.reg["stand_on"]["default"]))} cells, '
                           f'free of other bases, doors and exits); left out')
                o['dropped'] = True
                continue
            if got != (ax, ay):
                why = 'door alignment' if (o['door'] and got == want) else 'rule break at the planned anchor'
                rep.append(f'{o["name"]} ({kind}): moved {ax},{ay} -> {got[0]},{got[1]} ({why})')
            if o['door'] and got != want: o['door'] = None
            if o['door']: doors_used.add(o['door'])
            o['ax'], o['ay'] = got
            o['mask'] = self.mask_cells(o, *got)
            if o.get('walk_mask'):          # door cells drawn inside the piece (walk_mask "doors")
                top = got[1] - spec['h'] + 1
                o['mask_doors'] = [(got[0] + dx, top + dy) for dx, dy in o['walk_mask'].get('doors', [])
                                   if g.inside(got[0] + dx, top + dy) and 'door' in g.classes(got[0] + dx, top + dy)]
                doors_used.update(o['mask_doors'])
            if spec['base_h'] > 0: taken.update(set(self.cells_checked(spec, *got)) - o['mask'])
            o['filler'] = False
        self.taken_planned = set(taken)
        self.objs = [o for o in objs if not o.get('dropped')]
        for d in g.doors():
            if d not in doors_used: rep.append(f'door cell {d[0]},{d[1]}: no building\'s front-centre on it')
        for k, e in (g.exits or {}).items():
            if not (g.border(e['x'], e['y']) and g.walkable(e['x'], e['y'])):
                rep.append(f'exit {k} at {e["x"]},{e["y"]}: not a walkable edge cell')

    # ---------------- stage 2b: room fill (interiors; region "room_fill") ----------------
    def room_fill(self):
        """Small things on free floor next to the walls, so a room looks lived in (region room_fill: items, max). Each item is
        {kind, look, where: wall | near:<kind> | middle | open | face, max}. Never on a door or exit cell or next to it, never on the
        arrival cell, never on the shortest walk from the door to a piece the player must reach (room_fill.reach kinds and the
        plan's "reach" names), never directly in front of planned furniture, and only where every floor cell stays reachable.
        Items with a base make their cells solid on the walk grid (maps-rows.json then differs from the given grid, and the
        report says so); their cells are drawn as floor. An item whose kind and look the plan already has is skipped."""
        cfg = self.reg.get('room_fill')
        if not cfg or self.plan.get('room_fill') is False: return
        g, S = self.grid, self.sizes
        from ground import face_cells
        walk = lambda c: g.inside(*c) and g.rows[c[1]][c[0]] in '.GD'
        wall = lambda c: g.inside(*c) and g.rows[c[1]][c[0]] == 'T' and c not in g.road
        N4 = ((1, 0), (-1, 0), (0, 1), (0, -1))
        starts = [(e['x'], e['y']) for e in (g.exits or {}).values()] + [d for d in g.doors()]
        keep = set()
        m = cfg.get('door_margin', 1)
        for sx, sy in starts + ([self.arrival] if self.arrival else []):
            keep |= {(sx + i, sy + j) for i in range(-m, m + 1) for j in range(-m, m + 1)}

        def bfs(blocked=frozenset()):
            prev, q = {}, [c for c in starts if walk(c)]
            for c in q: prev[c] = None
            while q:
                nq = []
                for x, y in q:
                    for dx, dy in N4:
                        c = (x + dx, y + dy)
                        if c not in prev and walk(c) and c not in blocked: prev[c] = (x, y); nq.append(c)
                q = nq
            return prev
        reach_names = set(self.plan.get('reach', []))
        must = [o for o in self.objs if o['kind'] in cfg.get('reach', []) or o['name'] in reach_names]
        base = lambda o: self.cells_checked(o['spec'], o['ax'], o['ay'])
        fronts = lambda o: {(x + dx, y + dy) for x, y in base(o) for dx, dy in N4} - set(base(o))
        prev = bfs()
        path = set()
        for o in must:
            ends = [c for c in fronts(o) if c in prev]
            if not ends: self.report['rules'].append(f'room fill: {o["name"]} cannot be reached from the door'); continue
            c = min(ends, key=lambda c: (abs(c[0] - starts[0][0]) + abs(c[1] - starts[0][1])))
            while c is not None: path.add(c); c = prev[c]
        in_front = {(x, o['ay'] + 1) for o in self.objs if o['spec']['base_h'] > 0 for x in range(o['ax'], o['ax'] + o['spec']['w'])}
        faces = face_cells(g, self.reg['ground'].get('face', {}).get('rows', 2)) if self.reg['ground'].get('face') else {}
        # wall columns hidden by a planned picture (a cupboard, a hearth) or taken by a planned wall hanging
        hidden = set()
        for o in self.objs:
            sp = o['spec']
            for x in range(o['ax'], o['ax'] + sp['w']):
                for y in range(o['ay'] - sp['h'] + 1, o['ay'] + 1):
                    if (x, y) in faces: hidden.add(x)
        have = {}
        for o in self.objs: have[(o['kind'], o.get('look', ''))] = have.get((o['kind'], o.get('look', '')), 0) + 1
        placed, cap, n = [], cfg.get('max', 6), 0
        free = lambda c: walk(c) and c not in keep and c not in path and c not in self.taken_planned and g.rows[c[1]][c[0]] == '.'
        free_flat = lambda c: walk(c) and c not in keep and c not in self.taken_planned and g.rows[c[1]][c[0]] == '.' and c not in g.road
        cx = sum(x for x in range(g.W) for y in range(g.H) if walk((x, y))) / max(1, sum(walk((x, y)) for x in range(g.W) for y in range(g.H)))
        cy = sum(y for x in range(g.W) for y in range(g.H) if walk((x, y))) / max(1, sum(walk((x, y)) for x in range(g.W) for y in range(g.H)))
        for it in cfg.get('items', []):
            kind, look, where = it['kind'], it.get('look', ''), it.get('where', 'wall')
            if kind not in S: self.report['rules'].append(f'room fill: kind {kind} not in the catalogue'); continue
            sp = S[kind]
            want = it.get('max', 1) - have.get((kind, look), 0)
            for _ in range(max(0, want)):
                if n >= cap: break
                cands = []
                if where == 'face':
                    for (x, y), (_, yf) in faces.items():
                        if y != yf - 1: continue
                        cols = range(x, x + sp['w'])
                        if all((c, y) in faces and c not in hidden for c in cols): cands.append(((hsh(x, y, 3) % 997,), x, y))
                else:
                    for y in range(g.H):
                        for x in range(g.W):
                            cells = [(x + i, y - j) for i in range(sp['w']) for j in range(max(1, sp['h'] if sp['base_h'] == 0 else sp['base_h']))]
                            # a walk-on item (a rug, base_h 0) may lie on the walk paths; solid ones may not
                            ok_cell = free_flat if sp['base_h'] == 0 else free
                            if not all(ok_cell(c) for c in cells): continue
                            if sp['base_h'] > 0 and any(c in in_front for c in cells) and not where.startswith('near:'): continue
                            if where == 'middle':
                                if any(c in in_front for c in cells): continue
                                mx, my = x + sp['w'] / 2 - 0.5, y - sp['h'] / 2 + 0.5
                                cands.append(((abs(mx - cx) + abs(my - cy), hsh(x, y) % 97), x, y))
                            elif where == 'open':      # open floor (a table or bench in an inn): no wall beside it, a free ring round it
                                ring = {(c[0] + i, c[1] + j) for c in cells for i in (-1, 0, 1) for j in (-1, 0, 1)} - set(cells)
                                if any(wall(c) or c in self.taken_planned or c in keep for c in ring): continue
                                cands.append(((hsh(x, y, 5) % 997,), x, y))
                            elif where.startswith('near:'):
                                tk = where[5:]
                                tgt = [o for o in self.objs if o['kind'] == tk]
                                side = [(o['ax'] - 1, o['ay']) for o in tgt] + [(o['ax'] + o['spec']['w'], o['ay']) for o in tgt]
                                adj = {c for o in tgt for c in fronts(o)}
                                if (x, y) in side: cands.append(((0, hsh(x, y) % 97), x, y))
                                elif any(c in adj for c in cells): cands.append(((1, hsh(x, y) % 97), x, y))
                            else:
                                nw = sum(wall((c[0] + dx, c[1] + dy)) for c in cells for dx, dy in N4)
                                if nw: cands.append(((-min(nw, 2), hsh(x, y, len(kind)) % 997), x, y))
                ok = None
                for _, x, y in sorted(cands):
                    if where == 'face' or sp['base_h'] == 0:
                        ok = (x, y); break
                    cells = [(x + i, y - j) for i in range(sp['w']) for j in range(sp['base_h'])]
                    before = {c for c in bfs() if walk(c)}
                    after = bfs(frozenset(cells))
                    if (before - set(cells)) - set(after): continue          # a floor cell would be cut off
                    if any(not any(c in after for c in fronts(o)) for o in must): continue
                    ok = (x, y); break
                if not ok: break
                x, y = ok
                o = {'kind': kind, 'name': f'room-{kind}-{n}', 'spec': sp, 'ax': x, 'ay': y, 'door': None, 'filler': False,
                     'room': True, 'i': 5000 + n, 'look': look}
                if sp['base_h'] > 0 and where != 'face':
                    for c in self.cells_checked(sp, x, y):
                        r = g.rows[c[1]]; g.rows[c[1]] = r[:c[0]] + 'T' + r[c[0] + 1:]
                        g.road.add(c); self.taken_planned.add(c)
                    in_front |= {(c, y + 1) for c in range(x, x + sp['w'])}
                elif where == 'face':
                    hidden |= set(range(x, x + sp['w']))
                else:
                    self.taken_planned |= {(x + i, y - j) for i in range(sp['w']) for j in range(sp['h'])}
                self.objs.append(o)
                placed.append(f'{o["name"]} ({kind}{", " + look if look else ""}) at {x},{y} ({where})')
                n += 1
        self.report['room_fill'] = placed

    # ---------------- stage 3: pieces ----------------
    def choose_pieces(self):
        for o in self.objs:
            o['piece'] = self.pieces.for_object(o, o['i'])
            if o['piece'] is None: self.report['notes'].append(f'{o["name"]}: no piece, not drawn')
        self.objs = [o for o in self.objs if o.get('piece')]

    # ---------------- placement ----------------
    def place(self, o):
        spec, rec = o['spec'], o['piece']
        im = self.pieces.img(rec['src'])
        fx0, fx1 = o['ax'] * T, (o['ax'] + spec['w']) * T
        fy1 = (o['ay'] + 1) * T
        if o.get('door') and rec.get('door_dx') is not None:
            px = o['door'][0] * T + 8 - rec['door_dx']
            px = max(fx0, min(px, fx1 - im.w))
        else:
            px = fx0 + (spec['w'] * T - im.w) // 2
        o['px'], o['py'], o['pw'], o['ph'] = px, fy1 - im.h, im.w, im.h
        o['base_top'] = (o['ay'] - spec['base_h'] + 1) * T
        o['over_top'] = o['base_top'] - spec['over_rows'] * T
        o['im'] = im

    def masks(self):
        PW, PH = self.grid.W * T, self.grid.H * T
        allm, basem = bytearray(PW * PH), bytearray(PW * PH)
        for o in self.objs: self._stamp(o, allm, basem)
        return allm, basem

    def _stamp(self, o, allm, basem):
        PW, PH = self.grid.W * T, self.grid.H * T
        im = o['im']
        for y in range(im.h):
            Y = o['py'] + y
            if not 0 <= Y < PH: continue
            isbase = o['spec']['base_h'] > 0 and Y >= o['base_top']
            for x in range(im.w):
                X = o['px'] + x
                if 0 <= X < PW and im.buf[(y * im.w + x) * 4 + 3] > 127:
                    allm[Y * PW + X] = 1
                    if isbase and basem is not None and (X // T, Y // T) not in o.get('mask', ()): basem[Y * PW + X] = 1

    def cov(self, m, cx, cy):
        PW = self.grid.W * T
        return sum(sum(m[y * PW + cx * T:y * PW + cx * T + T]) for y in range(cy * T, cy * T + T)) / (T * T)

    # ---------------- stage 5: fill ----------------
    def fill(self):
        cfg, g = self.reg['fill'], self.grid
        thr = cfg['bare_below']
        solid = g.solid_cells()
        allm, _ = self.masks()
        options = {}
        vcfg = cfg.get('village')
        for kind in dict.fromkeys(cfg['edge'] + cfg['inner'] + (vcfg['kinds'] + vcfg.get('edge_of_plot', []) if vcfg else [])
                                  + [k for ks in cfg.get('areas', {}).values() for k in ks]):
            opts = self.pieces.lib_options(kind)
            if opts:
                options[kind] = [self.pieces.for_object({'kind': kind, 'name': f'filler-{kind}-{n}', 'piece': e['id']}, 0)
                                 for n, (e, _) in enumerate(opts)]
            else:
                r = self.pieces.generated(kind)
                options[kind] = [r] if r else []
        self.open = self.open_cells()
        self.trees = self.tree_cells() if vcfg else set()
        low = set(cfg.get('open_grass', {}).get('low', []))
        n_fill = 0
        used = {}
        covf = lambda x, y: self.cov(allm, x, y)
        PW = g.W * T
        unfillable = set()
        for p in range(cfg['passes']):
            unfillable = set()
            bare = [c for c in solid if covf(*c) < thr]
            if len(bare) <= cfg['target'] * len(solid): break
            placed = 0
            for (x, y) in sorted(bare, key=lambda c: (-c[1], c[0])):
                have = covf(x, y)
                if have >= thr: continue
                zone = 'edge' if min(x, y, g.W - 1 - x, g.H - 1 - y) < cfg['edge_band'] else 'inner'
                kinds = cfg[zone]
                area = next((k for k, boxes in self.plan.get('fill_areas', {}).items()
                             if any(x0 <= x <= x1 and y0 <= y <= y1 for x0, y0, x1, y1 in boxes)), None)
                if area is not None:      # plan "fill_areas" + region fill.areas (optional): e.g. gardens get garden beds
                    kinds = cfg.get('areas', {}).get(area, kinds)
                    dens = cfg.get('areas_density', {}).get(area, 1.0)    # optional: only this share of the area's cells (shrubs on ledges)
                    if dens < 1.0 and hsh(x, y, 77) % 1000 >= dens * 1000: kinds = []
                elif zone == 'inner' and vcfg and (x, y) not in self.trees:
                    # inside the village, away from the painting's trees: village filler, in an order that varies cell to cell;
                    # a cell beside a walkable one (a plot's edge) tries the low wall first
                    wt, cap = vcfg.get('weight', {}), vcfg.get('max', {})
                    ks = [k for k in vcfg['kinds'] if used.get(k, 0) < cap.get(k, 10 ** 6)]
                    # a weighted shuffle, the same every build: higher weight, earlier on average
                    kinds = sorted(ks, key=lambda k: -wt.get(k, 1) * ((hsh(x, y, len(k)) % 1000) + 1))
                    if any(g.walkable(x + i, y + j) for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                        kinds = vcfg.get('edge_of_plot', []) + kinds
                    kinds = kinds + vcfg.get('last', [])
                done = False
                for kind in kinds:
                    if not options.get(kind): continue
                    spec = self.sizes[kind]
                    rec = options[kind][(x * 31 + y * 17) % len(options[kind])]
                    im = self.pieces.img(rec['src'])
                    dens = sum(im.buf[i * 4 + 3] > 127 for i in range(im.w * im.h)) / (im.w * im.h)
                    best = None
                    for ay in range(y, y + spec['h']):
                        for ax in range(x - spec['w'] + 1, x + 1):
                            if not self.legal(kind, ax, ay, self.taken_planned, filler=True, cov=covf): continue
                            if kind not in low and any((cx, cy) in self.open for cx in range(ax, ax + spec['w'])
                                                       for cy in range(ay - spec['h'] + 1, ay + 1)): continue
                            px = ax * T + (spec['w'] * T - im.w) // 2
                            py = (ay + 1) * T - im.h
                            if self._hides_planned(px, py, im.w, im.h, (ay + 1) * T): continue
                            if self._overhang(px, py, im.w, im.h) > 0.25: continue
                            # the piece must really add to the target cell: count its new opaque pixels there (a quarter at least, or enough to cover it)
                            add = 0
                            for yy in range(max(py, y * T), min(py + im.h, (y + 1) * T)):
                                for xx in range(max(px, x * T), min(px + im.w, (x + 1) * T)):
                                    if im.buf[((yy - py) * im.w + xx - px) * 4 + 3] > 127 and not allm[yy * PW + xx]: add += 1
                            if add / (T * T) < 0.25 and have + add / (T * T) < thr: continue
                            s = self._score(px, py, im.w, im.h, covf, thr, dens)
                            if best is None or s > best[0]: best = (s, ax, ay)
                    if best and best[0] > 0:
                        o = {'kind': kind, 'name': f'fill-{kind}-{n_fill}', 'spec': spec, 'ax': best[1], 'ay': best[2],
                             'door': None, 'piece': rec, 'filler': True, 'i': 10000 + n_fill}
                        self.place(o)
                        self._stamp(o, allm, None)
                        self.objs.append(o)
                        used[kind] = used.get(kind, 0) + 1
                        n_fill += 1
                        placed += 1
                        done = True
                        break
                if not done: unfillable.add((x, y))
            self.log(f'  fill pass {p + 1}: {len(bare)} bare solid cells before, {placed} fillers placed')
            if not placed: break
        self.report['unfillable'] = sorted(unfillable)
        self.report['open_cells'] = len(self.open)
        self.report['tree_cells'] = len(self.trees)
        self.report['fillers'] = n_fill

    def tree_cells(self):
        """Solid cells where the painting shows trees (a share of dark green pixels), grown by one cell: there the village filler
        gives way to trees (regions/<r>.json fill.village.trees)."""
        tc = self.reg['fill']['village'].get('trees', {})
        p = os.path.join(self.run, 'read', 'painting.png')
        if not os.path.exists(p): return set()
        from pix import load
        im, g = load(p), self.grid
        dark = set()
        for x, y in g.solid_cells():
            n = 0
            for yy in range(y * T, y * T + T):
                for xx in range(x * T, x * T + T):
                    r, gg, b = im.px(xx, yy)[:3]
                    if r + gg + b < tc.get('max_sum', 200) and gg >= r - 5 and gg >= b: n += 1
            if n / (T * T) > tc.get('share', 0.35): dark.add((x, y))
        grow = tc.get('grow', 1)
        return {(x + i, y + j) for x, y in dark for i in range(-grow, grow + 1) for j in range(-grow, grow + 1)}

    def open_cells(self):
        """Solid cells the painting shows as plain grass (regions/<r>.json fill.open_grass); empty without the setting."""
        og = self.reg['fill'].get('open_grass')
        p = os.path.join(self.run, 'read', 'painting.png')
        if not og or not os.path.exists(p): return set()
        from pix import load
        im, g = load(p), self.grid

        def st(cx, cy):
            px = [im.px(x, y)[:3] for y in range(cy * T, cy * T + T) for x in range(cx * T, cx * T + T)]
            m = [sum(q[i] for q in px) / len(px) for i in range(3)]
            sd = (sum(sum((q[i] - m[i]) ** 2 for i in range(3)) for q in px) / len(px)) ** .5
            return m, sd
        walk = sorted((st(x, y)[0] for y in range(g.H) for x in range(g.W) if g.c(x, y) == '.'), key=lambda m: sum(m))
        if not walk: return set()
        ref = walk[len(walk) // 2]
        out = set()
        for x, y in g.solid_cells():
            m, sd = st(x, y)
            if sum((m[i] - ref[i]) ** 2 for i in range(3)) ** .5 < og['dist'] and sd < og['sd']: out.add((x, y))
        return out

    def _overhang(self, px, py, pw, ph):
        """The most any walkable cell would be covered by this box (share of the cell)."""
        g, worst = self.grid, 0.0
        for cy in range(max(0, py // T), min(g.H, (py + ph - 1) // T + 1)):
            for cx in range(max(0, px // T), min(g.W, (px + pw - 1) // T + 1)):
                if g.c(cx, cy) == 'T' or g.c(cx, cy) == 'W': continue
                ox = min(px + pw, (cx + 1) * T) - max(px, cx * T)
                oy = min(py + ph, (cy + 1) * T) - max(py, cy * T)
                if ox > 0 and oy > 0: worst = max(worst, ox * oy / (T * T))
        return worst

    def _hides_planned(self, px, py, pw, ph, sort_y):
        """A filler may not be drawn over the picture of a planned building, wall or garden (check_base kinds); it may stand behind
        one, and it may overlap planned trees and props."""
        for o in self.objs:
            if o.get('filler') or not o['spec'].get('check_base') or sort_y < (o['ay'] + 1) * T: continue
            if px < o['px'] + o['pw'] and o['px'] < px + pw and py < o['py'] + o['ph'] and o['py'] < py + ph: return True
        return False

    def _score(self, px, py, pw, ph, covf, thr, dens):
        """Bare solid cells the piece's box would cover (times the piece's opaque share), minus walkable cells its top would hang
        over (road, door and exit cells three times) and half the cells already covered."""
        g = self.grid
        gain = pen = 0.0
        for cy in range(max(0, py // T), min(g.H, (py + ph - 1) // T + 1)):
            for cx in range(max(0, px // T), min(g.W, (px + pw - 1) // T + 1)):
                ox = min(px + pw, (cx + 1) * T) - max(px, cx * T)
                oy = min(py + ph, (cy + 1) * T) - max(py, cy * T)
                if ox <= 0 or oy <= 0: continue
                a = ox * oy / (T * T) * dens
                c = g.c(cx, cy)
                if c == 'T':
                    if covf(cx, cy) < thr: gain += a
                    else: pen += 0.5 * a
                else:
                    cls = g.classes(cx, cy)
                    pen += a * (3 if cls & {'door', 'exit', 'road'} else 1)
        return gain - pen

    # ---------------- stage 6: assemble ----------------
    def compose(self, ground):
        PW, PH = self.grid.W * T, self.grid.H * T
        out = Img(PW, PH, bytearray(ground.buf))
        over = bytearray(PW * PH)
        for o in sorted(self.objs, key=lambda o: ((o['ay'] + 1) * T, o['px'])):
            im = o['im']
            for y in range(im.h):
                Y = o['py'] + y
                if not 0 <= Y < PH: continue
                isover = o['over_top'] <= Y < o['base_top']
                for x in range(im.w):
                    X = o['px'] + x
                    if not 0 <= X < PW: continue
                    s = (y * im.w + x) * 4
                    a = im.buf[s + 3]
                    if a == 0: continue
                    d = (Y * PW + X) * 4
                    if a == 255: out.buf[d:d + 3] = im.buf[s:s + 3]
                    else:
                        for c in range(3): out.buf[d + c] = (im.buf[s + c] * a + out.buf[d + c] * (255 - a)) // 255
                    if a > 127: over[Y * PW + X] = 1 if isover else 0
        ov = Img(PW, PH)
        for i in range(PW * PH):
            if over[i]:
                ov.buf[i * 4:i * 4 + 3] = out.buf[i * 4:i * 4 + 3]
                ov.buf[i * 4 + 3] = 255
        return out, ov

    # ---------------- stage 7: script checks ----------------
    def checks(self):
        g = self.grid
        allm, basem = self.masks()
        thr = self.reg['fill']['bare_below']
        res = {}
        solid = g.solid_cells()
        walls = []
        if self.reg['fill'].get('ground_drawn'):      # interiors: wall cells (solid, not furniture) are drawn by the ground
            walls = [c for c in solid if c not in g.road]
            solid = [c for c in solid if c in g.road]
        bare = [c for c in solid if self.cov(allm, *c) < thr]
        res['bare_solid'] = {'cells': len(bare), 'of': len(solid), 'pct': round(100 * len(bare) / max(1, len(solid)), 2),
                             'ok': len(bare) < 0.05 * len(solid), 'list': bare, 'ground_drawn_walls': len(walls)}
        walk = []
        for y in range(g.H):
            for x in range(g.W):
                if g.c(x, y) in '.G':
                    v = self.cov(basem, x, y)
                    if v > WALK_COVER_MAX: walk.append({'cell': [x, y], 'covered': round(v, 2),
                                                        'by': [o['name'] for o in self.objs if self._base_hits(o, x, y)]})
        res['solid_over_walkable'] = {'cells': len(walk), 'ok': not walk, 'list': walk}
        doors = []
        for d in g.doors():
            b = next((o for o in self.objs if o.get('door') == d), None)
            m = next((o for o in self.objs if d in o.get('mask_doors', ())), None)
            if b is None and m is not None:          # a door drawn inside a piece, placed by its walk mask (read off the picture)
                doors.append({'cell': list(d), 'ok': True, 'building': m['name'], 'door_px': d[0] * T + 8, 'door_by': 'walk_mask doors', 'why': ''})
                continue
            if b is None:
                doors.append({'cell': list(d), 'ok': False, 'why': 'no building placed on this door'}); continue
            dx = b['piece'].get('door_dx')
            col = b['px'] + dx if dx is not None else None
            ok = col is not None and d[0] * T <= col < (d[0] + 1) * T
            doors.append({'cell': list(d), 'ok': ok, 'building': b['name'], 'door_px': col, 'door_by': b['piece'].get('door_by'),
                          'why': '' if ok else f'drawn door at x={col}, the cell spans {d[0] * T}..{d[0] * T + 15}'})
        res['doors'] = {'ok': all(d['ok'] for d in doors), 'pass': sum(d['ok'] for d in doors), 'of': len(doors), 'list': doors}
        inside, opaque = [], []
        for o in self.objs:
            s = o['spec']
            fx0, fx1, fy1 = o['ax'] * T, (o['ax'] + s['w']) * T, (o['ay'] + 1) * T
            fy0 = fy1 - s['h'] * T
            if not (o['px'] >= fx0 and o['px'] + o['pw'] <= fx1 and o['py'] >= fy0 and o['py'] + o['ph'] <= fy1):
                inside.append({'object': o['name'], 'piece': o['piece']['id'], 'box': [o['px'], o['py'], o['pw'], o['ph']],
                               'footprint': [fx0, fy0, fx1 - fx0, fy1 - fy0]})
            if s.get('check_base') and not o.get('filler'):
                v = base_opacity(o['im'], s['base_h'] * T)
                o['base_opacity'] = round(v, 3)
                if v < BASE_OPAQUE_MIN: opaque.append({'object': o['name'], 'piece': o['piece']['id'], 'opaque': round(v, 3)})
        small, seen = [], set()
        for o in self.objs:
            if not fill_kind(o['spec'], self.reg): continue
            v = fill_share(o['im'], dict(o['spec'], _kind=o['kind']), self.reg)
            if v < SMALL_FILL and (o.get('filler') is False or o['piece']['id'] not in seen):
                small.append({'object': o['name'], 'piece': o['piece']['id'], 'kind': o['kind'], 'size': [o['pw'], o['ph']],
                              'footprint': [o['spec']['w'] * T, o['spec']['h'] * T], 'fill': round(v, 2)})
                seen.add(o['piece']['id'])
        res['small_fill'] = {'ok': not small, 'fails': len(small), 'list': small}
        # the sizing rule (sizes.json 'scale', author 26 Nov): each piece's drawn height, in Rowan's heights, inside its kind's hero_h
        hero = json.load(open(os.path.join(LIB, 'sizes.json'))).get('scale', {}).get('hero_px', 37)
        scale, seen2 = [], set()
        for o in self.objs:
            r = o['spec'].get('hero_h')
            if not r or o.get('filler') or o['piece']['id'] in seen2: continue
            seen2.add(o['piece']['id'])
            h = round(o['ph'] / hero, 2)
            if not (r[0] - 0.05 <= h <= r[1] + 0.05):
                scale.append({'object': o['name'], 'piece': o['piece']['id'], 'kind': o['kind'], 'height_h': h, 'rule': r})
        res['scale'] = {'ok': not scale, 'fails': len(scale), 'hero_px': hero, 'list': scale}
        boxed = [{'object': o['name'], 'piece': o['piece']['id'], 'why': o['piece']['box']} for o in self.objs
                 if o['piece'].get('box') and not o.get('filler')]
        res['boxed'] = {'ok': not boxed, 'fails': len(boxed), 'list': boxed}
        res['inside_footprint'] = {'ok': not inside, 'fails': len(inside), 'of': len(self.objs), 'list': inside}
        res['base_opaque'] = {'ok': not opaque, 'fails': len(opaque),
                              'of': sum(1 for o in self.objs if o['spec'].get('check_base') and not o.get('filler')), 'list': opaque}
        # which objects a script check ties to its piece (the fix loop regenerates only these)
        tied = {}
        for d in doors:
            if not d['ok'] and d.get('building'): tied.setdefault(d['building'], []).append('door')
        for e in inside: tied.setdefault(e['object'], []).append('inside_footprint')
        for e in opaque: tied.setdefault(e['object'], []).append('base_opaque')
        for e in small:
            if not e['object'].startswith('fill-'): tied.setdefault(e['object'], []).append('small_fill')
        for e in boxed: tied.setdefault(e['object'], []).append('boxed')
        res['piece_failures'] = tied
        return res

    def _base_hits(self, o, cx, cy):
        if o['spec']['base_h'] == 0 or (cx, cy) in o.get('mask', ()): return False
        y0, y1 = max(o['base_top'], o['py'], cy * T), min(o['py'] + o['ph'], (cy + 1) * T)
        x0, x1 = max(o['px'], cx * T), min(o['px'] + o['pw'], (cx + 1) * T)
        return y0 < y1 and x0 < x1

    # ---------------- the whole build ----------------
    def run_all(self):
        t0 = time.time()
        self.log('rules ...')
        self.rules()
        self.log(f'  {len(self.objs)} objects kept, {len(self.report["rules"])} rule notes')
        if self.reg.get('room_fill'):
            self.room_fill()
            self.log(f'  room fill: {len(self.report.get("room_fill", []))} things added')
        self.log('pieces ...')
        self.choose_pieces()
        for o in self.objs: self.place(o)
        self.log('ground ...')
        sets = load_tilesets(self.reg)
        contract = [p for s in sets.values() for p in s.check()]
        self.report['tileset_contract'] = contract or ['all tilesets match the layout contract']
        fields = {(x, y) for x0, y0, x1, y1 in self.plan.get('fields', []) for y in range(y0, y1 + 1) for x in range(x0, x1 + 1)}
        extra = {}        # plan.json "grounds" (optional): {"<tileset kind>": [[x, y] cells or [x0, y0, x1, y1] boxes]}
        for kind, items in self.plan.get('grounds', {}).items():
            for it in items:
                x0, y0, x1, y1 = (it * 2) if len(it) == 2 else it
                extra.update({(x, y): kind for y in range(y0, y1 + 1) for x in range(x0, x1 + 1)})
        ground = build_ground(self.grid, self.reg, sets, fields, extra)
        self.log('fill ...')
        if self.plan.get('fill') is False:      # opt-in (27 Nov, Brindlemere v3): the plan covers its own solid cells; no filler shrubs
            self.report['unfillable'], self.report['open_cells'], self.report['tree_cells'], self.report['fillers'] = [], 0, 0, 0
            self.report['notes'].append('fill skipped: plan.json "fill": false (the plan places its own trees and props)')
        else:
            self.fill()
        self.log('assemble ...')
        out, ov = self.compose(ground)
        self.unlit, self.light = None, None
        if self.reg.get('light'):         # opt-in light layer (light.py); regions without "light" are unchanged
            from light import apply as apply_light
            self.log('light ...')
            self.unlit = Img(out.w, out.h, bytearray(out.buf))
            self.light, self.report['light'] = apply_light(out, ov, self.objs, self.reg['light'])
        self.log('checks ...')
        res = self.checks()
        self.report['notes'] += self.pieces.notes
        self.write(out, ov, ground, res)
        self.log(f'done in {time.time() - t0:.0f} s')
        return res

    # ---------------- stage 8: hand-over files ----------------
    def write(self, out, ov, ground, res):
        r, key = self.run, self.meta['map']
        j = lambda *p: os.path.join(r, *p)
        os.makedirs(j('check'), exist_ok=True)
        save(out, j('result.png'))
        save(ov, j('over.png'))
        save(ground, j('ground.png'))
        if getattr(self, 'light', None) is not None:
            save(self.light, j('light.png'))
            save(self.unlit, j('result-unlit.png'))
        json.dump({'maps': {key: {'image': f'assets/paint/{key}.png', 'over': f'assets/paint/{key}-over.png'}},
                   'copy': {'result.png': f'assets/paint/{key}.png', 'over.png': f'assets/paint/{key}-over.png'}},
                  open(j('paint-fragment.json'), 'w'), indent=1)
        json.dump({'map': key, 'note': "the map's grid rows in the game's MAPS format ('.' floor, 'G' tall grass, 'T' solid, 'W' water, "
                   "'D' door); " + ("unchanged from the grid the run was given" if self.grid.rows == self.rows_given else
                   "the given grid plus the room fill's solid cells (report.md, Room fill)") if self.meta.get('grid') else "the map's grid rows as read and "
                   "checked", 'rows': self.grid.rows}, open(j('maps-rows.json'), 'w'), indent=1)
        placed = [{k: o[k] for k in ('name', 'kind', 'ax', 'ay', 'px', 'py', 'pw', 'ph', 'filler')} |
                  {'piece': o['piece']['id'], 'origin': o['piece']['origin'], 'door': o.get('door'), 'door_dx': o['piece'].get('door_dx')}
                  for o in self.objs]
        json.dump(placed, open(j('placed.json'), 'w'), indent=1)
        W, H = self.grid.W, self.grid.H
        paint = os.path.join(r, 'read', 'painting.png')
        lab = ['-gravity', 'north', '-background', '#1b1b1b', '-splice', '0x28', '-gravity', 'northwest', '-fill', 'white', '-pointsize', '18']
        subprocess.run(['magick', paint, j('result.png'), '-bordercolor', '#1b1b1b', '-border', '6', '+append', *lab,
                        '-annotate', '+10+4', 'the painting (resampled to the map size, for comparison only)',
                        '-annotate', f'+{W * T + 22}+4', 'the machine\'s map (1:1)', j('side-by-side.png')], check=True)
        grid_picture(j('result.png'), j('grid-overlay.png'), self.grid, tint=True)
        grid_picture(paint, j('check', 'painting-grid.png'), self.grid, tint=False)
        grid_picture(j('result.png'), j('check', 'result-grid.png'), self.grid, tint=False)
        subprocess.run(['magick', j('check', 'painting-grid.png'), j('check', 'result-grid.png'), '+append', j('check', 'side-by-side.png')], check=True)
        os.remove(j('check', 'painting-grid.png')); os.remove(j('check', 'result-grid.png'))
        json.dump({'checks': res, 'report': self.report, 'spent_usd': round(self.pieces.spent(), 3), 'budget_usd': self.budget,
                   'plan_label': self.plan.get('label', '')}, open(j('report.json'), 'w'), indent=1)
        open(j('report.md'), 'w').write(self.report_md(res))
        open(j('check', 'ask.md'), 'w').write(CHECK_ASK.format(run=r, W=W, H=H))

    def report_md(self, res):
        pc = self.pieces.chosen
        gen = {k: v for k, v in pc.items() if k.startswith('gen:')}
        libs = sorted({o['piece']['id'] for o in self.objs if o['piece']['origin'] == 'library'})
        b, d, w, i, op = res['bare_solid'], res['doors'], res['solid_over_walkable'], res['inside_footprint'], res['base_opaque']
        yes = lambda ok: 'PASS' if ok else 'FAIL'
        L = [f'# Map machine run: {self.meta["area"]} ({self.meta["map"]}), {os.path.basename(self.run)}', '',
             f'Plan: {self.plan.get("label", "(no label)")}', f'Region: {self.meta["region"]}. Size {self.grid.W}x{self.grid.H}. '
             f'Grid: {self.meta.get("grid") or "read from the painting (plan.json rows)"}', '',
             '## Script checks', '',
             f'- Bare solid cells: {b["cells"]} of {b["of"]} ({b["pct"]}%), target under 5%: {yes(b["ok"])}',
             f'  - of which no filler has a legal anchor that covers them: {len(self.report.get("unfillable", []))} '
             f'{" ".join(f"{x},{y}" for x, y in self.report.get("unfillable", [])[:60])}',
             f'- Doors on their door cells: {d["pass"]} of {d["of"]}: {yes(d["ok"])}']
        for x in d['list']:
            L.append(f'  - door {x["cell"]}: {"ok" if x["ok"] else "NO"} {x.get("building", "")} '
                     f'(door column x={x.get("door_px")}, found by {x.get("door_by")}) {x.get("why", "")}')
        L += [f'- Solid drawn over walkable cells: {w["cells"]}: {yes(w["ok"])}' + ''.join(
                  f'\n  - {e["cell"]} {int(e["covered"] * 100)}% by {", ".join(e["by"])}' for e in w['list'][:20]),
              f'- Pieces inside their footprints: {i["of"] - i["fails"]} of {i["of"]}: {yes(i["ok"])}' + ''.join(
                  f'\n  - {e["object"]} ({e["piece"]}) box {e["box"]} footprint {e["footprint"]}' for e in i['list'][:20]),
              f'- Base rows at least 90% opaque: {op["of"] - op["fails"]} of {op["of"]}: {yes(op["ok"])}' + ''.join(
                  f'\n  - {e["object"]} ({e["piece"]}) {e["opaque"]}' for e in op['list']),
              f'- Small props at least 75% of their footprint (longer side): {yes(res["small_fill"]["ok"])}' + ''.join(
                  f'\n  - {e["object"]} ({e["piece"]}) {e["size"][0]}x{e["size"][1]} in {e["footprint"][0]}x{e["footprint"][1]}: {e["fill"]}'
                  for e in res['small_fill']['list']),
              f'- Tileset layout contract: {"; ".join(self.report["tileset_contract"])}',
              f'- Pieces without a box of background behind them: {yes(res["boxed"]["ok"])}' + ''.join(
                  f'\n  - {e["object"]} ({e["piece"]}): {e["why"]}' for e in res['boxed']['list']), '',
              ] + ([f'Wall cells drawn by the ground (not counted as bare): {b.get("ground_drawn_walls")}', ''] if b.get('ground_drawn_walls') else []) + [
              '## Room fill', ''] + [f'- {x}' for x in self.report.get('room_fill', []) or ['none']] + ([
              '', '## Light', '', 'result.png is lit (light.py); result-unlit.png is the same map without it; light.png is the light alone '
              '(RGBA: colour of the light, alpha = band strength) for the game to tint at night.', ''] +
              [f'- {x}' for x in self.report['light']['sources']] if self.report.get('light') else []) + ['',
              '## Objects', '',
              f'{sum(1 for o in self.objs if not o["filler"])} planned objects drawn, {self.report.get("fillers", 0)} fillers. '
              f'Library pieces used: {", ".join(libs) or "none"}.', '']
        L += ['Generated into this run (pieces/new, at game scale in pieces/fit):', '']
        for k, v in gen.items():
            im = self.pieces.img(v['src'])
            L.append(f'- {k[4:]}: {v["id"]} ${v.get("cost", 0):.2f}, shrunk x{v["k"]} to {im.w}x{im.h} px'
                     + (f', door_dx {v.get("door_dx")} ({v.get("door_by")})' if v.get('door_dx') is not None else ''))
        if not gen: L.append('- none')
        L += ['', f'Cost: ${self.pieces.spent():.2f} of ${self.budget:.2f} (cost.jsonl, as Retro Diffusion returned it).', '',
              '## Rules on the plan', ''] + [f'- {x}' for x in self.report['rules'] or ['no rule breaks']]
        L += ['', '## Notes', ''] + [f'- {x}' for x in self.report['notes'] or ['none']]
        L += ['', '## Door columns', '',
              'Door columns of building pieces are found by a script heuristic (doorstep below the wall, else the darkest band in the '
              'wall) and stored in pieces/chosen.json as door_dx (px from the piece\'s left edge). Correct one by eye: set its door_dx '
              'and "door_by": "agent", then run build again.', '',
              '## Files', '', '- result.png, over.png: the map and what draws above Rowan (copy to the game as paint-fragment.json says)',
              '- paint-fragment.json, maps-rows.json: the game\'s own formats', '- side-by-side.png, grid-overlay.png: for the review',
              '- check/side-by-side.png, check/ask.md: the agent\'s look; then check/problems.json and `run.py fix`', '']
        return '\n'.join(L)


def grid_picture(src, dst, grid, tint=False, scale=2):
    """src at 2x with a numbered tile grid (numbers on all four edges); tint=True also colours the walk grid's cells (solid red,
    water blue, tall grass yellow, doors green) like v16's grid check."""
    W, H, s, m = grid.W, grid.H, T * scale, 26
    mvg = []
    if tint:
        for y in range(H):
            for x in range(W):
                c = {'T': 'rgba(255,0,0,0.30)', 'W': 'rgba(0,80,255,0.30)', 'G': 'rgba(255,220,0,0.30)',
                     'D': 'rgba(0,255,0,0.6)'}.get(grid.rows[y][x])
                if (x, y) in grid.road and not c: c = 'rgba(255,140,0,0.22)'
                if c: mvg.append(f'fill {c} rectangle {m + x * s},{m + y * s} {m + x * s + s - 1},{m + y * s + s - 1}')
    for x in range(W + 1):
        a = 0.55 if x % 4 == 0 else 0.25
        mvg.append(f'stroke rgba(0,0,0,{a}) line {m + x * s},{m} {m + x * s},{m + H * s}')
    for y in range(H + 1):
        a = 0.55 if y % 4 == 0 else 0.25
        mvg.append(f'stroke rgba(0,0,0,{a}) line {m},{m + y * s} {m + W * s},{m + y * s}')
    mvg.append('stroke none fill white font-size 12')
    for x in range(W):
        mvg.append(f'text {m + x * s + 8},{m - 8} "{x}"')
        mvg.append(f'text {m + x * s + 8},{m + H * s + 18} "{x}"')
    for y in range(H):
        mvg.append(f'text 3,{m + y * s + s // 2 + 4} "{y}"')
        mvg.append(f'text {m + W * s + 4},{m + y * s + s // 2 + 4} "{y}"')
    p = dst + '.mvg'
    open(p, 'w').write('\n'.join(mvg))
    subprocess.run(['magick', src, '-filter', 'point', '-resize', f'{scale * 100}%', '-bordercolor', '#1b1b1b', '-border', str(m),
                    '-draw', '@' + p, dst], check=True)
    os.remove(p)


CHECK_ASK = """# The agent's look at this build

Run: {run}

Open `check/side-by-side.png`: left the painting, right the machine's map, both at 2x on the same numbered {W} x {H} tile grid
(column numbers on the top and bottom edges, row numbers on the sides; every 4th line is darker). Also look at `grid-overlay.png`
(the walk grid tinted: red solid, blue water, yellow tall grass, green doors, orange roads) and read `report.md` (the script checks).

Compare the two and write `check/problems.json`: a JSON list, one entry per thing that is wrong in the map, worst first:

    [
      {{"cell": [x, y], "object": "<name from placed.json, if one is to blame>", "kind": "piece | placement | ground | other",
        "what": "one sentence: what is wrong, as you see it"}}
    ]

- `piece`: the picture itself is wrong (a lost wall, a door off the door cell, the wrong thing, a piece too small or cut).
- `placement`: the right picture in the wrong place (it belongs elsewhere in the painting) - goes to the report, not regenerated.
- `ground`: road, water or grass edges wrong - goes to the report.
- Write `[]` when nothing is wrong.

Then run `python3 art/machine/run.py fix {run}`. Only problems that a script check also ties to a piece (door, inside footprint,
base rows opaque) make the machine regenerate that piece; at most 3 rounds and the run's budget; the rest goes to report.md.
"""
