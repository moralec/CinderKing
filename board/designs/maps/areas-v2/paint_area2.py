#!/usr/bin/env python3
"""paint_area2.py <zone id> ...: the area paintings v2 (author, 26 Nov: "every map looks too different to the next ... go back to the world map
and adjust this accordingly, so everything is in the same scale"). Each area is painted from its own square of ONE world painting
(world-ref-cells.png: the whole world in one Gemini picture, one style, labels blurred), in the approved set style (the Highmarrow wall and a
house), at the game scale (48 x 32 tiles, the size rule: a tree 3 tiles, a humble house 5 tiles, a road 2 tiles), and with the edges of the
neighbours already painted (west and north), so roads, rivers and ground carry on across the border. Run areas in reading order
(row by row). Output <zone>-v2.png (1248 x 832, 26 px a tile: reduced later), cost in cost.jsonl. Key from ~/Work/localAI/keys.json (never printed)."""
import base64, json, os, subprocess, sys, time, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
KEY = json.load(open('/home/moralec/Work/localAI/keys.json'))['OPENROUTER_API_KEY']
w = json.load(open('/home/moralec/Work/CinderKing/game/data/world.json')); Z = {z['id']: z for z in w['zones']}
AT = {(z['x'], z['y']): z for z in w['zones']}
R = '/home/moralec/Work/CinderKing/art/machine/regions/refs/'
W, H = 5056, 3392; CW, CH = W / 6, H / 6
side = {'north': 'top', 'south': 'bottom', 'east': 'right', 'west': 'left'}
b64 = lambda f: 'data:image/png;base64,' + base64.b64encode(open(f, 'rb').read()).decode()


def paint(zid):
    z = Z[zid]; x, y = z['x'], z['y']
    os.makedirs(os.path.join(HERE, 'tmp'), exist_ok=True)
    cell = os.path.join(HERE, 'tmp', f'cell-{zid}.png')
    subprocess.run(['magick', os.path.join(HERE, 'world-ref-cells.png'), '-crop', f'{int(CW)}x{int(CH)}+{int(x * CW)}+{int(y * CH)}', '+repage', '-resize', '1248x832!', cell], check=True)
    refs = [cell, R + 'highmarrow-wall.png', R + 'highmarrow-house.png']
    edges = []
    for (dx, dy, where, crop) in ((-1, 0, 'LEFT', '160x832+1088+0'), (0, -1, 'TOP', '1248x120+0+712')):
        n = AT.get((x + dx, y + dy))
        p = n and os.path.join(HERE, f"{n['id']}-v2.png")
        if p and os.path.exists(p):
            e = os.path.join(HERE, 'tmp', f'edge-{zid}-{where}.png')
            subprocess.run(['magick', p, '-crop', crop, '+repage', e], check=True)
            refs.append(e)
            edges.append(f"IMAGE {len(refs)} is the {'right' if where == 'LEFT' else 'bottom'} edge of {n['name']}, the area just {'west' if where == 'LEFT' else 'north'} of this one, already painted: "
                         f"the {where.lower()} edge of your picture must continue it seamlessly (the same ground, the same road or river at the same place, the same trees).")
    ex = [side[d] for d, n in (z.get('neighbours') or {}).items() if n and not (n == 'highmarrow' and zid != 'highmarrow')]
    town = z['biome'] == 'town' or any(k in ' '.join(z.get('features', [])) for k in ('house', 'market', 'hall'))
    prompt = (f"Top-down map of ONE area of a 16-bit pixel-art RPG world: {z['name'].upper()}. {z['blurb']} Features: {', '.join(z.get('features', []))}. "
              f"Terrain: {z['biome']}. Danger {z['danger']} of 10. The area is 48 x 32 tiles of 16 px (landscape 3:2). "
              "IMAGE 1 is this area's square of the world painting: keep its layout, terrain, colours and landmark exactly where they are, now drawn up close at game scale. "
              "IMAGES 2 and 3 are a town wall and a house of the game: paint in exactly their style (painterly pixel art, clean dark outlines, sun from the upper left, muted natural colours). "
              + ' '.join(edges) + " "
              "SCALE, the same in every area of the game: a tree is about 3 tiles wide, a humble one-storey house about 5 tiles wide and 5 tall, a road 2 tiles wide, a person would be 1 tile wide and 2 tall. "
              + ("Homes are small and humble; the landmark buildings are big and grand. " if town else "Few or no buildings; a ruin, shrine, camp or lair is the landmark. ")
              + f"Roads leave the area only at the middle of its {', '.join(ex) or 'no'} side(s); the other sides are closed by natural barriers. "
              "Three-quarter view of buildings and trees, square to the grid. No text, no labels, no grid lines, no frame, no people.")
    content = [{'type': 'text', 'text': prompt}] + [{'type': 'image_url', 'image_url': {'url': b64(r)}} for r in refs]
    body = json.dumps({'model': 'google/gemini-3.1-flash-image', 'modalities': ['image', 'text'], 'messages': [{'role': 'user', 'content': content}],
                       'image_config': {'aspect_ratio': '3:2', 'image_size': '2K'}, 'usage': {'include': True}}).encode()
    req = urllib.request.Request('https://openrouter.ai/api/v1/chat/completions', data=body, headers={'Authorization': 'Bearer ' + KEY, 'Content-Type': 'application/json'})
    t = time.time()
    try:
        d = json.load(urllib.request.urlopen(req, timeout=400))
    except Exception as e:
        print(zid, 'ERROR', str(e)[:120]); return
    ims = d['choices'][0]['message'].get('images') or []
    out = os.path.join(HERE, f'{zid}-v2.png')
    if ims:
        raw = os.path.join(HERE, 'tmp', f'raw-{zid}.png')
        open(raw, 'wb').write(base64.b64decode(ims[0]['image_url']['url'].split(',', 1)[1]))
        subprocess.run(['magick', raw, '-resize', '1248x832!', out], check=True)
    rec = {'ts': time.strftime('%Y-%m-%dT%H:%M:%S'), 'zone': zid, 'file': out if ims else None, 'cost_usd': d.get('usage', {}).get('cost'),
           'secs': round(time.time() - t), 'edges': len(edges), 'prompt': prompt}
    open(os.path.join(HERE, 'cost.jsonl'), 'a').write(json.dumps(rec) + '\n'); print(zid, 'ok' if ims else 'NO IMAGE', rec['cost_usd'], 'edges', len(edges))


if __name__ == '__main__':
    for zid in sys.argv[1:]: paint(zid)
