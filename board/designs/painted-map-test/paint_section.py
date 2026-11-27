#!/usr/bin/env python3
"""paint_section.py: test of the painted-room recipe on a section of the outdoor map (author 27 Nov: "I wonder if something of this
method of the rooms we can copy for the general map" -> "lets try"). A TEST for the author's eyes: nothing goes into game-v2.

The plan is the current Brindlemere section as the player sees it (ground + over), shown at 4x; the style anchors are two approved
painted rooms (Kettle p04, Rowan p03, at 4x) and the box cover. One Gemini call per variant (art/machine/paint_room.call), then the
room's reduction (paint_room.reduce: one box reduction to exactly w*16 x h*16, own 128 colours, no dither).

    python3 board/designs/painted-map-test/paint_section.py <variant> [--x 7 --y 15 --w 24 --h 16]
"""
import argparse, json, os, subprocess, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
sys.path.insert(0, os.path.join(ROOT, 'art', 'machine'))
import paint_room  # noqa: E402
from restyle import ratio  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
MAPS = os.path.join(ROOT, 'game-v2', 'assets', 'maps')
ROOMS = [os.path.join(ROOT, 'art/machine/out/brass-kettle/p04/result.png'), os.path.join(ROOT, 'art/machine/out/rowan-house/p03/result.png')]
COVER = os.path.join(ROOT, 'story/art/cinder-king-cover.png')

BASE = ("Four reference images. IMAGE 1 is the plan: a section of the village of Brindlemere, seen from above, for a top-down "
        "pixel-art RPG; it is {w} cells wide and {h} cells tall (one cell = one 16 px ground tile; the hero is about two cells tall). "
        "Its layout is approved and must not change. Repaint IMAGE 1 as ONE finished picture of the same place: a quiet English "
        "village green in late summer, a duck pond with reeds, a stone-and-thatch cottage with its door and a bench, the dirt road "
        "winding past, a big tree, the edge of a second thatched cottage. Keep from IMAGE 1 exactly, pixel for pixel in position: "
        "every building's outline, roof, walls, door and windows where they are and the same size; the road's path and width; the "
        "pond's shoreline (every bend and inlet in the same place) and the island-like reed clumps where they are; the tree and the "
        "wooden bench where they are; the edges of the picture cut things exactly where IMAGE 1 cuts them. Only the painting changes: "
        "richer grass with soft variation and small flowers, the road as packed earth with a soft edge, the water with gentle "
        "reflections and a reedy, muddy bank, thatch and stone with depth and light. IMAGES 2 and 3 are two rooms from the same game, "
        "painted whole and approved: paint in their style: the same warm palette, the same light from the upper left, the same "
        "painterly 16-bit pixel-art look with clean dark outlines, the same 3/4 top-down view (fronts of buildings toward the viewer, "
        "roofs seen from above, like Pokemon FireRed towns, but medieval English). IMAGE 4 is the game's box cover: take its colour "
        "and mood for the outdoors (golden light, deep greens, warm stone), not its view or composition. Do not copy anything from "
        "IMAGES 2-4. STRICT RULES: every building square to the grid with its front face toward the viewer, never rotated, never "
        "isometric or at an angle. Nothing hanging: no washing lines, no clothes, no cloth or fabric hung up anywhere. No people, no "
        "animals (leave out the ducks and the cat), no text, no letters, no grid lines. The picture is the section only, filling the "
        "frame edge to edge, no border, no margin.")
# added after v1 (v1 painted the cottage reflected upside down in the pond, though the cottage stands north of it):
NO_REFLECT = (" The water reflects only sky and a little of the reeds at its edge: no reflection of any building, tree or bench in "
              "the pond.")
EXTRA = {
    'v1': '',
    'v2': (' Be strict about the layout: if in doubt, keep IMAGE 1\'s shapes and only repaint their surfaces; the road keeps its '
           'stepped, blocky edge on the 16 px grid softened by a few pixels, no wider and no narrower; the pond keeps its angular, '
           'stepped shoreline with every corner and inlet where IMAGE 1 has it (including the narrow channel running down at the '
           'bottom right), only softened by a few pixels of muddy bank.'),
    'v3': (' Paint it a little brighter and more storybook, closer to IMAGE 4\'s colours, with a few wildflowers along the road and '
           'the pond bank, but the same layout.'),
}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('variant')
    ap.add_argument('--x', type=int, default=7); ap.add_argument('--y', type=int, default=15)
    ap.add_argument('--w', type=int, default=24); ap.add_argument('--h', type=int, default=16)
    ap.add_argument('--model', default='google/gemini-3.1-flash-image')
    ap.add_argument('--reduce-only', action='store_true')
    a = ap.parse_args()
    out = os.path.join(HERE, 'runs', a.variant); os.makedirs(out, exist_ok=True)
    T = 16
    section, plan4, painted, result = (os.path.join(out, f) for f in ('section.png', 'plan-4x.png', 'painted.png', 'result.png'))
    if not a.reduce_only:
        subprocess.run(['magick', os.path.join(MAPS, 'brindlemere.png'), os.path.join(MAPS, 'brindlemere-over.png'), '-composite',
                        '-crop', f'{a.w * T}x{a.h * T}+{a.x * T}+{a.y * T}', '+repage', section], check=True)
        subprocess.run(['magick', section, '-filter', 'point', '-resize', '400%', plan4], check=True)
        refs = [plan4]
        for i, r in enumerate(ROOMS):
            p = os.path.join(out, f'anchor{i + 1}-4x.png')
            subprocess.run(['magick', r, '-filter', 'point', '-resize', '400%', p], check=True); refs.append(p)
        cov = os.path.join(out, 'cover-1024.png')
        subprocess.run(['magick', COVER, '-resize', '1024x1024', cov], check=True); refs.append(cov)
        prompt = BASE.format(w=a.w, h=a.h) + ('' if a.variant == 'v1' else NO_REFLECT) + EXTRA[a.variant]
        open(os.path.join(out, 'prompt.txt'), 'w').write(prompt + '\n')
        ok, rec = paint_room.call(prompt, refs, a.model, ratio(a.w, a.h), painted)
        rec['what'] = 'paint_section ' + a.variant
        with open(os.path.join(out, 'cost.jsonl'), 'a') as f: f.write(json.dumps(rec) + '\n')
        print(json.dumps({k: rec.get(k) for k in ('cost_usd', 'secs', 'error')}))
        if not ok: sys.exit(1)
        json.dump({'map': 'brindlemere', 'window': {'x': a.x, 'y': a.y, 'w': a.w, 'h': a.h}, 'model': a.model, 'refs': refs,
                   'variant': a.variant}, open(os.path.join(out, 'run.json'), 'w'), indent=1)
    paint_room.reduce(painted, a.w, a.h, result)
    print(result)


if __name__ == '__main__':
    main()
