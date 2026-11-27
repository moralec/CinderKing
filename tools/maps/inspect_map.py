#!/usr/bin/env python3
"""inspect_map.py: cut a map, as the player sees it, into small overlapping sections for a visual check (author, 27 Nov: "cut the entire
map in small sections, use a visual model to check them, and then correct what it finds").

    python3 -I tools/maps/inspect_map.py <map.png> [<over.png>] [--out board/designs/map-fixes/sections] [--name <map>]

The ground picture with the over layer composited on top (what the player sees, Rowan aside) is cut into sections of 160 x 120 game px
(half a 320 x 240 screen each way), stepping 128 x 96 so neighbours overlap by 32 x 24 px and nothing falls on a cut; the last column
and row are pushed back to the map's edge. Each section is saved at 3x (nearest neighbour, for looking only) as
<out>/<map>/<col>-<row>.png, with a 16 px tile grid drawn faintly and its tile range in the file name's sidecar sections.json, plus a
contact sheet <out>/<map>/contact.png (sections at 1x) and quads <out>/<map>/quad-<c>-<r>.png (the area of 2 x 2 sections cut once
at 3x, the size a visual model reads at once; tile ranges in sections.json).

The checklist the eyes use for every section (write findings to board/designs/map-fixes/inspection-<map>.md: section, what, tiles):
  1. magenta / purple fringes or shadows        5. seams between painted pieces
  2. pieces cut off or partly erased            6. items or doors hidden under the over layer
  3. pixels bigger than the world's             7. anything that looks like hanging clothes (washing lines are banned)
  4. objects floating or misaligned with the ground  8. a painted path or road Rowan cannot walk, or a wall, fence or water edge
                                                    he can walk through (author 27 Nov: "lets make sure all paths are walkable")
For 8, lay the run's walk.png beside the section: mark_area.py's path check finds the path cells by the road's own colours (sampled
at the base run's road cells; a cell is path when most of its pixels are road-coloured) and frames in magenta every path cell that is
solid outside a building, wall, fence or the story's closed gate (its roads.json lists them, with the rule that made each solid); the
same run reports walk cells on water, inside a building, wall or gate box, or on the map's edge that is not an exit.
Fixes go through the machine (keyer.py, the run's scripts, run.py build, export_tmj.py), never by painting the exported picture.
"""
import argparse, json, os, subprocess, sys

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SW, SH, STEP_X, STEP_Y, Z, T = 160, 120, 128, 96, 3, 16


def starts(total, size, step):
    if total <= size: return [0]
    s = list(range(0, total - size + 1, step))
    if s[-1] != total - size: s.append(total - size)
    return s


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('map'); ap.add_argument('over', nargs='?')
    ap.add_argument('--out', default=os.path.join(REPO, 'board', 'designs', 'map-fixes', 'sections'))
    ap.add_argument('--name')
    a = ap.parse_args()
    name = a.name or os.path.splitext(os.path.basename(a.map))[0]
    out = os.path.join(a.out, name)
    os.makedirs(out, exist_ok=True)
    seen = os.path.join(out, 'seen.png')
    cmd = ['magick', a.map] + (['(', a.over, ')', '-compose', 'over', '-composite'] if a.over else []) + ['-alpha', 'off', seen]
    subprocess.run(cmd, check=True)
    W, H = map(int, subprocess.run(['magick', 'identify', '-format', '%w %h', seen], capture_output=True, text=True).stdout.split())
    xs, ys = starts(W, SW, STEP_X), starts(H, SH, STEP_Y)
    meta, tiles = {}, []
    for r, y in enumerate(ys):
        for c, x in enumerate(xs):
            w, h = min(SW, W), min(SH, H)
            f = os.path.join(out, f'{c}-{r}.png')
            grid = []
            for gx in range(-(x % T) + T if x % T else 0, w, T): grid += ['-draw', f'line {gx * Z},0 {gx * Z},{h * Z}']
            for gy in range(-(y % T) + T if y % T else 0, h, T): grid += ['-draw', f'line 0,{gy * Z} {w * Z},{gy * Z}']
            subprocess.run(['magick', seen, '-crop', f'{w}x{h}+{x}+{y}', '+repage', '-filter', 'point', '-resize', f'{Z * 100}%',
                            '-stroke', '#ffffff22', '-fill', 'none'] + grid + [f], check=True)
            meta[f'{c}-{r}'] = {'px': [x, y, w, h], 'tiles': [x // T, y // T, (x + w - 1) // T, (y + h - 1) // T]}
            tiles.append(f)
    for r in range(0, len(ys), 2):          # a quad: the map area the 2 x 2 sections cover, cut once (no seam repeated), at 3x
        for c in range(0, len(xs), 2):
            x0, y0 = xs[c], ys[r]
            x1 = min(W, xs[min(c + 1, len(xs) - 1)] + SW); y1 = min(H, ys[min(r + 1, len(ys) - 1)] + SH)
            subprocess.run(['magick', seen, '-crop', f'{x1 - x0}x{y1 - y0}+{x0}+{y0}', '+repage', '-filter', 'point', '-resize',
                            f'{Z * 100}%', os.path.join(out, f'quad-{c // 2}-{r // 2}.png')], check=True)
            meta[f'quad-{c // 2}-{r // 2}'] = {'px': [x0, y0, x1 - x0, y1 - y0], 'tiles': [x0 // T, y0 // T, (x1 - 1) // T, (y1 - 1) // T]}
    subprocess.run(['magick', 'montage'] + sum([[f, '-label', ''] for f in []], []) + tiles + ['-resize', '33.34%', '-geometry', '+2+2',
                    '-tile', f'{len(xs)}x', '-background', '#1b1b1b', os.path.join(out, 'contact.png')], check=True)
    json.dump({'map': os.path.relpath(os.path.abspath(a.map), REPO), 'over': a.over and os.path.relpath(os.path.abspath(a.over), REPO),
               'section': [SW, SH], 'step': [STEP_X, STEP_Y], 'zoom': Z, 'cols': len(xs), 'rows': len(ys), 'sections': meta},
              open(os.path.join(out, 'sections.json'), 'w'), indent=1)
    os.remove(seen)
    print(f'{name}: {len(xs)} x {len(ys)} sections in {os.path.relpath(out, REPO)}')


if __name__ == '__main__':
    main()
