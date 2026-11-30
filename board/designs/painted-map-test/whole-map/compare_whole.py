#!/usr/bin/env python3
"""compare_whole.py: the whole-map test's pictures and measure.

    uv run --with pillow python3 board/designs/painted-map-test/whole-map/compare_whole.py w1 w2

Writes next to this script:
  side-by-side-1x.png    current (ground + over) | each run's result, at game size
  crops-3x.png           the pond, the chapel, Rowan's house, the east gate: current | each run, at 3x
  doors-4x.png           every door of the map, 5 x 5 cells round it: current | each run, at 4x (the yellow box is the door cell)
  walk-grid-<run>-2x.png the CURRENT walk grid on the run's result at 2x (red solid, blue water, yellow doors, white spots);
                         cells flagged as a meaningful solid/open change are boxed in magenta
  measure.json           the flagged cells per run, by kind

Per 16 px cell, the section test's colour classes (compare.py: W water, g grass/tree, r earth/thatch/sandstone, o other; grass from hue 50, not 60, for the sunlit yellow-green grass) in the
current picture and in the painting. A change is MEANINGFUL (it would change the walk grid) when:
  water_now_dry     grid says water (3) and under half the painted cell is water
  walk_now_water    grid says walk/door (1, 4) and over half the painted cell is water
  solid_now_open    grid says solid (2), the current cell is under half grass, the painted cell is over 3/4 grass
                    (a wall, roof or fence painted away; trees are grass in both, so they do not count)
  open_now_built    grid says walk (1), the current cell is over 3/4 grass or earth, the painted cell is over half 'other'
                    (something dark and solid painted onto open ground)
Road edges softening (earth <-> grass on walk cells) is NOT meaningful (both are walk) and is counted apart as context.
"""
import colorsys, json, os, sys

from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..'))
T = 16
AREAS = [('the pond', 7, 21, 25, 16), ('the chapel', 18, 1, 16, 12), ("Rowan's house", 36, 25, 16, 12), ('the east gate', 48, 3, 16, 12)]


def kind(r, g, b):
    h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
    h *= 360
    if 185 <= h <= 250 and s > 0.15 and b > 70: return 'W'
    if 50 <= h < 150 and s > 0.25: return 'g'   # 50 not 60: the painting's sunlit grass is yellow-green (hue 54-61)
    if 15 <= h < 50 and 0.18 < s < 0.62 and v > 0.45: return 'r'
    return 'o'


def fractions(img, w, h):
    px = img.convert('RGB').load()
    out = []
    for cy in range(h):
        row = []
        for cx in range(w):
            n = {'W': 0, 'g': 0, 'r': 0, 'o': 0}
            for y in range(cy * T, cy * T + T):
                for x in range(cx * T, cx * T + T):
                    n[kind(*px[x, y])] += 1
            row.append({k: v / (T * T) for k, v in n.items()})
        out.append(row)
    return out


def label(im, text, bar=26):
    out = Image.new('RGB', (im.width, im.height + bar), (24, 22, 20)); out.paste(im, (0, bar))
    ImageDraw.Draw(out).text((8, 6), text, fill=(240, 230, 210), stroke_width=1, stroke_fill=(0, 0, 0))
    return out


def row_of(ims, gap=12, bg=(24, 22, 20)):
    W = sum(i.width for i in ims) + gap * (len(ims) - 1); H = max(i.height for i in ims)
    s = Image.new('RGB', (W, H), bg); x = 0
    for i in ims: s.paste(i, (x, 0)); x += i.width + gap
    return s


def col_of(ims, gap=12, bg=(24, 22, 20)):
    W = max(i.width for i in ims); H = sum(i.height for i in ims) + gap * (len(ims) - 1)
    s = Image.new('RGB', (W, H), bg); y = 0
    for i in ims: s.paste(i, (0, y)); y += i.height + gap
    return s


def main():
    runs = sys.argv[1:]
    tmj = json.load(open(os.path.join(ROOT, 'game-v2/data/maps/brindlemere.tmj')))
    w, h = tmj['width'], tmj['height']
    walk = [l for l in tmj['layers'] if l['name'] == 'walk'][0]['data']
    grid = [[walk[y * w + x] for x in range(w)] for y in range(h)]
    objs = [o for l in tmj['layers'] if l['type'] == 'objectgroup' for o in l['objects']]
    spots = [(o['name'], int(o['x'] // T), int(o['y'] // T)) for o in objs if o.get('type') in ('spot', 'door')]
    doors = [(o['name'], int(o['x'] // T), int(o['y'] // T)) for o in objs if o.get('type') == 'door']
    cur = Image.open(os.path.join(HERE, 'runs', runs[0], 'current.png')).convert('RGB')
    res = {r: Image.open(os.path.join(HERE, 'runs', r, 'result.png')).convert('RGB') for r in runs}
    names = {r: f'painted {r} (one 4K call, 5056 x 3392, reduced once to 1024 x 704)' for r in runs}

    # 1x side by side
    row_of([label(cur, 'current (ground + over), 1024 x 704')] + [label(res[r], names[r]) for r in runs]).save(
        os.path.join(HERE, 'side-by-side-1x.png'))

    # 3x crops of four areas
    rows = []
    for name, x, y, cw, ch in AREAS:
        box = (x * T, y * T, (x + cw) * T, (y + ch) * T)
        big = lambda im: im.crop(box).resize((cw * T * 3, ch * T * 3), Image.NEAREST)
        rows.append(row_of([label(big(cur), f'{name}: current (x {x}..{x + cw - 1}, y {y}..{y + ch - 1})')] +
                           [label(big(res[r]), f'{name}: {r}') for r in runs]))
    col_of(rows, gap=20).save(os.path.join(HERE, 'crops-3x.png'))

    # doors at 4x
    tiles = []
    for n, dx, dy in doors:
        x0, y0 = max(0, min(w - 5, dx - 2)), max(0, min(h - 5, dy - 3))
        box = (x0 * T, y0 * T, (x0 + 5) * T, (y0 + 5) * T)
        def big(im):
            b = im.crop(box).resize((5 * T * 4, 5 * T * 4), Image.NEAREST)
            d = ImageDraw.Draw(b); S = T * 4
            d.rectangle([(dx - x0) * S, (dy - y0) * S, (dx - x0 + 1) * S - 1, (dy - y0 + 1) * S - 1], outline=(255, 220, 0), width=3)
            return b
        tiles.append(row_of([label(big(cur), f'door {n} {dx},{dy}: current')] + [label(big(res[r]), r) for r in runs], gap=6))
    half = (len(tiles) + 1) // 2
    row_of([col_of(tiles[:half]), col_of(tiles[half:])], gap=30).save(os.path.join(HERE, 'doors-4x.png'))

    # measure + walk grid overlays
    fc = fractions(cur, w, h)
    report = {'rules': __doc__.split('MEANINGFUL', 1)[1].strip(), 'grid_counts': {
        'walk': sum(v == 1 for r in grid for v in r), 'solid': sum(v == 2 for r in grid for v in r),
        'water': sum(v == 3 for r in grid for v in r), 'door': sum(v == 4 for r in grid for v in r)}}
    for r in runs:
        fp = fractions(res[r], w, h)
        flags = {'water_now_dry': [], 'walk_now_water': [], 'solid_now_open': [], 'open_now_built': []}
        soft = 0
        for y in range(h):
            for x in range(w):
                g, c, p = grid[y][x], fc[y][x], fp[y][x]
                if g == 3 and p['W'] < 0.5: flags['water_now_dry'].append((x, y))
                elif g in (1, 4) and p['W'] > 0.5: flags['walk_now_water'].append((x, y))
                elif g == 2 and c['g'] < 0.5 and p['g'] > 0.75: flags['solid_now_open'].append((x, y))
                elif g == 1 and c['g'] + c['r'] > 0.75 and p['o'] > 0.5: flags['open_now_built'].append((x, y))
                elif g == 1 and abs(c['r'] - p['r']) > 0.5: soft += 1
        report[r] = {'meaningful_total': sum(len(v) for v in flags.values()),
                     'counts': {k: len(v) for k, v in flags.items()}, 'cells': flags,
                     'road_edge_soft_cells (walk either way, not meaningful)': soft}
        Z = 2; S = T * Z
        b = res[r].resize((w * S, h * S), Image.NEAREST).convert('RGBA')
        lay = Image.new('RGBA', b.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
        for y in range(h):
            for x in range(w):
                v = grid[y][x]; rc = [x * S, y * S, x * S + S - 1, y * S + S - 1]
                if v == 2: d.rectangle(rc, fill=(230, 30, 30, 60), outline=(230, 30, 30, 150))
                if v == 3: d.rectangle(rc, fill=(40, 90, 255, 50), outline=(60, 120, 255, 150))
                if v == 4: d.rectangle(rc, fill=(255, 220, 0, 110), outline=(255, 220, 0, 255), width=2)
        for cells in flags.values():
            for x, y in cells:
                d.rectangle([x * S + 1, y * S + 1, x * S + S - 2, y * S + S - 2], outline=(255, 0, 255, 255), width=3)
        for n, x, y in spots:
            cx, cy = x * S + S // 2, y * S + S // 2
            d.ellipse([cx - 4, cy - 4, cx + 4, cy + 4], fill=(255, 255, 255, 230), outline=(0, 0, 0, 255))
            d.text((cx + 6, cy - 6), n, fill=(255, 255, 255, 255), stroke_width=2, stroke_fill=(0, 0, 0, 255))
        im = Image.alpha_composite(b, lay).convert('RGB')
        label(im, f'{r} + the CURRENT walk grid (red solid, blue water, yellow doors, white spots; magenta = meaningful change: '
                  f'{report[r]["meaningful_total"]} cells)').save(os.path.join(HERE, f'walk-grid-{r}-2x.png'))
        print(r, report[r]['counts'], 'total', report[r]['meaningful_total'], 'soft road', soft)
    json.dump(report, open(os.path.join(HERE, 'measure.json'), 'w'), indent=1)


if __name__ == '__main__':
    main()
