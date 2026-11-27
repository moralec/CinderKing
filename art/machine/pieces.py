"""pieces.py: the picture of each object, from the library or generated into the run folder (DESIGN.md stage 3).

Reads: art/library/index.json and its pieces; the run's pieces/chosen.json (what earlier builds chose or generated, and door columns
the agent corrected); the run's cost.jsonl. Writes (only inside the run folder): pieces/new/<kind>/<id>.png (raw, as Retro Diffusion
returned it after the magenta cut, through art/library/tools/rdgen.py --out), pieces/new/index-fragment.json (rdgen's entries),
pieces/fit/<id>.png (the piece at game scale, trimmed and shrunk by a whole factor to fit its footprint), pieces/chosen.json,
cost.jsonl (one line per paid call, with the cost Retro Diffusion returned).

Rules: a library piece is used only if it fits its footprint at 1:1 and fills at least 60% of its width or height (otherwise a barrel
drawn as two barrels, or a bush 2 px too wide, would come out tiny); else a piece is generated at max(64 px, footprint) with cutbg,
trimmed, and shrunk by the smallest whole factor that fits it inside the footprint (nearest neighbour). Buildings get "front door
centred" in the prompt, and their door column (door_dx, from the piece's left edge after trimming) is found once by a script heuristic
(the doorstep below the wall, else the darkest band in the wall) and stored in pieces/chosen.json, where the agent may correct it.
"""
import json, os, subprocess, sys, time

from catalogue import LIB, T, library, usable, is_building
from pix import load, save, trim, shrink, Img
import restyle

RDGEN = os.path.join(LIB, 'tools', 'rdgen.py')
PRICE = 0.06          # what rd_plus__topdown_asset charged per piece on 25 Nov (check_cost); used only to stop before the budget


def defringe(img):
    """Clear what is left of the magenta background after the corner flood fill (cutbg): strong magenta anywhere (a pocket the
    flood could not reach), and magenta-tinted pixels (fringe, a shadow drawn on the magenta) connected to the transparent outside.
    Purple inside a piece (lavender, flowers) is kept unless it touches the outside through other magenta-tinted pixels."""
    w, h = img.w, img.h
    B = img.buf

    def tinted(i):
        r, g, b = B[i], B[i + 1], B[i + 2]
        return r > 90 and b > 70 and g < 0.5 * min(r, b) and abs(r - b) < 70

    for i in range(0, w * h * 4, 4):
        if B[i] > 180 and B[i + 2] > 180 and B[i + 1] < 90: B[i + 3] = 0
    stack = [(x, y) for y in range(h) for x in range(w) if B[(y * w + x) * 4 + 3] == 0]
    stack += [(x, y) for x in range(w) for y in (0, h - 1)] + [(x, y) for y in range(h) for x in (0, w - 1)]
    seen = set()
    while stack:
        x, y = stack.pop()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            X, Y = x + dx, y + dy
            if not (0 <= X < w and 0 <= Y < h) or (X, Y) in seen: continue
            i = (Y * w + X) * 4
            if B[i + 3] and tinted(i):
                B[i + 3] = 0
                seen.add((X, Y))
                stack.append((X, Y))
    return img


SMALL_FILL = 0.75     # a small prop's trimmed size must be at least this share of its footprint on its longer side (25 Nov round 2)


def is_small(spec):
    """Small props (footprint up to 4 tiles, not buildings) are generated 'large, filling the whole frame' at 64 px."""
    return not is_building(spec) and spec['w'] * spec['h'] <= 4


def fill_kind(spec, reg=None):
    """Kinds whose pieces must fill SMALL_FILL of their footprint: small props always; with the region's generator.fill_all
    (interiors) every kind that is not a building, so a 2x3 bed is a whole bed."""
    if is_building(spec): return False
    return is_small(spec) or bool(reg and reg.get('generator', {}).get('fill_all'))


def fill_share(im, spec, reg=None):
    """How much of its footprint a piece fills on its longer side: max(width share, height share). Kinds listed in the region's
    generator.fill_height (a counter a keeper stands behind) are measured on their height only, so the piece is tall enough."""
    if reg and spec.get('_kind') in reg.get('generator', {}).get('fill_height', []): return im.h / (spec['h'] * T)
    return max(im.w / (spec['w'] * T), im.h / (spec['h'] * T))


def despeckle(img, share=0.02):
    """Clear opaque specks left by the background cut: connected groups (4-neighbour, alpha > 127) smaller than `share` of the
    biggest group. Without this a stray dot at the frame's edge widens the trim box and the piece is shrunk too far (the r01 bed)."""
    w, h, B = img.w, img.h, img.buf
    seen = bytearray(w * h)
    groups = []
    for start in range(w * h):
        if seen[start] or B[start * 4 + 3] <= 127: continue
        st, g = [start], []
        seen[start] = 1
        while st:
            i = st.pop(); g.append(i)
            x, y = i % w, i // w
            for X, Y in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if 0 <= X < w and 0 <= Y < h:
                    j = Y * w + X
                    if not seen[j] and B[j * 4 + 3] > 127: seen[j] = 1; st.append(j)
        groups.append(g)
    if not groups: return img
    big = max(len(g) for g in groups)
    for g in groups:
        if len(g) < share * big:
            for i in g: B[i * 4 + 3] = 0
    for i in range(w * h):           # faint pixels (alpha <= 127) left outside every group go too
        if B[i * 4 + 3] and B[i * 4 + 3] <= 127: B[i * 4 + 3] = 0
    return img


def orig_bg(orig_path):
    """The background colour of the picture as returned (its top-left corner), or None."""
    if not orig_path or not os.path.exists(orig_path): return None
    return load(orig_path).px(0, 0)[:3]


def box_reason(orig_path, im):
    """Why a cut piece still has a box of background behind it, or ''. (1) the picture as returned (rdgen keeps it in
    <kind>/orig/ with --out) has corners of different colours: no plain background, so the corner cut could not reach it; (2) the trimmed piece's outer ring is at least 90% opaque and half of it one flat colour (a dark square behind a sack)."""
    if orig_path and os.path.exists(orig_path):
        o = load(orig_path)
        cs = [o.px(0, 0), o.px(o.w - 1, 0), o.px(0, o.h - 1), o.px(o.w - 1, o.h - 1)]
        # Retro Diffusion's "magenta" is often a hot pink (242,81,139) or even white: what the corner cut needs is one plain colour
        flat = sum(1 for c in cs if max(abs(c[i] - cs[0][i]) for i in range(3)) <= 40)
        if flat < 3: return f'background not one plain colour (corners {cs[0][:3]}, {cs[3][:3]})'
    t = trim(im)
    ring = [(x, y) for x in range(t.w) for y in (0, t.h - 1)] + [(x, y) for y in range(1, t.h - 1) for x in (0, t.w - 1)]
    if not ring: return ''
    op = [t.px(x, y) for x, y in ring if t.alpha(x, y) > 127]
    if len(op) >= 0.9 * len(ring):
        from collections import Counter
        q = Counter((c[0] // 24, c[1] // 24, c[2] // 24) for c in op)
        if q.most_common(1)[0][1] >= 0.5 * len(op): return 'a flat box round the piece (outer ring opaque, one colour)'
    return ''


def shadow_cut(img):
    """Clear a generated drop shadow (region generator.shadow_cut): dark, grey pixels (max channel under 70, channels within 30
    of each other) that are reached from the transparent outside through such pixels, and that sit in a thick patch (5 or more
    of their 8 neighbours are such dark pixels too), so a one-pixel outline stays. Taken from the inn's tables (25 Nov)."""
    w, h, B = img.w, img.h, img.buf

    def dark(i):
        r, g, b, a = B[i], B[i + 1], B[i + 2], B[i + 3]
        return a > 127 and max(r, g, b) < 70 and max(r, g, b) - min(r, g, b) < 30
    D = [dark(i * 4) for i in range(w * h)]
    thick = [D[i] and sum(D[(i // w + dy) * w + i % w + dx] for dx in (-1, 0, 1) for dy in (-1, 0, 1)
                          if (dx or dy) and 0 <= i % w + dx < w and 0 <= i // w + dy < h) >= 5 for i in range(w * h)]
    st = [i for i in range(w * h) if B[i * 4 + 3] <= 127]
    seen = set(st)
    while st:
        i = st.pop()
        x, y = i % w, i // w
        for X, Y in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= X < w and 0 <= Y < h:
                j = Y * w + X
                if j not in seen and thick[j]:
                    seen.add(j); B[j * 4 + 3] = 0; st.append(j)
    return img


def flat_shadow_cut(img, dist=26, min_share=0.012):
    """Clear a generated cast shadow (region generator.flat_shadow_cut): a flat patch of one dark colour beside the piece. The
    shadow colour is the commonest dark pixel (max channel under 110) that touches the transparent outside; pixels within `dist`
    (sum of channel differences) of it, reached from the outside through such pixels, are cleared. A textured roof (many colours)
    is not one flat colour, so it stays (the colour-only cut of r02 ate the slate roofs). Nothing happens when that colour covers
    less than min_share of the picture."""
    from collections import Counter
    w, h, B = img.w, img.h, img.buf
    edge = Counter()
    for i in range(w * h):
        if B[i * 4 + 3] <= 127 or max(B[i * 4:i * 4 + 3]) >= 110: continue
        x, y = i % w, i // w
        if any(0 <= X < w and 0 <= Y < h and B[(Y * w + X) * 4 + 3] <= 127 for X, Y in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1))):
            edge[tuple(B[i * 4:i * 4 + 3])] += 1
    if not edge: return img
    sc = edge.most_common(1)[0][0]
    near = lambda i: B[i + 3] > 127 and sum(abs(B[i + k] - sc[k]) for k in range(3)) <= dist
    if sum(1 for i in range(w * h) if near(i * 4)) < min_share * w * h: return img
    st = [i for i in range(w * h) if B[i * 4 + 3] <= 127]
    seen = set(st)
    while st:
        i = st.pop()
        x, y = i % w, i // w
        for X, Y in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= X < w and 0 <= Y < h:
                j = Y * w + X
                if j not in seen and near(j * 4):
                    seen.add(j); B[j * 4 + 3] = 0; st.append(j)
    return img


def clear_bg(img, bg, dist=90):
    """Clear what is left of a plain background of colour bg (the corners of the picture as returned): pixels within `dist`
    (sum of channel differences) of it that are reached from the transparent outside through such pixels. The corner cut's
    fuzz misses the hot pink Retro Diffusion often draws for 'magenta' (the house r03 window kept a pink rim)."""
    w, h, B = img.w, img.h, img.buf
    pinkbg = bg[0] > 150 and bg[1] < 0.6 * bg[0]       # a magenta, pink or pink-red background: its shaded rim goes too
    near = lambda i: B[i + 3] > 0 and (abs(B[i] - bg[0]) + abs(B[i + 1] - bg[1]) + abs(B[i + 2] - bg[2]) <= dist or
                                       (pinkbg and B[i] > 90 and B[i] > 1.6 * B[i + 1] and B[i + 2] > 1.2 * B[i + 1] + 8))
    st = [i for i in range(w * h) if B[i * 4 + 3] == 0] + [x for x in range(w)] + [(h - 1) * w + x for x in range(w)] \
        + [y * w for y in range(h)] + [y * w + w - 1 for y in range(h)]
    seen = set()
    while st:
        i = st.pop()
        if i in seen: continue
        seen.add(i)
        if B[i * 4 + 3] and not near(i * 4): continue
        B[i * 4 + 3] = 0
        x, y = i % w, i // w
        for X, Y in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= X < w and 0 <= Y < h and Y * w + X not in seen: st.append(Y * w + X)
    return img


def fit(img, fw, fh, clean=False, shadows=False, bg=None):
    """Trim, then shrink by the smallest whole factor k that fits the footprint (fw x fh px). Returns (Img, k).
    clean=True (region generator.despeckle) also clears the cut's stray specks before the trim."""
    import keyer
    t = keyer.repair(img, pockets=True)   # the shared keyer (27 Nov) in place of defringe(): fringes cleaned, shadows black, not purple
    if bg is not None: t = clear_bg(t, bg)
    if shadows: t = shadow_cut(t)
    if clean: t = despeckle(t)
    t = trim(t)
    k = 1
    while t.w // k > fw or t.h // k > fh: k += 1
    return (shrink(t, k) if k > 1 else t), k


def door_column(im):
    """The door's column in a building piece (px from its left edge), and how it was found. A heuristic, stored once; the agent can
    correct it by eye in pieces/chosen.json ("door_by": "agent")."""
    w, h = im.w, im.h
    rows = [[x for x in range(w) if im.alpha(x, y) > 127] for y in range(h)]
    step = []
    for y in range(h - 1, int(h * 0.6), -1):           # the doorstep or path stub under the front wall
        xs = rows[y]
        if not xs: continue
        ext = xs[-1] - xs[0] + 1
        if ext >= 0.6 * w: break
        if abs((xs[0] + xs[-1]) / 2 - w / 2) < 0.3 * w and (ext <= 0.4 * w and len(step) < 99 or ext <= 0.2 * w):
            step.append((xs[0] + xs[-1]) / 2)
    if len(step) >= 2 or (len(step) == 1 and len(rows[h - 1]) <= 0.2 * w):
        return round(sum(step) / len(step)), 'script heuristic (doorstep)'
    band = [y for y in range(int(h * 0.55), h) if rows[y] and rows[y][-1] - rows[y][0] + 1 >= 0.6 * w]
    lum = []
    for x in range(w):
        v = [sum(im.px(x, y)[:3]) for y in band if im.alpha(x, y) > 127]
        lum.append(sum(v) / len(v) if v else 999)
    win = max(4, w // 14)
    best = None
    for x0 in range(int(w * 0.2), max(int(w * 0.2) + 1, int(w * 0.8) - win)):
        s = sum(lum[x0:x0 + win]) / win
        if best is None or s < best[0]: best = (s, x0 + win / 2)
    return (round(best[1]) if best else w // 2), 'script heuristic (darkest wall band)'


def base_opacity(im, base_px):
    """How opaque the base rows (the bottom base_px rows) are: over rows whose opaque extent spans at least 60% of the piece (so a
    doorstep or path stub is skipped), opaque pixels / extent. The lost front wall of Maren's cottage scores 0.80-0.88; whole
    buildings 0.96-1.0."""
    tot = op = 0
    for y in range(max(0, im.h - base_px), im.h):
        xs = [x for x in range(im.w) if im.alpha(x, y) > 127]
        if not xs or xs[-1] - xs[0] + 1 < 0.6 * im.w: continue
        tot += xs[-1] - xs[0] + 1
        op += len(xs)
    return op / tot if tot else 0.0


class Pieces:
    """Chooses, generates and fits pieces for one run. chosen.json keys: 'obj:<name>' (a piece chosen for one object) and
    'gen:<kind>|<look>' (a generated piece shared by every object of that kind and look); values: {src, origin, k, door_dx, door_by,
    cost, seed, versions}."""

    def __init__(self, run, reg, sizes, budget, style=None, log=print):
        self.run, self.reg, self.sizes, self.budget, self.log = run, reg, sizes, budget, log
        self.style = style or reg.get('style', '')
        for line in reg.get('tiers', {}).values():      # a run read with an older style line: the tier lines are added per piece
            self.style = self.style.replace(line + '; ', '')
        self.dir = os.path.join(run, 'pieces')
        os.makedirs(os.path.join(self.dir, 'fit'), exist_ok=True)
        self.chosen_path = os.path.join(self.dir, 'chosen.json')
        self.chosen = json.load(open(self.chosen_path)) if os.path.exists(self.chosen_path) else {}
        # a region may also draw on other regions' library pieces ("library_regions": e.g. Highmarrow uses the Cotswolds cottages)
        regs = {reg['region'], *reg.get('library_regions', [])}
        self.lib = [e for e in library() if usable(e) and e.get('region') in regs and e.get('cat_kind')]
        self.cache = {}
        self.notes = []
        self.failed, self.no_money = set(), False

    # ---- money ----
    def spent(self):
        p = os.path.join(self.run, 'cost.jsonl')
        if not os.path.exists(p): return 0.0
        return sum(float(json.loads(l).get('cost_usd') or 0) for l in open(p) if l.strip())

    def can_spend(self):
        return self.spent() + PRICE <= self.budget + 1e-9

    def save(self):
        tmp = self.chosen_path + '.tmp'
        json.dump(self.chosen, open(tmp, 'w'), indent=1)
        os.replace(tmp, self.chosen_path)

    # ---- pictures ----
    def abs(self, p):
        """Paths in chosen.json are relative to the run folder (so a run folder can be copied or moved)."""
        return p if os.path.isabs(p) else os.path.join(self.run, p)

    def img(self, src):
        """The fitted picture of a chosen piece (cached)."""
        src = self.abs(src)
        if src not in self.cache: self.cache[src] = load(src)
        return self.cache[src]

    def fits_1to1(self, e, spec):
        im = trim(load(os.path.join(LIB, e['file'])))
        fw, fh = spec['w'] * T, spec['h'] * T
        need = SMALL_FILL if fill_kind(spec, self.reg) else 0.6
        return im.w <= fw and im.h <= fh and fill_share(im, spec) >= need, im

    def lib_options(self, kind):
        spec = self.sizes[kind]
        out = []
        for e in self.lib:
            if e['cat_kind'] != kind: continue
            ok, im = self.fits_1to1(e, spec)
            if ok: out.append((e, im))
        return out

    def _store_fit(self, pid, im):
        path = os.path.join(self.dir, 'fit', pid + '.png')
        save(im, path)
        self.cache[path] = im
        return os.path.relpath(path, self.run)

    def _door(self, rec, im, spec, lib_entry=None):
        if not is_building(spec) or rec.get('door_by') == 'agent': return
        if lib_entry is not None and lib_entry.get('door_dx') is not None:
            rec['door_dx'], rec['door_by'] = lib_entry['door_dx'], 'library'
            return
        if rec.get('door_dx') is None:
            rec['door_dx'], rec['door_by'] = door_column(im)

    def for_object(self, obj, idx):
        """The chosen piece record for one object (dict with 'src' = fitted png), or None (and a note) when none can be had."""
        kind, spec = obj['kind'], self.sizes[obj['kind']]
        name = obj.get('name') or f'{kind}-{idx}'
        okey = 'obj:' + name
        want = obj.get('piece')
        if obj.get('src'):      # a ready picture at game size (a set piece, a picked sheet piece: sheet.py), used as it is
            rec = {'src': obj['src'], 'origin': 'set', 'id': os.path.splitext(os.path.basename(obj['src']))[0], 'k': 1}
            if okey in self.chosen and self.chosen[okey].get('src') == obj['src']: rec = self.chosen[okey]
            else: self._door(rec, self.img(obj['src']), spec)
            self.chosen[okey] = rec
            self.save()
            return rec
        if okey in self.chosen and os.path.exists(self.abs(self.chosen[okey]['src'])):
            rec = self.chosen[okey]
        elif want and want != 'new':
            e = next((e for e in self.lib if e['id'] == want), None)
            rec = None
            if e is None:
                self.notes.append(f'{name}: library piece "{want}" is not a usable {self.reg["region"]} piece; choosing another')
            else:
                ok, im = self.fits_1to1(e, spec)
                if not ok:
                    self.notes.append(f'{name}: library piece "{want}" ({im.w}x{im.h}) does not fit {kind} {spec["w"]}x{spec["h"]} at 1:1')
                else:
                    rec = {'src': self._store_fit(e['id'], im), 'origin': 'library', 'id': e['id'], 'k': 1}
                    self._door(rec, im, spec, e)
            if rec is None: return self._generic(obj, idx, name)
            self.chosen[okey] = rec
        else:
            return self._generic(obj, idx, name)
        self.save()
        return rec

    def _generic(self, obj, idx, name):
        kind, spec = obj['kind'], self.sizes[obj['kind']]
        look = obj.get('look', '')
        opts = [] if obj.get('piece') == 'new' else self.lib_options(kind)
        if opts and not look:
            e, im = opts[(idx * 7 + len(name)) % len(opts)]      # vary between the library's fitting pieces
            okey = 'obj:' + name
            rec = {'src': self._store_fit(e['id'], im), 'origin': 'library', 'id': e['id'], 'k': 1}
            self._door(rec, im, spec, e)
            self.chosen[okey] = rec
            self.save()
            return rec
        rec = self.generated(kind, look)
        if rec is None and not look:      # no new piece (budget, balance): fall back to a library piece that fits 1:1 though small
            for e in self.lib:
                if e['cat_kind'] != kind: continue
                im = trim(load(os.path.join(LIB, e['file'])))
                if im.w <= spec['w'] * T and im.h <= spec['h'] * T:
                    rec = {'src': self._store_fit(e['id'], im), 'origin': 'library', 'id': e['id'], 'k': 1, 'fallback': True}
                    self._door(rec, im, spec, e)
                    self.chosen['obj:' + name] = rec
                    self.save()
                    self.notes.append(f'{name}: no new {kind} piece; used library {e["id"]} ({im.w}x{im.h}), under the size rule')
                    break
        return rec

    def _restyle(self, rec, words, im):
        """Stage 3b (restyle.py): repaint the Retro Diffusion piece in the style of the region's reference picture and pixelate it to the
        same size in the region's palette. The piece keeps its door column; the Retro Diffusion fit stays as rd_src. On a failure (or no
        money) the Retro Diffusion piece is used and a note says so."""
        rs = self.reg['restyle']
        if self.spent() + rs.get('price', 0.07) > self.budget + 1e-9:
            self.notes.append(f'{rec["kind"]}: not restyled; budget ${self.budget:.2f} reached'); return
        painted = os.path.join(self.dir, 'restyled', rec['id'] + '.png')
        self.log(f'  restyling {rec["kind"]} from {os.path.basename(rs["ref"])} ...')
        ok, cr = restyle.paint(rs, self.abs(rec['raw']), words, painted)
        cr['refs'] = [os.path.relpath(r, self.run) if os.path.isabs(r) else r for r in cr['refs']]
        cr.pop('file', None)
        with open(os.path.join(self.run, 'cost.jsonl'), 'a') as f: f.write(json.dumps(cr) + '\n')
        if not ok:
            self.notes.append(f'{rec["kind"]}: restyle failed ({cr.get("error")}); the Retro Diffusion piece is used'); return
        out = os.path.join(self.dir, 'fit', 'gen-' + rec['id'] + '-rs.png')
        self.cache[out] = restyle.pixelate(rs, painted, im.w, im.h, out)
        rec.update(rd_src=rec['src'], src=os.path.relpath(out, self.run), restyled=os.path.relpath(painted, self.run),
                   cost=round(rec['cost'] + cr['cost_usd'], 4))

    def generated(self, kind, look='', seed=None, force=False):
        """The run's generated piece for (kind, look): made once, then reused. force=True makes a new version (the fix loop).
        A small prop that comes out under SMALL_FILL of its footprint is tried once more with another seed; the fuller one is kept."""
        rec = self._generate(kind, look, seed, force)
        spec = self.sizes[kind]
        bad = lambda r: (fill_kind(spec, self.reg) and r.get('fill', 1) < SMALL_FILL) or bool(r.get('box'))
        if rec and bad(rec) and not rec.get('retried') and self.can_spend():
            first = dict(rec)
            again = self._generate(kind, look, rec['seed'] + 100, True)
            rank = lambda r: (bool(r.get('box')), -r.get('fill', 0))     # no box first, then the fuller one
            if again and rank(again) > rank(first):
                self.chosen[f'gen:{kind}|{look}'] = first
                rec = first
            else:
                rec = again or first
            rec['retried'] = True
            self.save()
        return rec

    def _generate(self, kind, look='', seed=None, force=False):
        gkey = f'gen:{kind}|{look}'
        if gkey in self.chosen and not force and os.path.exists(self.abs(self.chosen[gkey]['src'])): return self.chosen[gkey]
        spec = self.sizes[kind]
        if gkey in self.failed or self.no_money: return self.chosen.get(gkey)    # tried once in this build already
        if not self.can_spend():
            self.notes.append(f'{kind}{" (" + look + ")" if look else ""}: no piece; budget ${self.budget:.2f} reached (spent ${self.spent():.2f})')
            return self.chosen.get(gkey)
        g = self.reg['generator']
        words = look or g['kinds'].get(kind) or spec.get('examples', kind).split(',')[0]
        tier = self.reg.get('tiers', {}).get(spec.get('tier') or ('home' if is_building(spec) else 'prop'), '')
        prompt = f"{words}, {tier + ', ' if tier else ''}{self.style}, {g['small_suffix'] if fill_kind(spec, self.reg) else g['suffix']}"
        if is_building(spec): prompt += ', ' + g['building']
        fw, fh = spec['w'] * T, spec['h'] * T
        gw, gh = min(512, max(g['min_px'], fw)), min(512, max(g['min_px'], fh))
        if g.get('keep_aspect'):     # generate at the footprint's shape (a 2x3 bed at 64x96, not 64x64), a whole multiple of it
            m = -(-g['min_px'] // min(fw, fh))
            gw, gh = min(512, fw * m), min(512, fh * m)
        sc = g.get('gen_scale', {}).get(kind)      # optional, per kind: generate at this times the size (RD draws some kinds with wide margins,
        if sc:                                      # so a 1.5x frame comes out at the footprint after the trim, k=1); multiples of 8, min_px..512
            gw, gh = (max(g['min_px'], min(512, int(v * sc) // 8 * 8)) for v in (gw, gh))
        prev = self.chosen.get(gkey)
        seed = seed if seed is not None else (g.get('seed', 11) + (len(prev.get('versions', [])) + 1 if prev else 0))
        pid = (kind + ('-' + ''.join(ch if ch.isalnum() else '-' for ch in look.lower())[:24] if look else '')).strip('-')
        newdir = os.path.join(self.dir, 'new')
        cmd = [sys.executable, RDGEN, kind, pid, g['prompt_style'], str(gw), str(gh), prompt, f'seed={seed}',
               f'cutbg={"true" if g.get("cutbg") else "false"}', f'cat_kind={kind}', f'region={self.reg["region"]}',
               'tags=' + self.reg['region'], '--out', newdir]
        self.log(f'  generating {kind} ({gw}x{gh}, seed {seed}) ...')
        frag_p = os.path.join(newdir, 'index-fragment.json')
        before = len(json.load(open(frag_p))) if os.path.exists(frag_p) else 0
        r = subprocess.run(cmd, capture_output=True, text=True)
        frag = json.load(open(frag_p)) if os.path.exists(frag_p) else []
        if r.returncode != 0 or len(frag) <= before:
            msg = (r.stdout + r.stderr).strip()[-200:]
            self.notes.append(f'{kind}: generation failed: {msg}')
            self.failed.add(gkey)
            if 'insufficient_balance' in msg:
                self.no_money = True
                self.notes.append('Retro Diffusion says the account has not enough balance: no more pieces are generated in this build')
            return prev
        ent = frag[-1]
        cost = float(ent.get('cost_usd') or PRICE)
        with open(os.path.join(self.run, 'cost.jsonl'), 'a') as f:
            f.write(json.dumps({'ts': time.strftime('%Y-%m-%dT%H:%M:%S'), 'what': f'piece {kind} {ent["file"]}', 'cost_usd': cost,
                                'size': f'{gw}x{gh}', 'seed': seed}) + '\n')
        raw = load(os.path.join(newdir, ent['file']))
        if g.get('flat_shadow_cut'): raw = flat_shadow_cut(raw)     # optional: a flat dark cast shadow beside the piece
        orig = os.path.join(newdir, os.path.dirname(ent['file']), 'orig', os.path.basename(ent['file']))
        im, k = fit(raw, fw, fh, clean=bool(g.get('despeckle')), shadows=bool(g.get('shadow_cut')),
                    bg=orig_bg(orig) if g.get('despeckle') else None)
        fid = os.path.splitext(os.path.basename(ent['file']))[0]
        box = box_reason(orig, im) if g.get('box_check') else ''
        rec = {'src': self._store_fit('gen-' + fid, im), 'origin': 'generated', 'id': fid, 'raw': os.path.relpath(os.path.join(newdir, ent['file']), self.run),
               'k': k, 'cost': cost, 'seed': seed, 'prompt': prompt, 'kind': kind, 'look': look, 'fill': round(fill_share(im, dict(spec, _kind=kind), self.reg), 2),
               'box': box,
               'versions': (prev.get('versions', []) + [{k2: prev[k2] for k2 in ('src', 'raw', 'seed', 'k') if k2 in prev}]) if prev else []}
        self._door(rec, im, spec)
        if restyle.applies(self.reg.get('restyle'), kind, is_building(spec)): self._restyle(rec, words, im)
        if force and prev: rec['candidate_of'] = gkey
        self.chosen[gkey] = rec
        self.save()
        return rec
