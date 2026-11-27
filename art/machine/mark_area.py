#!/usr/bin/env python3
"""mark_area.py: mark a painted OUTDOOR area for the engine (mark_room.py's approach, extended for outdoors). A whole-map painting
(e.g. board/designs/painted-map-test/whole-map, patched in art/machine/out/<area>/pNN-painted) is marked afterwards from the painting,
with the marks written into art/machine/areas/<id>.json:

  run        the run folder holding result.png (the painting at game size)
  base       the machine run the painting was made from (its doors, exits, gate, fields and over layer are the starting point)
  water      water cells found from the painting's own colours (a cell is water when >= `min` of its pixels are water-blue),
             then `walk` / `water` cell lists override the finder where the eye disagrees
  keep_base_solid  the base grid's solid cells (trunks, walls, fences, props, the edge woods) are kept, minus `open`
  solid_boxes {name: [x0, y0, x1, y1]} inclusive cell boxes made solid whole: every building's whole picture (roof, chimneys, spire)
             except its door cell (the author found Rowan on the chapel roof, 27 Nov), reed clumps (solid and on the ground)
  solid / open  single cells
  doors      {name: [x, y]} and access {name: [x, y]} (default: the base layers.json); exits, gate cells, fields likewise
  spots      the story's spots {name: [x, y]} (every name the story pack uses)
  paths      the path check (author 27 Nov: "lets make sure all paths are walkable"): {"min": 0.5, "share": 0.5, "start": "rowan",
             "allow_solid": {name: [x0, y0, x1, y1]}}. The road colours are sampled from the painting at the base run's road cells
             (plan.json road_cells that are walk in the base grid): a colour is road when >= `share` of its pixels on walk cells fall on
             those road cells. A cell is path when more than `min` of its pixels are road-coloured. Every path cell must be walk (or a
             door) and reachable from Rowan's start (door `start`'s access, gate open), unless it lies in a building, wall, fence or
             gate box (solid_boxes named house:, wall:, fence:, gate:) or an allow_solid box. A solid path cell is reported with the
             rule that made it solid (a crown or reed box spilling onto the road: shrink the box to the trunk / the clump).
  over       {"stencil": base over.png, "clear": [[x0, y0, x1, y1], ...] px boxes taken OUT of the stencil (reeds, low plants)}:
             the over layer is the painting itself cut through the stencil, so roofs and treetops draw over Rowan.

    uv run --with pillow --with numpy python3 art/machine/mark_area.py <id>

Writes into the run: maps-rows.json, layers.json, check-layers.json, plan.json, over.png, run.json (what export_tmj.py reads), walk.png
(2x: red solid, blue water, yellow doors, green access, cyan exits, orange gate, white spots, wheat zones outlined, brown dots the
walkable path cells, a magenta frame a path cell that is solid), grid.txt and roads.json (the path check);
and the places file tools/maps/places/<places>.json (marks `places`, never the area's current places file unless named).
Checks: every door's access walkable, every door reachable from every exit, the east exit cut off with the gate shut, every spot on
a walkable cell reachable from the west exit (or listed in spots_on_solid with a reason); the path check above, written to the run's
roads.json; and the reverse: no walk cell on the painting's water, no walk cell inside a building, wall, fence or gate box (its door
aside), and no walk cell Rowan can reach on the map's edge that is not an exit.
"""
import json, os, shutil, sys
from collections import deque

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))
T = 16


def water_px(a):
    r, g, b = a[..., 0].astype(int), a[..., 1].astype(int), a[..., 2].astype(int)
    return (b > r + 18) & (b >= g - 3) & (b > 110)


def main():
    aid = sys.argv[1]
    m = json.load(open(os.path.join(HERE, 'areas', aid + '.json')))
    run, base = os.path.join(HERE, m['run']), os.path.join(HERE, m['base'])
    img = np.asarray(Image.open(os.path.join(run, 'result.png')).convert('RGB'))
    H, W = img.shape[0] // T, img.shape[1] // T
    brows = json.load(open(os.path.join(base, 'maps-rows.json')))['rows']
    blay = json.load(open(os.path.join(base, 'layers.json')))
    bchk = json.load(open(os.path.join(base, 'check-layers.json')))
    bplan = json.load(open(os.path.join(base, 'plan.json')))
    doors = m.get('doors') or blay['doors']; access = m.get('access') or blay['access']
    exits = m.get('exits') or blay['exits']; gate = m.get('gate') or bchk['gate blocking cells']
    fields = m.get('fields') or bplan['fields']

    # ---- water from the painting ----
    wp = water_px(img)
    frac = wp.reshape(H, T, W, T).mean(axis=(1, 3))
    grid = [['.'] * W for _ in range(H)]
    why = [[''] * W for _ in range(H)]          # the rule that last set each cell (the path check names it)

    def put(x, y, ch, rule): grid[y][x] = ch; why[y][x] = rule
    for y in range(H):
        for x in range(W):
            if frac[y, x] >= m['water'].get('min', 0.5): put(x, y, 'W', 'water (painting)')
    for x, y in m['water'].get('walk', []): put(x, y, '.', 'water.walk')
    for x, y in m['water'].get('water', []): put(x, y, 'W', 'water.water')
    # ---- solids ----
    if m.get('keep_base_solid', True):
        for y in range(H):
            for x in range(W):
                if brows[y][x] in 'TD' and grid[y][x] != 'W': put(x, y, 'T', 'keep_base_solid (base grid)')
    for name, (x0, y0, x1, y1) in m.get('solid_boxes', {}).items():
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1): put(x, y, 'T', f'solid_boxes "{name}"')
    for x, y in m.get('solid', []): put(x, y, 'T', 'solid')
    for x, y in m.get('open', []): put(x, y, '.', 'open')
    for x, y in gate: put(x, y, '.', 'gate')
    for n, (x, y) in doors.items(): grid[y][x] = 'D'
    for n, (x, y) in access.items():
        if grid[y][x] != '.': sys.exit(f'mark_area: door {n}: access {x},{y} is "{grid[y][x]}", not walkable')
    rows = [''.join(r) for r in grid]

    # ---- checks ----
    def reach(start, shut):
        seen = {tuple(start)}; q = deque([tuple(start)])
        while q:
            x, y = q.popleft()
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                X, Y = x + dx, y + dy
                if 0 <= X < W and 0 <= Y < H and (X, Y) not in seen and rows[Y][X] == '.' and not (shut and [X, Y] in gate):
                    seen.add((X, Y)); q.append((X, Y))
        return seen
    problems = []
    for n, cells in exits.items():
        for x, y in cells:
            if rows[y][x] != '.': problems.append(f'exit {n} cell {x},{y} is "{rows[y][x]}"')
    west = reach(exits['west'][0], False)
    for n, c in access.items():
        if tuple(c) not in west: problems.append(f'door {n} not reachable from the west exit')
    for n, cells in exits.items():
        if tuple(cells[0]) not in west: problems.append(f'exit {n} not reachable from the west exit')
    shut = reach(exits['west'][0], True)
    if 'east' in exits and tuple(exits['east'][0]) in shut: problems.append('east exit reachable with the gate shut')
    for n, (x, y) in m['spots'].items():
        if (x, y) not in west and n not in m.get('spots_on_solid', {}):
            problems.append(f'spot {n} {x},{y} is "{rows[y][x]}" and not reachable')

    # ---- paths: every painted path cell walkable and reachable from Rowan's start ----
    pm = m.get('paths', {})
    key = (img[..., 0].astype(np.int64) << 16) | (img[..., 1].astype(np.int64) << 8) | img[..., 2]
    uniq, inv = np.unique(key, return_inverse=True)
    inv = inv.reshape(H, T, W, T).transpose(0, 2, 1, 3).reshape(H, W, T * T)
    known = set(map(tuple, bplan.get('road_cells', [])))
    on_road, on_walk = np.zeros(len(uniq)), np.zeros(len(uniq))
    for y in range(H):
        for x in range(W):
            if brows[y][x] != '.' or frac[y, x] >= m['water'].get('min', 0.5): continue
            c = np.bincount(inv[y, x], minlength=len(uniq))
            on_walk += c
            if (x, y) in known: on_road += c
    is_road = (on_road >= pm.get('share', 0.5) * np.maximum(on_walk, 1)) & (on_road >= 20)
    road_frac = is_road[inv].mean(axis=2)
    path = {(x, y) for y in range(H) for x in range(W) if road_frac[y, x] > pm.get('min', 0.5)}
    fixed = (('house:', 'wall:', 'fence:', 'gate:'))
    exempt_boxes = {n: b for n, b in m.get('solid_boxes', {}).items() if n.startswith(fixed)}
    exempt_boxes.update(pm.get('allow_solid', {}))
    in_box = lambda x, y, b: b[0] <= x <= b[2] and b[1] <= y <= b[3]
    exempt_of = lambda x, y: next((n for n, b in exempt_boxes.items() if in_box(x, y, b)), None)
    start = tuple(access[pm.get('start', 'rowan')])
    from_start = reach(start, False)
    path_solid, path_cut, path_exempt = [], [], {}
    for x, y in sorted(path, key=lambda c: (c[1], c[0])):
        ch = rows[y][x]
        if ch == 'D': continue
        if ch != '.':
            n = exempt_of(x, y)
            if n: path_exempt.setdefault(n, []).append([x, y]); continue
            path_solid.append([x, y]); problems.append(f'path cell {x},{y} is "{ch}" (made so by {why[y][x]})')
        elif (x, y) not in from_start:
            path_cut.append([x, y]); problems.append(f'path cell {x},{y} is walk but cut off from Rowan\'s start {start}')
    # ---- the reverse: no walking on water, through a wall or off the map ----
    for y in range(H):
        for x in range(W):
            if rows[y][x] != '.': continue
            if frac[y, x] >= m['water'].get('min', 0.5) and [x, y] not in m['water'].get('walk', []):
                problems.append(f'walk cell {x},{y} is water in the painting (made so by {why[y][x]})')
            n = next((n for n, b in m.get('solid_boxes', {}).items() if n.startswith(fixed) and in_box(x, y, b)), None)
            if n and [x, y] not in gate: problems.append(f'walk cell {x},{y} inside "{n}" (made so by {why[y][x]})')
            if (x, y) in from_start and (x in (0, W - 1) or y in (0, H - 1)) and not any([x, y] in c for c in exits.values()):
                problems.append(f'walk cell {x},{y} on the map\'s edge is not an exit')
    colours = ['#%06x' % int(uniq[i]) for i in np.nonzero(is_road)[0]]
    json.dump({'note': 'the path check of art/machine/mark_area.py: road colours sampled at the base run\'s road cells; a cell is path '
               'when more than `min` of its pixels are road-coloured', 'min': pm.get('min', 0.5), 'colours': colours,
               'start': list(start), 'path_cells': len(path), 'solid': path_solid, 'cut_off': path_cut, 'exempt': path_exempt},
              open(os.path.join(run, 'roads.json'), 'w'), indent=1)
    print(f'paths: {len(colours)} road colours, {len(path)} path cells, {len(path_solid)} solid, {len(path_cut)} cut off, '
          f'{sum(map(len, path_exempt.values()))} in buildings/walls/gates')
    if problems:
        print('PROBLEMS:\n  ' + '\n  '.join(problems))

    # ---- write the run files ----
    json.dump({'map': aid, 'note': m['note_rows'], 'rows': rows}, open(os.path.join(run, 'maps-rows.json'), 'w'), indent=1)
    json.dump({'note': f'doors, access cells and exits of the painted map (art/machine/areas/{aid}.json)', 'doors': doors,
               'access': access, 'exits': exits}, open(os.path.join(run, 'layers.json'), 'w'), indent=1)
    json.dump({'gate blocking cells': gate, 'every door reachable from every exit': not any('reachable' in p for p in problems)},
              open(os.path.join(run, 'check-layers.json'), 'w'), indent=1)
    json.dump({'fields': fields}, open(os.path.join(run, 'plan.json'), 'w'), indent=1)
    open(os.path.join(run, 'grid.txt'), 'w').write(
        '    ' + ''.join(str(x // 10) for x in range(W)) + '\n    ' + ''.join(str(x % 10) for x in range(W)) + '\n'
        + '\n'.join(f'{y:2d}  {r}' for y, r in enumerate(rows)) + '\n')
    rj = {'map': aid, 'made_by': 'art/machine/mark_area.py', 'marks': f'art/machine/areas/{aid}.json', 'base': m['base']}
    rjp = os.path.join(run, 'run.json')
    if os.path.exists(rjp): rj = {**json.load(open(rjp)), **rj}
    json.dump(rj, open(rjp, 'w'), indent=1)

    # ---- over layer: the painting cut through the stencil, minus the cleared boxes ----
    ov = m.get('over')
    if ov:
        st = np.asarray(Image.open(os.path.join(HERE, ov['stencil'])).convert('RGBA'))[..., 3] >= 128
        st = st.copy()
        for x0, y0, x1, y1 in ov.get('clear', []): st[y0:y1 + 1, x0:x1 + 1] = False
        for x0, y0, x1, y1 in ov.get('add', []): st[y0:y1 + 1, x0:x1 + 1] = True
        rgba = np.dstack([img * st[..., None], (st * 255).astype(np.uint8)]).astype(np.uint8)   # clear pixels are 0,0,0,0
        Image.fromarray(rgba, 'RGBA').save(os.path.join(run, 'over.png'))

    # ---- walk view at 2x ----
    Z = 2
    v = Image.fromarray(img).resize((W * T * Z, H * T * Z), Image.NEAREST).convert('RGBA')
    lay = np.zeros((H * T * Z, W * T * Z, 4), np.uint8)
    col = {'T': (220, 30, 30, 70), 'W': (40, 110, 255, 70), 'D': (255, 220, 0, 130)}
    for y in range(H):
        for x in range(W):
            c = col.get(rows[y][x])
            if [x, y] in access.values(): c = (40, 230, 80, 110)
            if [x, y] in gate: c = (255, 140, 0, 140)
            if any([x, y] in cs for cs in exits.values()): c = (0, 230, 230, 130)
            if c: lay[y * T * Z:(y + 1) * T * Z, x * T * Z:(x + 1) * T * Z] = c
    for y in range(H + 1): lay[min(y * T * Z, H * T * Z - 1), :] = (255, 255, 255, 40)
    for x in range(W + 1): lay[:, min(x * T * Z, W * T * Z - 1)] = (255, 255, 255, 40)
    for x0, y0, x1, y1 in fields:
        X0, Y0, X1, Y1 = x0 * T * Z, y0 * T * Z, (x1 + 1) * T * Z - 1, (y1 + 1) * T * Z - 1
        for t in range(3):
            lay[Y0 + t, X0:X1] = lay[Y1 - t, X0:X1] = (255, 255, 0, 220); lay[Y0:Y1, X0 + t] = lay[Y0:Y1, X1 - t] = (255, 255, 0, 220)
    for x, y in path:
        if rows[y][x] == '.':
            cx, cy = x * T * Z + T * Z // 2, y * T * Z + T * Z // 2
            lay[cy - 2:cy + 2, cx - 2:cx + 2] = (120, 60, 0, 230)
    for x, y in path_solid:
        X0, Y0 = x * T * Z, y * T * Z
        for t in range(3):
            lay[Y0 + t, X0:X0 + T * Z] = lay[Y0 + T * Z - 1 - t, X0:X0 + T * Z] = (255, 0, 255, 255)
            lay[Y0:Y0 + T * Z, X0 + t] = lay[Y0:Y0 + T * Z, X0 + T * Z - 1 - t] = (255, 0, 255, 255)
    for n, (x, y) in m['spots'].items():
        cx, cy = x * T * Z + T * Z // 2, y * T * Z + T * Z // 2
        lay[cy - 5:cy + 6, cx - 5:cx + 6] = (0, 0, 0, 255); lay[cy - 3:cy + 4, cx - 3:cx + 4] = (255, 255, 255, 255)
    v = Image.alpha_composite(v, Image.fromarray(lay, 'RGBA'))
    v.convert('RGB').save(os.path.join(run, 'walk.png'))

    # ---- places file ----
    places = {'places': 1, 'note': m['note_places'], 'id': aid.split('-')[0] if m.get('id') is None else m['id'],
              'name': m['name'], 'to': m['to'], 'block': m['block'], 'fields': m['fields_zone'], 'spots': m['spots']}
    out = os.path.join(REPO, 'tools', 'maps', 'places', m['places'] + '.json')
    json.dump(places, open(out, 'w'), indent=1)
    print(out, os.path.join(run, 'walk.png'), f'{sum(r.count("T") for r in rows)} solid, {sum(r.count("W") for r in rows)} water')
    return 1 if problems else 0


if __name__ == '__main__':
    sys.exit(main())
