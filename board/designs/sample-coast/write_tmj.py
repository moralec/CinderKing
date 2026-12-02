#!/usr/bin/env python3
"""write_tmj.py: write the sample game's three maps (game-v2/test/sample-game/data/maps/sample-hall.tmj, sample-yard.tmj and, for
chapter 2, sample-lamp.tmj) from the walk grids marked on the paintings (hall-walk.txt, yard-walk.txt, lamp-walk.txt: '.' walk 1,
'#' wall 2, 'D' door 4) and the places below.
The shape is the old files' (Tiled 1.10 JSON, 16 px cells, a ground picture layer, a hidden walk layer, a places object layer)."""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
MAPS = os.path.join(ROOT, 'game-v2', 'test', 'sample-game', 'data', 'maps')
VAL = {'.': 1, '#': 2, 'D': 4}


def spot(name, x, y, i): return {'name': name, 'type': 'spot', 'x': x * 16, 'y': y * 16, 'point': True, 'id': i}


def prop(name, value): return {'name': name, 'type': 'string', 'value': value}


def ways(until, shut):
    """A way's own condition and line (R3, design door-conditions D1): `until` open while true, `shut` a line id of texts.json."""
    return ([prop('until', until)] if until else []) + ([prop('shut', shut)] if shut else [])


def door(x, y, out, to, i, name='door', until=None, shut=None):
    return {'name': name, 'type': 'door', 'x': x * 16, 'y': y * 16, 'width': 16, 'height': 16,
            'properties': [prop('out', out), prop('to', to)] + ways(until, shut), 'id': i}


def exit_(name, x0, y0, x1, y1, to, i, until=None, shut=None):
    return {'name': name, 'type': 'exit', 'x': x0 * 16, 'y': y0 * 16, 'width': (x1 - x0 + 1) * 16, 'height': (y1 - y0 + 1) * 16,
            'properties': [prop('to', to)] + ways(until, shut), 'id': i}


def block(name, x0, y0, x1, y1, i, until=None, shut=None):
    return {'name': name, 'type': 'block', 'x': x0 * 16, 'y': y0 * 16, 'width': (x1 - x0 + 1) * 16, 'height': (y1 - y0 + 1) * 16,
            **({'properties': ways(until, shut)} if until or shut else {}), 'id': i}


def zone(name, x0, y0, x1, y1, i):
    return {'name': name, 'type': 'zone', 'x': x0 * 16, 'y': y0 * 16, 'width': (x1 - x0 + 1) * 16, 'height': (y1 - y0 + 1) * 16, 'id': i}


MAPDEFS = {
    # the front door waits until Tamsin has heard the keeper out (R3: stage 0 is "the keeper sent for me")
    'sample-hall': ("The keeper's room", [door(7, 10, '7,9', 'sample-yard#door', 1, until='not:stage:sample-errand:0', shut='see-keeper'),
                                          spot('start', 7, 8, 2), spot('keeper', 4, 5, 3),
                                          # the iron stair up to the lamp room waits for chapter 2 (design sample-chapter-2, D2): a way on
                                          # an old map shut until a later chapter's flag
                                          door(11, 4, '11,5', 'sample-lamp#stairs', 4, name='stairs', until='parcel-delivered',
                                               shut='lamp-stairs')]),
    # the tide pools (the fight zone) are the rock shelf west of the boulders; the path from the door to the beach (the parcel) and the
    # chest never cross it
    'sample-yard': ('The shore', [door(4, 3, '4,4', 'sample-hall#door', 1), spot('chest', 12, 3, 2), zone('tide-pools', 1, 6, 5, 8, 3),
                                  spot('parcel', 10, 7, 4),
                                  # chapter 2's oil flask, beside the boat and off the tide pools (design sample-chapter-2, D3)
                                  spot('flask', 7, 3, 5)]),
    # chapter 2's lamp room at the top of the tower (design sample-chapter-2, D3, D6): the stair back down, the keeper by the lamp, the
    # locker under the west window
    'sample-lamp': ('The lamp room', [door(7, 6, '6,6', 'sample-hall#stairs', 1, name='stairs'), spot('keeper', 5, 4, 2),
                                      spot('locker', 1, 2, 3)]),
}

for mid, (name, objs) in MAPDEFS.items():
    rows = [l.rstrip('\n') for l in open(os.path.join(HERE, mid.replace('sample-', '') + '-walk.txt')) if l.strip()]
    h, w = len(rows), len(rows[0])
    assert all(len(r) == w for r in rows), mid
    tmj = {'type': 'map', 'version': '1.10', 'tiledversion': '1.10.2', 'orientation': 'orthogonal', 'renderorder': 'right-down',
           'width': w, 'height': h, 'tilewidth': 16, 'tileheight': 16, 'infinite': False, 'nextlayerid': 5,
           'nextobjectid': max(o['id'] for o in objs) + 1,
           'properties': [{'name': 'id', 'type': 'string', 'value': mid}, {'name': 'name', 'type': 'string', 'value': name}],
           'tilesets': [{'firstgid': 1, 'name': 'walk', 'image': 'walk.png', 'imagewidth': 64, 'imageheight': 16, 'tilewidth': 16,
                         'tileheight': 16, 'tilecount': 4, 'columns': 4}],
           'layers': [{'id': 1, 'type': 'imagelayer', 'name': 'ground', 'image': f'../../assets/maps/{mid}.png', 'x': 0, 'y': 0,
                       'opacity': 1, 'visible': True},
                      {'id': 2, 'type': 'tilelayer', 'name': 'walk', 'width': w, 'height': h, 'x': 0, 'y': 0, 'opacity': 1,
                       'visible': False, 'data': [VAL[c] for r in rows for c in r]},
                      {'id': 4, 'type': 'objectgroup', 'name': 'places', 'x': 0, 'y': 0, 'opacity': 1, 'visible': True,
                       'draworder': 'topdown', 'objects': objs}]}
    with open(os.path.join(MAPS, mid + '.tmj'), 'w') as f:
        f.write(json.dumps(tmj, separators=(',', ':'), ensure_ascii=False))
    print(mid, w, h)
