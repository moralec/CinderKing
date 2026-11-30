#!/usr/bin/env python3
"""paint_chain.py [zone ...]: the 36 area paintings v2 on kie.ai nano-banana-2-1 (author, 26 Nov: "we just need to use these as the layout or
reference of this area. No player will ever see them side by side, but they just need to fit as a natural continuity").
Reading order. Each area's canvas = its square of the world painting (rough layout, blurred) with the finished edge of its west neighbour
(left strip) and north neighbour (top strip) pasted in; the model keeps the strips and continues roads, rivers, coasts and ground from them.
Output <zone>-v4.png (1248 x 832). Cost to cost.jsonl. Key: agent/keys.json KIE_API_KEY (never printed)."""
import json, os, subprocess, sys

sys.path.insert(0, '/home/moralec/Work/CinderKing/art/machine')
from kie import generate

HERE = os.path.dirname(os.path.abspath(__file__))
w = json.load(open('/home/moralec/Work/CinderKing/game/data/world.json')); Z = {z['id']: z for z in w['zones']}; AT = {(z['x'], z['y']): z for z in w['zones']}
R = '/home/moralec/Work/CinderKing/art/machine/regions/refs/'
W, H = 5056, 3392; CW, CH = W / 6, H / 6; SW, SH = 110, 80          # strip sizes on the 1248 x 832 canvas
side = {'north': 'top', 'south': 'bottom', 'east': 'right', 'west': 'left'}
NOTES = {  # retakes, 26 Nov
 'saltmere': 'Saltmere is a GREEN, snow-free coastal port town (grass, a harbour, boats, tarred roofs); only its very top edge may show the last of the snow from the north, fading at once to green.',
 'hollowhorn-hills': 'Absolutely no text or lettering anywhere in the picture.',
 'mount-cindermaw': 'This area is the VOLCANO ITSELF, Mount Cindermaw: its great smoking cone and crater fill most of the area, with the dark entrance of the dragon\'s lair in its side; it is clearly different from the ash plains of Ashfall Reach to the west.',
}
T = os.path.join(HERE, 'tmp'); os.makedirs(T, exist_ok=True)


def paint(zid):
    z = Z[zid]; x, y = z['x'], z['y']
    out = os.path.join(HERE, f'{zid}-v4.png')
    canvas = os.path.join(T, f'canvas-{zid}.png')
    subprocess.run(['magick', os.path.join(HERE, 'world-ref-cells.png'), '-crop', f'{int(CW)}x{int(CH)}+{int(x * CW)}+{int(y * CH)}', '+repage',
                    '-resize', '1248x832!', '-blur', '0x3', canvas], check=True)
    kept, style = [], []
    # the finished neighbours on any side (west and north in a first pass; east and south too for a retake)
    for (dx, dy, where, crop, at) in ((-1, 0, 'left', f'{SW}x832+{1248 - SW}+0', '+0+0'), (0, -1, 'top', f'1248x{SH}+0+{832 - SH}', '+0+0'),
                                      (1, 0, 'right', f'{SW}x832+0+0', f'+{1248 - SW}+0'), (0, 1, 'bottom', f'1248x{SH}+0+0', f'+0+{832 - SH}')):
        n = AT.get((x + dx, y + dy))
        p = n and os.path.join(HERE, f"{n['id']}-v4.png")
        if p and os.path.exists(p):
            s = os.path.join(T, f'strip-{zid}-{where}.png')
            subprocess.run(['magick', p, '-crop', crop, '+repage', s], check=True)
            subprocess.run(['magick', canvas, s, '-geometry', at, '-composite', canvas], check=True)
            kept.append(f"the {where.upper()} strip (from {n['name']}, already finished)")
            style.append(p)
    ex = [side[d] for d, n in (z.get('neighbours') or {}).items() if n and not (n == 'highmarrow' and zid != 'highmarrow')]
    town = z['biome'] == 'town' or any(k in ' '.join(z.get('features', [])) for k in ('house', 'market', 'hall'))
    prompt = (f"IMAGE 1 is a work in progress of ONE area of a top-down 16-bit pixel-art RPG map: {z['name'].upper()} ({z['biome']}, danger {z['danger']} of 10). "
              f"{z['blurb']} Features: {', '.join(z.get('features', []))}. "
              + (f"In image 1, {' and '.join(kept)} {'is' if len(kept) == 1 else 'are'} ALREADY FINISHED: keep {'it' if len(kept) == 1 else 'them'} exactly as "
                 "{'it is' if len(kept) == 1 else 'they are'} and continue seamlessly from {'it' if len(kept) == 1 else 'them'}: the ground, trees, water, coast, and any road or river "
                 "that leaves a strip must carry on from exactly the same place. ".replace("{'it is' if len(kept) == 1 else 'they are'}", 'it is' if len(kept) == 1 else 'they are')
                 .replace("{'it' if len(kept) == 1 else 'them'}", 'it' if len(kept) == 1 else 'them') if kept else "")
              + "The rest of image 1 is only a rough blurry layout: repaint it as a finished, detailed game-scale map following that layout (terrain, landmark, water and road positions). "
              f"IMAGES 2 and 3 are a town wall and a house of the game: paint in their style (painterly pixel art, clean dark outlines, sun from the upper left, muted natural colours)"
              + (", and IMAGE 4 onwards are the finished neighbouring areas: match their scale, colours and style. " if style else ". ")
              + "Scale, the same in every area: 48 x 32 tiles, a tree about 3 tiles wide, a humble house about 5 tiles wide, a road 2 tiles wide. "
              + ("Homes small and humble, landmarks big and grand. " if town else "Few or no buildings; a ruin, shrine, camp or lair is the landmark. ")
              + f"Roads leave the area only at the middle of its {', '.join(ex) or 'no'} side(s); the other sides are closed by natural barriers. "
              "Three-quarter view, square to the grid. No text, no labels, no grid lines, no frame, no people. " + NOTES.get(zid, ''))
    raw = os.path.join(T, f'raw4-{zid}.png')
    try:
        rec = generate(prompt, [canvas, R + 'highmarrow-wall.png', R + 'highmarrow-house.png'] + style, raw, model='nano-banana-2-1', aspect='3:2', resolution='2K')
    except Exception as e:
        print(zid, 'ERROR', str(e)[:150]); open(os.path.join(HERE, 'cost.jsonl'), 'a').write(json.dumps({'zone': zid, 'error': str(e)[:200]}) + '\n'); return
    subprocess.run(['magick', raw, '-resize', '1248x832!', out], check=True)
    open(os.path.join(HERE, 'cost.jsonl'), 'a').write(json.dumps(dict(rec, zone=zid, file=out, kept=len(kept), what='area v4 chain (nano-banana-2-1)', prompt=prompt)) + '\n')
    print(zid, 'ok', rec['credits'], 'credits, strips', len(kept), flush=True)


if __name__ == '__main__':
    order = sys.argv[1:] or [AT[(c, r)]['id'] for r in range(6) for c in range(6)]
    for zid in order:
        if os.path.exists(os.path.join(HERE, f'{zid}-v4.png')): print(zid, 'done already'); continue
        paint(zid)
