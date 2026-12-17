#!/usr/bin/env python3
"""reach_check.py: can Rowan walk to everything a chapter puts on its maps? (the author, 9 Dec: "a check of the places in the
chapter 1 map the character should be able to walk").

For each map the chapter uses: the walk layer (1 walk, 4 door; 2 solid, 3 water), a flood fill from every way in (the map's own
doors and exits, and the spots other maps' doors lead to), then each named place (spot, door, exit) and each person, thing and
trigger the chapter puts there, by "map#spot". A person or thing is fine when Rowan can reach a square next to it (he talks or
looks from beside); a spot he must step on (an arrival, a door's "out") must itself be reachable.

    python3 tools/maps/reach_check.py 1 [--content cinderking]       exit 1 when anything is out of reach
"""
import json, os, re, sys, glob
from collections import deque
REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ch = sys.argv[1] if len(sys.argv) > 1 else '1'
game = os.path.join(REPO, 'cinderking')
story = json.load(open(f'{game}/data/story/{ch}.json'))
MAPS = {}
for f in glob.glob(f'{game}/data/maps/*.tmj'):
    t = json.load(open(f)); mid = os.path.basename(f)[:-4]
    walk = next(l for l in t['layers'] if l['name'] == 'walk'); W, H = t['width'], t['height']
    places = []
    for l in t['layers']:
        for o in l.get('objects', []):
            props = {p['name']: p['value'] for p in o.get('properties', [])}
            places.append(dict(name=o['name'], type=o['type'], x=int(o['x'] // 16), y=int(o['y'] // 16),
                               w=max(1, int(o.get('width', 16) // 16)), h=max(1, int(o.get('height', 16) // 16)), **props))
    MAPS[mid] = dict(W=W, H=H, d=walk['data'], places=places)
ok = lambda m, x, y: 0 <= x < m['W'] and 0 <= y < m['H'] and m['d'][y * m['W'] + x] in (1, 4)
def cells(p): return [(p['x'] + i, p['y'] + j) for i in range(p['w']) for j in range(p['h'])]
# which maps does the chapter use?
txt = json.dumps(story); used = set()
for m in re.findall(r'"([a-z0-9-]+)#[a-z0-9-]+"', txt): used.add(m)
for m in re.findall(r'"map": "([a-z0-9-]+)"', txt): used.add(m)
used = sorted(m for m in used if m in MAPS)
# arrivals into each map: other maps' doors "to"
arrive = {m: set() for m in MAPS}
for mid, m in MAPS.items():
    for p in m['places']:
        if p.get('to') and '#' in str(p['to']):
            tm, ts = p['to'].split('#'); arrive.setdefault(tm, set()).add(ts)
bad = 0
for mid in used:
    m = MAPS[mid]; byname = {}
    for p in m['places']: byname.setdefault(p['name'], []).append(p)
    seeds = []
    for p in m['places']:
        if p['type'] in ('door', 'exit'):
            if p.get('out'): x, y = map(int, p['out'].split(',')); seeds.append((x, y))
            seeds += [c for c in cells(p) if ok(m, *c)]
        if p['name'] in arrive.get(mid, ()) : seeds += [c for c in cells(p) if ok(m, *c)]
    seen = set(s for s in seeds if ok(m, *s)); q = deque(seen)
    while q:
        x, y = q.popleft()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            n = (x + dx, y + dy)
            if n not in seen and ok(m, *n): seen.add(n); q.append(n)
    probs = []
    if not seen: probs.append('no way in at all (no door, exit or arrival on a walkable square)')
    def near(c): return any((c[0] + dx, c[1] + dy) in seen for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
    counter = set(c for p in m['places'] if p['type'] == 'counter' for c in cells(p))
    def across(c):   # a person behind a counter (one or two counter cells, A2 amendment 27 Nov) is talked to across it
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            a1, a2, a3 = [(c[0] + k * dx, c[1] + k * dy) for k in (1, 2, 3)]
            if a1 in counter and (a2 in seen or (a2 in counter and a3 in seen)): return True
        return False
    for p in m['places']:
        if p['type'] == 'zone': continue
        cs = cells(p); on = any(c in seen for c in cs)
        if p['name'] in arrive.get(mid, ()) and not on: probs.append(f'arrival spot "{p["name"]}" at {cs[0]} is not walkable/reachable')
        elif p['type'] in ('door', 'exit') and not (on or any(near(c) for c in cs)): probs.append(f'{p["type"]} "{p["name"]}" at {cs[0]} cannot be reached')
        if p.get('out'):
            x, y = map(int, p['out'].split(','))
            if (x, y) not in seen: probs.append(f'door "{p["name"]}": its way out {x},{y} is not reachable')
    # people, things, triggers by map#spot
    for kind in ('places', 'things', 'triggers'):
        for e in story.get(kind, []):
            at = e.get('at') or ''
            if not at.startswith(mid + '#'): continue
            spot = at.split('#')[1]; ps = byname.get(spot)
            label = e.get('who') or e.get('id') or kind
            if kind == 'things' and not e.get('says'): continue   # a picture only (a shield back on its hook): nothing to walk to
            if not ps: probs.append(f'{kind[:-1]} {label}: spot "{spot}" is not on the map'); continue
            cs = cells(ps[0])
            must_step = kind == 'triggers' or e.get('on') == 'step'
            if must_step and not any(c in seen for c in cs): probs.append(f'{label}: Rowan must step on {spot} {cs[0]}, which he cannot reach')
            elif not must_step and not any(c in seen or near(c) or across(c) for c in cs): probs.append(f'{label} at {spot} {cs[0]}: no reachable square next to it')
    for e in story.get('triggers', []):
        if e.get('map') != mid or not e.get('near'): continue
        ps = byname.get(e['near']); r = int(e.get('within', 1))
        if not ps: probs.append(f'trigger {e.get("id")}: spot "{e["near"]}" is not on the map'); continue
        cx, cy = ps[0]['x'], ps[0]['y']
        if not any(abs(x - cx) <= r and abs(y - cy) <= r for x, y in seen): probs.append(f'trigger {e.get("id")}: no reachable square within {r} of {e["near"]}')
    n_walk = sum(1 for v in m['d'] if v in (1, 4))
    cut = n_walk - len(seen)
    print(f'{mid}: {len(seen)} squares reachable of {n_walk} walkable' + (f' ({cut} walkable but cut off)' if cut else '') + ('' if probs else ': all fine'))
    for p in probs: print('   - ' + p)
    bad += len(probs)
sys.exit(1 if bad else 0)
