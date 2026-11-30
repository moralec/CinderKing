#!/usr/bin/env python3
"""paint_world.py: the whole world of Aldermoor painted in ONE Gemini picture (3:2, 4K), so every area shares one scale, one light and one
palette and neighbours meet at their edges (author, 26 Nov: "every map looks too different to the next. We need to go back to the world map
and adjust this accordingly, so everything is in the same scale"). Then cut into the 36 areas (6 x 6). The OpenRouter key is read from
~/Work/localAI/keys.json (never printed)."""
import base64, json, subprocess, sys, time, urllib.request
KEY = json.load(open('/home/moralec/Work/localAI/keys.json'))['OPENROUTER_API_KEY']
w = json.load(open('/home/moralec/Work/CinderKing/game/data/world.json')); Z = sorted(w['zones'], key=lambda z: (z['y'], z['x']))
side = {'north': 'top', 'south': 'bottom', 'east': 'right', 'west': 'left'}
lines = []
for z in Z:
    ex = [side[d] for d, n in (z.get('neighbours') or {}).items() if n and not (n == 'highmarrow' and z['id'] != 'highmarrow')]
    lines.append(f"row {z['y'] + 1}, column {z['x'] + 1}: {z['name']} ({z['biome']}): {z['blurb']} Roads leave it at the middle of its {', '.join(ex) or 'no'} side(s).")
size = sys.argv[1] if len(sys.argv) > 1 else '4K'
prompt = ("IMAGE 1 is the world map of Aldermoor, the world of a top-down 16-bit pixel-art RPG, divided into a 6 x 6 grid of areas (the labels are only for you; "
 "draw NO text). Paint the WHOLE WORLD as ONE continuous top-down game map at exactly the layout of image 1: the same coastlines, mountains, rivers, forests, "
 "deserts, volcano and towns in the same places, the picture divided invisibly into 6 columns x 6 rows of equal areas, each area 48 x 32 tiles of 16 px. "
 "EVERYTHING AT ONE SCALE everywhere: a tree about 3 tiles wide, a humble one-storey house about 5 tiles wide, a road 2 tiles wide, the same size in every "
 "area; towns are small clusters of humble houses, landmarks (the walled hill town of Highmarrow with its inner castle, the dwarf hold, the Cindergate, "
 "ruins, the oasis spire, the crater) are big and grand. ONE light (sun from the upper left), ONE palette and ONE painting style for the whole world, the "
 "style of IMAGES 2 and 3 (a town wall and a house from the game: painterly pixel art, clean dark outlines, pale limestone, slate roofs, muted natural colours). "
 "Roads and rivers run continuously from one area into the next, crossing area borders only at the middle of the shared side; where two areas meet the "
 "ground blends naturally (no seams, no frames, no grid lines). Slight three-quarter view of buildings and trees, square to the grid. "
 "The areas, row by row from the top: " + ' '.join(lines) + " No text, no labels, no grid, no frame, no people.")
b64 = lambda f: 'data:image/png;base64,' + base64.b64encode(open(f, 'rb').read()).decode()
R = '/home/moralec/Work/CinderKing/art/machine/regions/refs/'
content = [{'type': 'text', 'text': prompt}] + [{'type': 'image_url', 'image_url': {'url': b64(p)}} for p in ('world-ref.png', R + 'highmarrow-wall.png', R + 'highmarrow-house.png')]
body = json.dumps({'model': 'google/gemini-3.1-flash-image', 'modalities': ['image', 'text'], 'messages': [{'role': 'user', 'content': content}],
                   'image_config': {'aspect_ratio': '3:2', 'image_size': size}, 'usage': {'include': True}}).encode()
req = urllib.request.Request('https://openrouter.ai/api/v1/chat/completions', data=body, headers={'Authorization': 'Bearer ' + KEY, 'Content-Type': 'application/json'})
t = time.time(); d = json.load(urllib.request.urlopen(req, timeout=600)); ims = d['choices'][0]['message'].get('images') or []
out = f'world-{size}.png'
if ims: open(out, 'wb').write(base64.b64decode(ims[0]['image_url']['url'].split(',', 1)[1]))
rec = {'ts': time.strftime('%Y-%m-%dT%H:%M:%S'), 'file': out if ims else None, 'size': size, 'cost_usd': d.get('usage', {}).get('cost'), 'secs': round(time.time() - t), 'prompt': prompt}
open('cost.jsonl', 'a').write(json.dumps(rec) + '\n'); print(rec['file'], rec['cost_usd'], rec['secs'])
