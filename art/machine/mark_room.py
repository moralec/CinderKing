#!/usr/bin/env python3
"""mark_room.py: mark a painted room (paint_room.py) for the engine, from the marks written into rooms/<id>.json after looking at the
painting cell by cell (the walk grid, the door and its out cell, extra doors such as stairs, the counter cells, the story's spots, and
the over layer: pixel boxes of the few tall pieces Rowan can walk behind, cut from the painting itself).

    python3 art/machine/mark_room.py <id>

Writes into the room's run folder (marks.run) what tools/maps/export_tmj.py reads: maps-rows.json, grid.json (door + arrival), run.json
"grid", over.png (only when marks.over has boxes); plus walk.png (the room with the walk grid shown faintly: solid red, counters blue,
doors yellow, spots white dots) for looking. And the room's places file tools/maps/places/<id>.json (the painted rooms are the game's rooms since 27 Nov: the author approved
them). `counters` go into the places file; the exporter writes them as `counter` objects (APPENDIX-A A2) for talking across a counter.
"""
import json, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))
T = 16
TO = {'rowan-house': {'door': 'brindlemere#rowan'},
      'brass-kettle': {'door': 'brindlemere#kettle', 'door-west': 'brindlemere#kettle',
                       'stairs': 'kettle-cellar#door', 'stairs-east': 'kettle-cellar#door'},
      'fenn-store': {'door': 'brindlemere#fenn', 'door-west': 'brindlemere#fenn'},
      'kettle-cellar': {'door': 'brass-kettle#stairs', 'door-east': 'brass-kettle#stairs'},
      'maren-cottage': {'door': 'brindlemere#maren'},
      'orwyn-house': {'door': 'brindlemere#orwyn'},
      'chapel': {'door': 'brindlemere#chapel'},
      # Chapter 1 (5 Dec)
      'tobin-lodge': {'door': 'thornwood#lodge'},
      'hale-hut': {'door': 'thornwood#hut'},   # play notes 9 Dec #10
      'old-hollis-hut': {'door': 'brindlemere#hollis'},   # 10 Dec: Brindlemere's doors with no inside
      'beekeeper-cottage': {'door': 'brindlemere#beekeeper'},
      'thornwood': {'lodge': 'tobin-lodge#door', 'crypt': 'crypt-f1#stairs-up', 'hut': 'hale-hut#door'},   # road-west leads by a story gate (E2)
      'crypt-f1': {'stairs-up': 'thornwood#crypt', 'stairs-up-2': 'thornwood#crypt',
                   'stairs-down': 'catacombs#up', 'stairs-down-2': 'catacombs#up'},
      'crypt-f2': {'stairs-up': 'catacombs#down', 'stairs-up-2': 'catacombs#down'},
      'catacombs': {'up': 'crypt-f1#stairs-down', 'up-2': 'crypt-f1#stairs-down',
                    'down': 'crypt-f2#stairs-up', 'down-2': 'crypt-f2#stairs-up'}}


def main():
    rid = sys.argv[1]
    spec = json.load(open(os.path.join(HERE, 'rooms', rid + '.json')))
    m = spec['marks']; run = os.path.join(HERE, m['run']); w, h = spec['size']
    rows = m['rows']
    assert len(rows) == h and all(len(r) == w for r in rows), 'rows do not match the size'
    json.dump({'map': rid, 'note': 'walk grid marked from the painting (rooms/%s.json marks): "." floor, "T" solid' % rid, 'rows': rows},
              open(os.path.join(run, 'maps-rows.json'), 'w'), indent=1)
    grid = {'name': rid, 'note': 'the room door of the painted room (mark_room.py)'}
    if m.get('door'):
        grid['door'] = {'x': m['door'][0], 'y': m['door'][1]}
        grid['arrival'] = {'x': m['arrival'][0], 'y': m['arrival'][1], 'face': 'up'}
    gpath = os.path.join(run, 'grid.json'); json.dump(grid, open(gpath, 'w'), indent=1)
    rj = json.load(open(os.path.join(run, 'run.json'))); rj['grid'] = gpath
    json.dump(rj, open(os.path.join(run, 'run.json'), 'w'), indent=1)
    result = os.path.join(run, 'result.png'); over = os.path.join(run, 'over.png')
    if m.get('over'):
        draws = ' '.join(f'rectangle {x0},{y0} {x1},{y1}' for x0, y0, x1, y1 in m['over'])
        subprocess.run(['magick', result, '(', '-size', f'{w * T}x{h * T}', 'xc:black', '-fill', 'white', '-draw', draws, ')',
                        '-alpha', 'off', '-compose', 'CopyOpacity', '-composite', over], check=True)
    elif os.path.exists(over):
        os.remove(over)
    # walk view: faint grid over the room
    cells = []
    doors = {}
    if m.get('door'): doors['door'] = m['door']
    for n, d in m.get('doors', {}).items(): doors[n] = d['at']
    for y, r in enumerate(rows):
        for x, c in enumerate(r):
            if [x, y] in doors.values(): col = 'rgba(255,220,0,0.40)'
            elif [x, y] in m.get('counters', []): col = 'rgba(40,120,255,0.30)'
            elif c == 'T': col = 'rgba(220,30,30,0.16)'
            else: continue
            cells.append(f'-fill "{col}" -draw "rectangle {x * T},{y * T} {x * T + T - 1},{y * T + T - 1}"')
    lines = ' '.join([f'line {x * T},0 {x * T},{h * T}' for x in range(w + 1)] + [f'line 0,{y * T} {w * T},{y * T}' for y in range(h + 1)])
    dots = ' '.join(f'circle {x * T + 8},{y * T + 8} {x * T + 10},{y * T + 8}' for x, y in m['spots'].values())
    cmd = (f'magick "{result}" {" ".join(cells)} -fill none -stroke "rgba(255,255,255,0.14)" -draw "{lines}" -stroke black '
           f'-fill white -draw "{dots}" "{os.path.join(run, "walk.png")}"')
    subprocess.run(cmd, shell=True, check=True)
    places = {'places': 1,
              'note': (f'The painted room ({m["run"]}, art/machine/paint_room.py + mark_room.py, 27 Nov): a whole painted picture, marked '
                       f'afterwards. ' + m['note'] + ' ' + m.get('status', 'Approved by the author 27 Nov and exported '
                       '(board/designs/painted-rooms/).')),
              'id': rid, 'name': spec['name'], 'to': TO[rid]}
    if m.get('doors'): places['doors'] = m['doors']
    places['spots'] = m['spots']
    if m.get('ways'): places['ways'] = m['ways']           # a door's or block's own until and shut (export_tmj.py, 5 Dec)
    if m.get('exits'):   # an outdoor area (Thornwood, 5 Dec): exits and doors go in layers.json, as the outdoor runs give them
        json.dump({'exits': m['exits'], 'doors': {n: d['at'] for n, d in m.get('doors', {}).items()},
                   'access': {n: d['out'] for n, d in m.get('doors', {}).items()}},
                  open(os.path.join(run, 'layers.json'), 'w'), indent=1)
        places.pop('doors', None)
    if m.get('zones'): places['zones'] = m['zones']          # named encounter zones (the Catacombs, 5 Dec)
    if m.get('block'):                                       # one named block over drawn cells (the iron gate, 5 Dec)
        places['block'] = m['block']['name']
        json.dump({'gate blocking cells': m['block']['cells']}, open(os.path.join(run, 'check-layers.json'), 'w'), indent=1)
    if m.get('counters'):
        places['counters'] = m['counters']
        places['counters_note'] = ('counter cells (solid): A facing one talks to the person on its far side, across one or two '
                                   'counter cells (the export writes them as counter objects, APPENDIX-A A2)')
    out = os.path.join(REPO, 'tools', 'maps', 'places', rid + '.json')
    json.dump(places, open(out, 'w'), indent=1)
    print(out, os.path.join(run, 'walk.png'))


if __name__ == '__main__':
    main()
