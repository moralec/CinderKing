#!/usr/bin/env python3
"""Export one map machine run as the engine's map file (engine v2, APPENDIX-A section A2; DESIGN 6.2).

    python3 -I tools/maps/export_tmj.py <run dir> --places tools/maps/places/<id>.json --out <game root>

Writes, under the game root (the shape of a game folder, cinderking/):

    data/maps/<id>.tmj         Tiled JSON 1.10: image layer "ground" (the run's result.png, whole), tile layer "walk"
                               (1 walk, 2 solid, 3 water, 4 door; never drawn), image layer "over" (the run's over.png),
                               object group "places" (door, exit, block, zone, counter, spot objects, in pixels as Tiled writes them)
    data/maps/walk.png         the four-colour tileset so the Tiled editor can show the walk grid (the game never loads it)
    assets/maps/<id>.png       result.png, copied byte for byte
    assets/maps/<id>-over.png  over.png, copied byte for byte

Image paths in the .tmj are relative to the .tmj, as Tiled resolves them (../../assets/maps/<id>.png); the engine's loader
resolves them the same way.

What the run gives:
  maps-rows.json  the grid ('.' walk, 'G' tall grass = walk, 'T' solid, 'W' water, 'D' door)
  layers.json     (outdoor areas) doors {name: [x, y]}, access {name: [x, y]} (the cell in front), exits {name: [[x, y], ...]}
  check-layers.json  "gate blocking cells" [[x, y], ...] (the drawn gate)
  plan.json       fields [[x0, y0, x1, y1], ...] (inclusive cells)
  run.json        "grid": for a room, the grid file whose "door" {x, y} and "arrival" {x, y} are the room's one door
What the places file adds (tools/maps/places/<id>.json): the map's id and name, `to` for the doors that lead somewhere (a door
with no room gets no `to`), the block's name, the fields' zone name, and the story's spots {name: [x, y]}, and `ways` (a door's, exit's or block's own `until` and `shut`). A room may also name
doors the run does not know (and `zones` {name: [[x0, y0, x1, y1], ...]}: named encounter zones, 5 Dec): `doors` {name: {"at": [x, y], "out": [x, y], "dir": "up"}} (a second cell of a wide doorway, the
cellar stairs; `dir` is the one arrow key that enters it, A2), and `solid` [[x, y], ...]: floor cells of the run made solid
(the top row of the stairs, so Rowan never walks onto them from the side); `walk` [[x, y], ...]: solid cells made walkable
(a bench, the top rows of a roof copied onto over.png so Rowan walks behind it; the author, 29 Nov). `counters` [[x, y], ...]: the solid cells of a bar or
counter, written as `counter` objects (one per row run of cells, all named "counters"): A facing one talks to the person on its
far side (A2, amendment of 27 Nov).

A machine tool (Claude writes it, not a card). Nothing is guessed: a missing or contradictory input stops the export with a
line naming it.
"""
import argparse
import json
import os
import shutil
import struct
import sys
import zlib

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TILE = 16
KIND = {'.': 1, 'G': 1, 'T': 2, 'W': 3, 'D': 4}
DIRS = ('up', 'down', 'left', 'right')


def die(msg):
    sys.exit(f'export_tmj: {msg}')


def read(path, need=True):
    if not os.path.exists(path):
        if need:
            die(f'missing {path}')
        return None
    with open(path, encoding='utf-8') as f:
        return json.load(f)


def prop(name, value):
    return {'name': name, 'type': 'string', 'value': value}


def rect(name, kind, x0, y0, x1, y1):
    """An object covering the cells x0..x1, y0..y1 (inclusive)."""
    return {'name': name, 'type': kind, 'x': x0 * TILE, 'y': y0 * TILE,
            'width': (x1 - x0 + 1) * TILE, 'height': (y1 - y0 + 1) * TILE}


def cells_rect(name, kind, cells):
    xs = [c[0] for c in cells]; ys = [c[1] for c in cells]
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    if (x1 - x0 + 1) * (y1 - y0 + 1) != len({tuple(c) for c in cells}):
        die(f'{kind} "{name}": its cells {cells} are not one rectangle')
    return rect(name, kind, x0, y0, x1, y1)


def png_walk(path):
    """The four-tile tileset (walk green, solid grey, water blue, door tan), 64 x 16, RGBA."""
    cols = [(96, 160, 96, 255), (60, 60, 60, 255), (64, 96, 200, 255), (200, 170, 90, 255)]
    row = b''.join(bytes(c) * TILE for c in cols)
    raw = b''.join(b'\x00' + row for _ in range(TILE))
    def chunk(tag, data):
        return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data) & 0xFFFFFFFF)
    png = (b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', TILE * 4, TILE, 8, 6, 0, 0, 0))
           + chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b''))
    with open(path, 'wb') as f:
        f.write(png)


def png_size(path):
    with open(path, 'rb') as f:
        head = f.read(24)
    if head[:8] != b'\x89PNG\r\n\x1a\n':
        die(f'{path} is not a PNG')
    return struct.unpack('>II', head[16:24])


def main():
    ap = argparse.ArgumentParser(description='Export a map machine run as data/maps/<id>.tmj (engine v2, A2).')
    ap.add_argument('run', help='the run folder, e.g. art/machine/out/brindlemere/r04')
    ap.add_argument('--places', required=True, help='tools/maps/places/<id>.json')
    ap.add_argument('--out', required=True, help='the game root to write data/maps/ and assets/maps/ under')
    a = ap.parse_args()

    run = os.path.abspath(a.run)
    places = read(a.places)
    if places.get('places') != 1:
        die(f'{a.places}: wants "places": 1')
    mid, mname = places.get('id'), places.get('name')
    if not mid or not mname:
        die(f'{a.places}: wants "id" and "name"')

    rows = read(os.path.join(run, 'maps-rows.json'))['rows']
    h, w = len(rows), len(rows[0])
    if any(len(r) != w for r in rows):
        die('maps-rows.json: rows of different lengths')
    walk = []
    for y, r in enumerate(rows):
        for x, ch in enumerate(r):
            if ch not in KIND:
                die(f'maps-rows.json: unknown letter "{ch}" at {x},{y}')
            walk.append(KIND[ch])
    at = lambda x, y: walk[y * w + x]

    result, over = os.path.join(run, 'result.png'), os.path.join(run, 'over.png')
    if png_size(result) != (w * TILE, h * TILE):
        die(f'result.png is {png_size(result)}, the grid wants {(w * TILE, h * TILE)}')
    has_over = os.path.exists(over)
    if has_over and png_size(over) != (w * TILE, h * TILE):
        die(f'over.png is {png_size(over)}, the grid wants {(w * TILE, h * TILE)}')

    # ---- doors: an outdoor run lists them in layers.json; a room has one door in its grid file ----------------------
    layers = read(os.path.join(run, 'layers.json'), need=False)
    doors = {}   # name -> ((x, y), (out x, out y))
    if layers:
        for name, (x, y) in layers['doors'].items():
            if name not in layers['access']:
                die(f'layers.json: door "{name}" has no access cell')
            doors[name] = ((x, y), tuple(layers['access'][name]))
    else:
        rj = read(os.path.join(run, 'run.json'))
        grid = read(rj.get('grid') or die('run.json: no layers.json and no "grid" file for a room door'))
        d, arr = grid.get('door'), grid.get('arrival')
        if d and arr:
            doors['door'] = ((d['x'], d['y']), (arr['x'], arr['y']))
        elif not places.get('doors'):   # a room with only named doors (the crypt's stairs, 5 Dec) is fine
            die(f'{rj["grid"]}: a room wants "door" and "arrival" (or the places file its doors)')
    dirs = {}
    for name, spec in places.get('doors', {}).items():
        if layers:
            die(f'{a.places}: "doors" is for rooms; an outdoor run lists its doors in layers.json')
        if name in doors and doors[name] != (tuple(spec['at']), tuple(spec['out'])):
            die(f'{a.places}: door "{name}" differs from the run\'s ({doors[name]})')
        doors[name] = (tuple(spec['at']), tuple(spec['out']))
        if spec.get('dir'):
            if spec['dir'] not in DIRS:
                die(f'{a.places}: door "{name}": dir "{spec["dir"]}" is not one of {DIRS}')
            dirs[name] = spec['dir']
    for x, y in places.get('walk', []):     # cells of the run made walkable: benches, the top rows of a roof drawn on over.png
        if at(x, y) != 2:
            die(f'{a.places}: walk {x},{y} is not a solid cell of the run')
        walk[y * w + x] = 1
    for x, y in places.get('solid', []):
        if at(x, y) != 1:
            die(f'{a.places}: solid {x},{y} is not a floor cell of the run')
        walk[y * w + x] = 2
    for name, ((x, y), (ox, oy)) in doors.items():
        if abs(ox - x) + abs(oy - y) != 1:
            die(f'door "{name}": its out cell {ox},{oy} is not next to {x},{y}')
        if at(ox, oy) != 1:
            die(f'door "{name}": its out cell {ox},{oy} is not walkable')
        walk[y * w + x] = 4          # a room's door is '.' in its rows: it is a door cell all the same
    grid_doors = sorted((i % w, i // w) for i, v in enumerate(walk) if v == 4)
    if grid_doors != sorted(c for c, _ in doors.values()):
        die(f'the grid\'s door cells {grid_doors} are not the doors {sorted(c for c, _ in doors.values())}')
    for name in places.get('to', {}):
        if name not in doors:
            die(f'{a.places}: "to" names a door "{name}" the run does not have ({sorted(doors)})')

    objects = []
    for name, ((x, y), (ox, oy)) in doors.items():
        o = {'name': name, 'type': 'door', 'x': x * TILE, 'y': y * TILE, 'width': TILE, 'height': TILE,
             'properties': [prop('out', f'{ox},{oy}')]}
        to = places.get('to', {}).get(name)
        if to:
            o['properties'].append(prop('to', to))
        if name in dirs:
            o['properties'].append(prop('dir', dirs[name]))
        objects.append(o)

    # ---- exits, the gate's block, the fields --------------------------------------------------------------------------
    if layers:
        for name, cells in layers.get('exits', {}).items():
            for x, y in cells:
                if not (x in (0, w - 1) or y in (0, h - 1)):
                    die(f'exit "{name}": {x},{y} is not on the map\'s edge')
            objects.append(cells_rect(name, 'exit', cells))
    checks = read(os.path.join(run, 'check-layers.json'), need=False) or {}
    gate = checks.get('gate blocking cells') or []
    if gate:
        if not places.get('block'):
            die(f'the run has gate blocking cells {gate}; {a.places} wants "block": its name')
        objects.append(cells_rect(places['block'], 'block', gate))
    plan = read(os.path.join(run, 'plan.json'), need=False) or {}
    fields = plan.get('fields') or []
    if fields:
        if not places.get('fields'):
            die(f'the run has fields {fields}; {a.places} wants "fields": their zone name')
        for x0, y0, x1, y1 in fields:
            objects.append(rect(places['fields'], 'zone', x0, y0, x1, y1))

    # ---- named zones from the places file (the Catacombs' wings, 5 Dec): {name: [[x0, y0, x1, y1], ...]} inclusive cells -----
    for name, boxes in places.get('zones', {}).items():
        for x0, y0, x1, y1 in boxes:
            if not (0 <= x0 <= x1 < w and 0 <= y0 <= y1 < h):
                die(f'{a.places}: zone "{name}" box {x0},{y0},{x1},{y1} is outside the map')
            objects.append(rect(name, 'zone', x0, y0, x1, y1))

    # ---- counters: solid cells a person is talked to across (A2 amendment, 27 Nov) -------------------------------------------
    cset = sorted({(x, y) for x, y in places.get('counters', [])}, key=lambda c: (c[1], c[0]))
    for x, y in cset:
        if not (0 <= x < w and 0 <= y < h) or at(x, y) != 2:
            die(f'{a.places}: counter {x},{y} is not a solid cell of the grid')
    runs = []
    for x, y in cset:
        if runs and runs[-1][1] == y and runs[-1][2] == x - 1:
            runs[-1][2] = x
        else:
            runs.append([x, y, x])
    for x0, y, x1 in runs:
        objects.append(rect('counters', 'counter', x0, y, x1, y))

    # ---- spots ---------------------------------------------------------------------------------------------------------
    for name, (x, y) in places.get('spots', {}).items():
        if name in doors or any(o['name'] == name and o['type'] not in ('zone', 'counter') for o in objects):
            die(f'spot "{name}" has the name of a door, exit or block')
        if not (0 <= x < w and 0 <= y < h):
            die(f'spot "{name}" {x},{y} is outside the map')
        objects.append({'name': name, 'type': 'spot', 'x': x * TILE, 'y': y * TILE, 'point': True})
    # ---- ways: a door's, exit's or block's own `until` and `shut` (the engine's map conditions, core/tiled.js step 936) ----
    for name, way in places.get('ways', {}).items():   # {name: {"until": "a, b", "shut": "<texts.json shut line id>"}} (5 Dec)
        hit = [o for o in objects if o['name'] == name and o['type'] in ('door', 'exit', 'block')]
        if not hit:
            die(f'{a.places}: ways names "{name}", which is no door, exit or block of the map')
        for k in ('until', 'shut'):
            if way.get(k):
                hit[0].setdefault('properties', []).append(prop(k, way[k]))
    for i, o in enumerate(objects):
        o['id'] = i + 1

    # ---- write -----------------------------------------------------------------------------------------------------
    out = os.path.abspath(a.out)
    dmaps, amaps = os.path.join(out, 'data', 'maps'), os.path.join(out, 'assets', 'maps')
    os.makedirs(dmaps, exist_ok=True); os.makedirs(amaps, exist_ok=True)
    rel = lambda f: os.path.relpath(os.path.join(amaps, f), dmaps).replace(os.sep, '/')
    layers_out = [{'id': 1, 'type': 'imagelayer', 'name': 'ground', 'image': rel(f'{mid}.png'), 'x': 0, 'y': 0,
                   'opacity': 1, 'visible': True},
                  {'id': 2, 'type': 'tilelayer', 'name': 'walk', 'width': w, 'height': h, 'x': 0, 'y': 0,
                   'opacity': 1, 'visible': False, 'data': walk}]
    if has_over:
        layers_out.append({'id': 3, 'type': 'imagelayer', 'name': 'over', 'image': rel(f'{mid}-over.png'), 'x': 0, 'y': 0,
                           'opacity': 1, 'visible': True})
    layers_out.append({'id': 4, 'type': 'objectgroup', 'name': 'places', 'x': 0, 'y': 0, 'opacity': 1, 'visible': True,
                       'draworder': 'topdown', 'objects': objects})
    made = os.path.relpath(run, REPO) if run.startswith(REPO + os.sep) else run
    tmj = {'type': 'map', 'version': '1.10', 'tiledversion': '1.10.2', 'orientation': 'orthogonal',
           'renderorder': 'right-down', 'width': w, 'height': h, 'tilewidth': TILE, 'tileheight': TILE,
           'infinite': False, 'nextlayerid': 5, 'nextobjectid': len(objects) + 1,
           'properties': [prop('id', mid), prop('name', mname), prop('made', made)],
           'tilesets': [{'firstgid': 1, 'name': 'walk', 'image': 'walk.png', 'imagewidth': TILE * 4, 'imageheight': TILE,
                         'tilewidth': TILE, 'tileheight': TILE, 'tilecount': 4, 'columns': 4}],
           'layers': layers_out}
    with open(os.path.join(dmaps, f'{mid}.tmj'), 'w', encoding='utf-8') as f:
        json.dump(tmj, f, separators=(',', ':'))
        f.write('\n')
    png_walk(os.path.join(dmaps, 'walk.png'))
    shutil.copyfile(result, os.path.join(amaps, f'{mid}.png'))
    if has_over:
        shutil.copyfile(over, os.path.join(amaps, f'{mid}-over.png'))
    # the pictures losslessly smaller (squeeze_png.py; needs Pillow, so through uv; engine audit, 13 Dec)
    pics = [os.path.join(amaps, f'{mid}.png')] + ([os.path.join(amaps, f'{mid}-over.png')] if has_over else [])
    if shutil.which('uv'):
        import subprocess
        subprocess.run(['uv', 'run', '-q', '--with', 'pillow', 'python3',
                        os.path.join(os.path.dirname(os.path.abspath(__file__)), 'squeeze_png.py')] + pics, check=False)
    else:
        print('note: uv not found, pictures not squeezed; run tools/maps/squeeze_png.py on ' + ' '.join(pics))
    kinds = {}
    for o in objects:
        kinds[o['type']] = kinds.get(o['type'], 0) + 1
    print(f'wrote {os.path.join(dmaps, mid + ".tmj")}: {w}x{h}, ' + ', '.join(f'{n} {k}' for k, n in kinds.items())
          + f'; doors leading somewhere: {sorted(places.get("to", {}))}')


if __name__ == '__main__':
    main()
