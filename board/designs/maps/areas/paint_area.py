#!/usr/bin/env python3
"""paint_area.py <zone id>: the inspirational top-down painting of one area, with today's rules (25 Nov):
the world-map cell and the chapter cover as references; exits only at the middle of the sides with a neighbour; humble homes, grand landmarks."""
import base64, json, subprocess, sys, urllib.request, os
zid = sys.argv[1]
KEY = json.load(open("/home/moralec/Work/localAI/keys.json"))["OPENROUTER_API_KEY"]
w = json.load(open('/home/moralec/Work/CinderKing/game/data/world.json')); Z = {z['id']: z for z in w['zones']}
z = Z[zid]
COVER = {'snow': 'ch6', 'mountain': 'ch5', 'volcanic': 'ch8', 'coast': 'ch3', 'forest': 'ch1', 'hills': 'prologue', 'canyon': 'ch7', 'ruins': 'ch7',
         'plains': 'prologue', 'town': 'ch2', 'desert': 'ch7', 'swamp': 'ch4', 'graveyard': 'ch1', 'jungle': 'ch4'}
cover = COVER.get(z['biome'], 'prologue')
cell = f'cell-{zid}.png'
subprocess.run(['magick', '/home/moralec/Work/CinderKing/board/designs/map-page/aldermoor-grid-named-v2.png', '-crop', f"149x149+{int(64 + z['x'] * 149.33)}+{int(64 + z['y'] * 149.33)}", '+repage', '-resize', '400%', cell], check=True)
side = {'north': 'top', 'south': 'bottom', 'east': 'right', 'west': 'left'}
exits = [d for d, n in (z.get('neighbours') or {}).items() if n and not (n == 'highmarrow' and zid != 'highmarrow')]
closed = [d for d in side if d not in exits]
town = z['biome'] == 'town' or any('house' in f or 'market' in f or 'hall' in f for f in z.get('features', []))
prompt = (
 f"Top-down map of one area of a 16-bit RPG world, like Pokemon FireRed/LeafGreen but medieval European (crisp pixel-art look, slight three-quarter view of buildings), "
 f"48 x 32 tiles of 16 px (landscape 3:2). The area is {z['name'].upper()}: {z['blurb']} Its features: {', '.join(z.get('features', []))}. Terrain: {z['biome']}. "
 f"Danger {z['danger']} of 10 ({'a safe place' if z['danger'] == 0 else 'wild and dangerous' if z['danger'] >= 5 else 'somewhat wild'}). "
 f"The FIRST attached picture is how {z['name']} appears on the world map (its square): match its terrain, colours and its main landmark so the two read as the same place. "
 f"The SECOND attached picture is the chapter cover of this part of the world: keep its palette and mood. "
 + ("Homes are small and humble (one storey, rough stone or timber); the landmark buildings (keep, temple, hall, gate, tower) are big and grand. " if town else
    "Few or no buildings; if there is a ruin, shrine, camp or lair it is the landmark and drawn big. ")
 + f"Paths or roads leave the area ONLY at the middle of these sides: {', '.join(side[d] for d in exits)}. "
 + (f"The {', '.join(side[d] for d in closed)} side{'s are' if len(closed) > 1 else ' is'} closed by natural barriers (sea, cliffs, mountains, dense forest, water) with no path. " if closed else "")
 + "Fill the area so it feels lived in or wild, with clear walkable ground. No text, no labels, no people, no frame.")
def b64(p): return base64.b64encode(open(p, 'rb').read()).decode()
content = [{"type": "text", "text": prompt}, {"type": "image_url", "image_url": {"url": "data:image/png;base64," + b64(cell)}},
           {"type": "image_url", "image_url": {"url": "data:image/png;base64," + b64(f'/home/moralec/Work/CinderKing/art/library/covers/{cover}-v1.png')}}]
body = json.dumps({"model": "google/gemini-3.1-flash-image", "modalities": ["image", "text"], "messages": [{"role": "user", "content": content}],
                   "image_config": {"aspect_ratio": "3:2"}, "usage": {"include": True}}).encode()
req = urllib.request.Request("https://openrouter.ai/api/v1/chat/completions", data=body, headers={"Authorization": "Bearer " + KEY, "Content-Type": "application/json"})
try: d = json.load(urllib.request.urlopen(req, timeout=300))
except Exception as e: print(zid, 'ERROR', e); sys.exit(1)
ims = d["choices"][0]["message"].get("images") or []
out = f'/home/moralec/Work/CinderKing/board/designs/maps/areas/{zid}-painting-v1.png'
if ims:
    open('raw-' + zid + '.png', 'wb').write(base64.b64decode(ims[0]["image_url"]["url"].split(",", 1)[1]))
    subprocess.run(['magick', 'raw-' + zid + '.png', '-resize', '768x512!', out], check=True)
rec = {"zone": zid, "file": out if ims else None, "cost": d.get("usage", {}).get("cost"), "cover": cover, "exits": exits, "prompt": prompt}
open('cost.jsonl', 'a').write(json.dumps(rec) + '\n'); print(zid, 'ok' if ims else 'NO IMAGE', rec['cost'])
