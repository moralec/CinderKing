#!/usr/bin/env python3
"""walkmap_build.py: rebuild the walk-map page's data (board/site/walk-map/maps.js and maps/<id>.png) from the game's maps.

The walk-map page (board/site/walk-map/index.html, the author's tool for marking walls and doors, 27 Nov) shows each map's picture
with its walk grid over it. This reads every cinderking/data/maps/<id>.tmj: its walk layer (1 walk '.', 2 solid 'T', 3 water 'W',
4 door 'D', as engine/core/tiled.js reads them), its places (name, type, cell) and its pictures (the ground with the over layer
composited on top, as the player sees it).

    uv run --with pillow python3 tools/maps/walkmap_build.py [--content cinderking] [--out board/site/walk-map]
"""
import argparse, json, os
from PIL import Image

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CODE = {1: '.', 2: 'T', 3: 'W', 4: 'D'}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--content', default='cinderking')
    ap.add_argument('--out', default='board/site/walk-map')
    a = ap.parse_args()
    game, out = os.path.join(REPO, a.content), os.path.join(REPO, a.out)
    mdir = os.path.join(game, 'data', 'maps')
    os.makedirs(os.path.join(out, 'maps'), exist_ok=True)
    maps = {}
    for f in sorted(os.listdir(mdir)):
        if not f.endswith('.tmj'):
            continue
        mid = f[:-4]
        m = json.load(open(os.path.join(mdir, f)))
        W, H, T = m['width'], m['height'], m['tilewidth']
        walk = next(l for l in m['layers'] if l['type'] == 'tilelayer' and l['name'] == 'walk')
        grid = ''.join(CODE.get(v, 'T') for v in walk['data'])
        places = []
        for l in m['layers']:
            if l['type'] == 'objectgroup':
                for o in l['objects']:
                    places.append([o.get('name', ''), o.get('type') or o.get('class') or l['name'], int(o['x'] // T), int(o['y'] // T)])
        pics = {l['name']: l['image'] for l in m['layers'] if l['type'] == 'imagelayer'}
        base = Image.open(os.path.normpath(os.path.join(mdir, pics['ground']))).convert('RGBA')
        if 'over' in pics:
            over = Image.open(os.path.normpath(os.path.join(mdir, pics['over']))).convert('RGBA')
            base.alpha_composite(over)
        base.convert('RGB').save(os.path.join(out, 'maps', mid + '.png'))
        maps[mid] = {'w': W, 'h': H, 'walk': grid, 'places': places}
    with open(os.path.join(out, 'maps.js'), 'w') as fh:
        fh.write('const MAPS=' + json.dumps(maps) + ';\n')
    print(f'walk map: {len(maps)} maps -> {os.path.relpath(out, REPO)} ({", ".join(maps)})')


if __name__ == '__main__':
    main()
