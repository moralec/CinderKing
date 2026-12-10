#!/usr/bin/env python3
"""paint_area.py: paint a whole small outdoor map as ONE picture from a block plan (Chapter 1's Thornwood, 5 Dec), the way
paint_room.py paints a room: the plan drawn at 4x from areas/<id>-plan.json, Gemini repaints it with Brindlemere (the approved painted
village) as the style picture, then one box reduction to w*16 x h*16 and the area's own 128 colours (paint_room.reduce).

    python3 art/machine/paint_area.py <id> <out dir> [--extra "words"]
"""
import argparse, json, os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
import paint_room as P  # noqa: E402
from restyle import ratio  # noqa: E402
T, Z = 16, 4


def plan(spec, out4):
    w, h = spec['size']; C = T * Z
    d = ['-fill', spec['ground'], '-draw', f'rectangle 0,0 {w * C - 1},{h * C - 1}']
    for b in spec['blocks']:
        x0, y0, x1, y1 = b['cells']
        d += ['-fill', b['col'], '-stroke', '#000000' if b.get('outline', True) else 'none', '-strokewidth', '6',
              '-draw', f'rectangle {x0 * C},{y0 * C} {(x1 + 1) * C - 1},{(y1 + 1) * C - 1}', '-stroke', 'none']
    subprocess.run(['magick', '-size', f'{w * C}x{h * C}', 'xc:black'] + d + [out4], check=True)


def prompt_for(spec):
    w, h = spec['size']
    parts = [f"the {P.NAMES.get(b['col'], b['col'])} area at the {P.where(b['cells'], w, h)} (columns {b['cells'][0]}-{b['cells'][2]}, "
             f"rows {b['cells'][1]}-{b['cells'][3]}): {b['what']}" for b in spec['blocks']]
    return ("Two reference images. IMAGE 1 is the block plan of one small outdoor map, seen from above, for a top-down pixel-art RPG; it "
            f"is {w} cells wide and {h} cells tall (one cell = one 16 px tile; the hero is about two cells tall). Repaint IMAGE 1 as ONE "
            "finished picture of the whole map: " + spec['area'] + ". Keep from IMAGE 1 exactly where every area is and its size: each "
            "thing fills its own area, no bigger and no smaller. The areas: " + '; '.join(parts) + ". Everywhere else is " +
            spec['ground_what'] + ". IMAGE 2 is the village map from the same game: paint in its style: the same palette, light and "
            "painterly 16-bit pixel-art look with clean dark outlines, the same 3/4 top-down view, so they clearly belong to one game; "
            "do not copy its buildings or layout. STRICT RULES: buildings square to the grid with their front walls facing the viewer, "
            "never rotated or isometric; water reflects only sky; no people, no animals, no text, no letters, no grid lines; the picture "
            "is the map only, filling the frame edge to edge, no border." + (' ' + spec['extra'] if spec.get('extra') else ''))


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('id'); ap.add_argument('out'); ap.add_argument('--extra', default='')
    ap.add_argument('--model', default='google/gemini-3.1-flash-image')
    ap.add_argument('--size', default=None, help='1K, 2K or 4K (64 x 44 maps: 4K, 5 Dec)'); a = ap.parse_args()
    spec = json.load(open(os.path.join(HERE, 'areas', a.id + '-plan.json')))
    if a.extra: spec['extra'] = a.extra
    w, h = spec['size']; os.makedirs(a.out, exist_ok=True)
    p4, painted, result = (os.path.join(a.out, f) for f in ('plan-4x.png', 'painted.png', 'result.png'))
    plan(spec, p4)
    style = os.path.join(a.out, 'style.png')
    subprocess.run(['magick', os.path.join(REPO, spec['style']), '-filter', 'point', '-resize', '200%', style], check=True)
    prompt = prompt_for(spec); open(os.path.join(a.out, 'prompt.txt'), 'w').write(prompt + '\n')
    ok, rec = P.call(prompt, [p4, style], a.model, ratio(w, h), painted, a.size)
    with open(os.path.join(a.out, 'cost.jsonl'), 'a') as f: f.write(json.dumps(rec) + '\n')
    print(json.dumps({k: rec.get(k) for k in ('cost_usd', 'secs', 'error')}))
    if not ok: sys.exit(1)
    json.dump({'area': a.id, 'map': a.id, 'size': [w, h], 'model': a.model, 'painted_whole': True, 'image_size': a.size, 'style': spec['style']},
              open(os.path.join(a.out, 'run.json'), 'w'), indent=1)
    P.reduce(painted, w, h, result); print(result)


if __name__ == '__main__':
    main()
