"""catalogue.py: what the map machine knows before it looks at an area.

Reads: art/library/sizes.json (the size catalogue: w, h, base_h, over_rows, door per kind), art/library/index.json (the art library,
with cat_kind and region per piece), art/machine/regions/<region>.json (a region's style file), a walk grid (the game's MAPS rows, e.g.
the CK89 brindlemere.json). Writes nothing.
"""
import json, os

MACHINE = os.path.dirname(os.path.abspath(__file__))
ART = os.path.dirname(MACHINE)
LIB = os.path.join(ART, 'library')
REPO = os.path.dirname(ART)
T = 16

# library statuses that keep a piece out of the machine's choice
NOT_USABLE = ('test', 'rejected', 'superseded', 'reference', 'run piece', 'do not use')


def sizes():
    return json.load(open(os.path.join(LIB, 'sizes.json')))['kinds']


def _merge(base, over):
    """Deep merge for region files: dicts merge key by key, anything else (lists, strings, numbers) is replaced."""
    out = dict(base)
    for k, v in over.items():
        out[k] = _merge(base[k], v) if isinstance(v, dict) and isinstance(base.get(k), dict) else v
    return out


def region(name):
    """A region's style file. A file with "extends": "<other region>" starts from that file (e.g. interior-house extends
    interior-base) and overrides it key by key; files without it are read as they are."""
    d = json.load(open(os.path.join(MACHINE, 'regions', name + '.json')))
    if d.get('extends'):
        d = _merge(region(d['extends']), d)
    return d


def library():
    return json.load(open(os.path.join(LIB, 'index.json')))


def usable(e):
    st = str(e.get('status') or '')
    return not any(st.startswith(s) for s in NOT_USABLE) and str(e.get('file', '')).endswith('.png') \
        and os.path.exists(os.path.join(LIB, e['file']))


def is_building(spec):
    return spec.get('door') == 'front-centre'


class Grid:
    """The walk grid: H strings of W symbols ('.' floor, 'G' tall grass, 'T' solid, 'W' water, 'D' door), its exits, and the
    plan's roads (a set of cells). Cell classes are what the rules check kinds against (regions/<r>.json stand_on)."""

    def __init__(self, rows, exits=None):
        self.rows = list(rows)
        self.H, self.W = len(rows), len(rows[0])
        assert all(len(r) == self.W for r in rows), 'grid rows differ in length'
        self.exits = exits or {}
        self.road = set()

    def c(self, x, y):
        return self.rows[min(max(y, 0), self.H - 1)][min(max(x, 0), self.W - 1)]

    def inside(self, x, y):
        return 0 <= x < self.W and 0 <= y < self.H

    def walkable(self, x, y):
        return self.c(x, y) in '.GD'

    def border(self, x, y):
        return x in (0, self.W - 1) or y in (0, self.H - 1)

    def classes(self, x, y):
        c = self.c(x, y)
        k = {'.': {'floor'}, 'G': {'tall'}, 'T': {'solid'}, 'W': {'water'}, 'D': {'door'}}.get(c, {'void'})
        if c != 'W' and any(self.inside(x + i, y + j) and self.c(x + i, y + j) == 'W' for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))):
            k.add('bank')
        if c in '.GD' and self.border(x, y): k.add('exit')
        if (x, y) in self.road: k.add('road')
        return k

    def solid_cells(self):
        return [(x, y) for y in range(self.H) for x in range(self.W) if self.rows[y][x] == 'T']

    def doors(self):
        return [(x, y) for y in range(self.H) for x in range(self.W) if self.rows[y][x] == 'D']


def load_grid(path):
    """A walk grid JSON with "rows" (and optional "exits", "warps"), as the game reads it (data/brindlemere.json)."""
    d = json.load(open(path))
    return d
