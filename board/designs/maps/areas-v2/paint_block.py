#!/usr/bin/env python3
"""paint_block.py: the area paintings v2 in six square 4K blocks of 2 x 3 areas (author, 26 Nov: "things should align. I suggest you do a 4k
square generations of all at the same time, then you can cut and polish them as needed. That will ensure maximum consistency").
Two 3:2 areas side by side and three stacked make a square, so one 4K picture holds six areas painted as ONE continuous map; blocks
are painted in reading order and each gets the edges of the blocks already painted (west, north) so the seams between blocks line up.
References: the block's part of the world painting (world-ref-cells.png), the set style (Highmarrow wall, house). Output block-<c>-<r>.png
and each area cut to <zone>-v3.png (2048 x 1365 -> kept large for polishing). Key from ~/Work/localAI/keys.json (never printed)."""
import base64, json, os, subprocess, sys, time, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
KEY = json.load(open('/home/moralec/Work/localAI/keys.json'))['OPENROUTER_API_KEY']
w = json.load(open('/home/moralec/Work/CinderKing/game/data/world.json')); AT = {(z['x'], z['y']): z for z in w['zones']}
R = '/home/moralec/Work/CinderKing/art/machine/regions/refs/'
W, H = 5056, 3392; CW, CH = W / 6, H / 6
side = {'north': 'top', 'south': 'bottom', 'east': 'right', 'west': 'left'}
b64 = lambda f: 'data:image/png;base64,' + base64.b64encode(open(f, 'rb').read()).decode()
os.makedirs(os.path.join(HERE, 'tmp'), exist_ok=True)


def block(bc, br):
    x0, y0 = bc * 2, br * 3                       # the block's first area (column, row)
    ref = os.path.join(HERE, 'tmp', f'blockref-{bc}-{br}.png')
    subprocess.run(['magick', os.path.join(HERE, 'world-ref-cells.png'), '-crop', f'{int(2 * CW)}x{int(3 * CH)}+{int(x0 * CW)}+{int(y0 * CH)}', '+repage', '-resize', '2048x2048!', ref], check=True)
    refs = [ref, R + 'highmarrow-wall.png', R + 'highmarrow-house.png']
    edges = []
    for (dbc, dbr, where, crop) in ((-1, 0, 'left', '256x4096+3840+0'), (0, -1, 'top', '4096x256+0+3840')):
        p = os.path.join(HERE, f'block-{bc + dbc}-{br + dbr}.png')
        if os.path.exists(p):
            e = os.path.join(HERE, 'tmp', f'bedge-{bc}-{br}-{where}.png')
            subprocess.run(['magick', p, '-crop', crop, '+repage', '-resize', '50%', e], check=True)
            refs.append(e)
            edges.append(f"IMAGE {len(refs)} is the {'right' if where == 'left' else 'bottom'} edge of the map painted just {'west' if where == 'left' else 'north'} of this one: "
                         f"the {where} edge of your picture must continue it seamlessly (the same ground, roads, rivers, coast and trees at the same places).")
    areas = []
    for j in range(3):
        for i in range(2):
            z = AT[(x0 + i, y0 + j)]
            ex = [side[d] for d, n in (z.get('neighbours') or {}).items() if n and not (n == 'highmarrow' and z['id'] != 'highmarrow')]
            areas.append(f"{'top' if j == 0 else 'middle' if j == 1 else 'bottom'} {'left' if i == 0 else 'right'}: {z['name']} ({z['biome']}, danger {z['danger']}): {z['blurb']} "
                         f"Features: {', '.join(z.get('features', []))}. Its roads leave at the middle of its {', '.join(ex) or 'no'} side(s).")
    prompt = ("A top-down 16-bit pixel-art RPG map at GAME SCALE, close up, square. It shows SIX neighbouring areas of the world painted as ONE continuous map: "
              "two areas side by side and three stacked (each area a 3:2 rectangle of 48 x 32 tiles; the whole picture 96 x 96 tiles). Area borders are invisible: "
              "the ground, roads, rivers, coasts and forests run continuously from one area into the next, roads crossing a border only at the middle of the shared side. "
              "IMAGE 1 is this part of the world painting: keep its layout, terrain, colours and landmarks in the same places, now drawn up close. "
              "IMAGES 2 and 3 are a town wall and a house of the game: paint in exactly their style (painterly pixel art, clean dark outlines, sun from the upper "
              "left, muted natural colours). " + ' '.join(edges) + " "
              "SCALE, the same everywhere: a tree about 3 tiles wide (1/32 of the picture width), a humble one-storey house about 5 tiles wide, a road 2 tiles wide. "
              "Homes small and humble, landmarks big and grand. Three-quarter view of buildings and trees, square to the grid. The six areas: " + ' '.join(areas) +
              " No text, no labels, no grid lines, no borders between areas, no frame, no people.")
    content = [{'type': 'text', 'text': prompt}] + [{'type': 'image_url', 'image_url': {'url': b64(r)}} for r in refs]
    body = json.dumps({'model': 'google/gemini-3.1-flash-image', 'modalities': ['image', 'text'], 'messages': [{'role': 'user', 'content': content}],
                       'image_config': {'aspect_ratio': '1:1', 'image_size': '4K'}, 'usage': {'include': True}}).encode()
    req = urllib.request.Request('https://openrouter.ai/api/v1/chat/completions', data=body, headers={'Authorization': 'Bearer ' + KEY, 'Content-Type': 'application/json'})
    t = time.time()
    try:
        d = json.load(urllib.request.urlopen(req, timeout=600))
    except Exception as e:
        print(bc, br, 'ERROR', str(e)[:120]); return
    ims = d['choices'][0]['message'].get('images') or []
    out = os.path.join(HERE, f'block-{bc}-{br}.png')
    if ims:
        raw = os.path.join(HERE, 'tmp', f'rawblock-{bc}-{br}.png')
        open(raw, 'wb').write(base64.b64decode(ims[0]['image_url']['url'].split(',', 1)[1]))
        subprocess.run(['magick', raw, '-resize', '4096x4096!', out], check=True)
        for j in range(3):
            for i in range(2):
                z = AT[(x0 + i, y0 + j)]
                subprocess.run(['magick', out, '-crop', f'2048x1365+{i * 2048}+{round(j * 4096 / 3)}', '+repage', os.path.join(HERE, f"{z['id']}-v3.png")], check=True)
    rec = {'ts': time.strftime('%Y-%m-%dT%H:%M:%S'), 'block': [bc, br], 'file': out if ims else None, 'cost_usd': d.get('usage', {}).get('cost'),
           'secs': round(time.time() - t), 'edges': len(edges), 'prompt': prompt}
    open(os.path.join(HERE, 'cost.jsonl'), 'a').write(json.dumps(rec) + '\n'); print('block', bc, br, 'ok' if ims else 'NO IMAGE', rec['cost_usd'], 'edges', len(edges))


if __name__ == '__main__':
    todo = [(int(a), int(b)) for a, b in (s.split(',') for s in sys.argv[1:])] or [(c, r) for r in (0, 1) for c in (0, 1, 2)]
    for bc, br in todo: block(bc, br)
