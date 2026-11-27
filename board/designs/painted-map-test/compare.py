#!/usr/bin/env python3
"""compare.py: the side-by-side (current | variants, 3x), the current walk grid over each variant, and a cell-by-cell measure of what
moved (water / road / other per 16 px cell, by colour; the same classifier on the current section and on each variant).

    python3 board/designs/painted-map-test/compare.py v1 v2 v3
"""
import colorsys, json, os, subprocess, sys

from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
T, Z = 16, 3


def kind(r, g, b):
    h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
    h *= 360
    if 185 <= h <= 250 and s > 0.15 and b > 70: return 'W'          # water (blue)
    if 60 <= h < 150 and s > 0.25: return 'g'                       # grass
    if 15 <= h < 50 and 0.18 < s < 0.62 and v > 0.45: return 'r'    # road / packed earth / thatch / sandstone
    return 'o'


def cells(img, w, h):
    px = img.convert('RGB').load()
    out = []
    for cy in range(h):
        row = []
        for cx in range(w):
            n = {}
            for y in range(cy * T, cy * T + T):
                for x in range(cx * T, cx * T + T):
                    k = kind(*px[x, y]); n[k] = n.get(k, 0) + 1
            row.append(n)
        out.append(row)
    return out


def water(cs):
    return [[c.get('W', 0) >= T * T // 2 for c in row] for row in cs]


def main():
    vs = sys.argv[1:]
    run = json.load(open(os.path.join(HERE, 'runs', vs[0], 'run.json')))
    X, Y, w, h = (run['window'][k] for k in 'xywh')
    tmj = json.load(open(os.path.join(ROOT, 'game-v2/data/maps/brindlemere.tmj')))
    W = tmj['width']
    walk = [l for l in tmj['layers'] if l['name'] == 'walk'][0]['data']
    grid = [[walk[(Y + y) * W + X + x] for x in range(w)] for y in range(h)]
    spots = [(o['name'], int(o['x'] // T) - X, int(o['y'] // T) - Y) for l in tmj['layers'] if l['type'] == 'objectgroup'
             for o in l['objects'] if o.get('type') in ('spot', 'door')]
    spots = [s for s in spots if 0 <= s[1] < w and 0 <= s[2] < h]
    cur = Image.open(os.path.join(HERE, 'runs', vs[0], 'section.png')).convert('RGB')

    def big(im):
        return im.resize((w * T * Z, h * T * Z), Image.NEAREST)

    def overlay(im):
        b = big(im).convert('RGBA'); lay = Image.new('RGBA', b.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
        S = T * Z
        for y in range(h):
            for x in range(w):
                v = grid[y][x]; r = [x * S, y * S, x * S + S - 1, y * S + S - 1]
                d.rectangle(r, outline=(255, 255, 255, 40))
                if v == 2: d.rectangle(r, fill=(230, 30, 30, 70), outline=(230, 30, 30, 200))
                if v == 3: d.rectangle(r, fill=(40, 90, 255, 55), outline=(60, 120, 255, 170))
                if v == 4: d.rectangle(r, fill=(255, 220, 0, 110), outline=(255, 220, 0, 255), width=3)
        for n, x, y in spots:
            cx, cy = x * S + S // 2, y * S + S // 2
            d.ellipse([cx - 6, cy - 6, cx + 6, cy + 6], fill=(255, 255, 255, 230), outline=(0, 0, 0, 255))
            d.text((cx + 9, cy - 7), n, fill=(255, 255, 255, 255), stroke_width=2, stroke_fill=(0, 0, 0, 255))
        return Image.alpha_composite(b, lay).convert('RGB')

    def label(im, text):
        out = Image.new('RGB', (im.width, im.height + 28), (24, 22, 20)); out.paste(im, (0, 28))
        ImageDraw.Draw(out).text((8, 7), text, fill=(240, 230, 210), stroke_width=1, stroke_fill=(0, 0, 0))
        return out

    tiles = [label(big(cur), f'current: Brindlemere x {X}..{X + w - 1}, y {Y}..{Y + h - 1} (ground + over)')]
    ovs = [label(overlay(cur), 'current + its walk grid (red solid, blue water, yellow doors, white spots)')]
    cw = water(cells(cur, w, h))
    report = {}
    for v in vs:
        im = Image.open(os.path.join(HERE, 'runs', v, 'result.png')).convert('RGB')
        tiles.append(label(big(im), f'painted {v} (one Gemini call, one reduction to 16 px tiles, 128 colours)'))
        ovs.append(label(overlay(im), f'{v} + the CURRENT walk grid'))
        vw = water(cells(im, w, h))
        lost = [(x + X, y + Y) for y in range(h) for x in range(w) if cw[y][x] and not vw[y][x]]
        gained = [(x + X, y + Y) for y in range(h) for x in range(w) if vw[y][x] and not cw[y][x]]
        wcells = [(x + X, y + Y) for y in range(h) for x in range(w) if grid[y][x] == 3]
        dry_water = [c for c in wcells if not vw[c[1] - Y][c[0] - X]]
        wet_walk = [(x + X, y + Y) for y in range(h) for x in range(w) if vw[y][x] and grid[y][x] != 3]
        rows = {}
        for y in range(h):
            a = [x for x in range(w) if grid[y][x] == 3]; b = [x for x in range(w) if vw[y][x]]
            if a and b: rows[y + Y] = {'left': b[0] - a[0], 'right': b[-1] - a[-1]}
        report[v] = {'water_cells_grid': len(wcells), 'grid_water_now_dry': dry_water, 'painted_water_on_walk_cells': wet_walk,
                     'shore_shift_by_row (painted - grid, cells; + = east)': rows,
                     'water_lost_vs_current_picture': len(lost), 'water_gained_vs_current_picture': len(gained)}
    def grid_of(ims, cols):
        Wd, Hd = ims[0].width, ims[0].height
        sheet = Image.new('RGB', (Wd * cols + 12 * (cols - 1), Hd * ((len(ims) + cols - 1) // cols) + 12 * ((len(ims) - 1) // cols)), (24, 22, 20))
        for i, im in enumerate(ims):
            sheet.paste(im, ((i % cols) * (Wd + 12), (i // cols) * (Hd + 12)))
        return sheet
    grid_of(tiles, 2).save(os.path.join(HERE, 'side-by-side-3x.png'))
    grid_of(ovs, 2).save(os.path.join(HERE, 'walk-grid-overlay-3x.png'))
    json.dump(report, open(os.path.join(HERE, 'measure.json'), 'w'), indent=1)
    for v, r in report.items():
        print(v, 'grid water', r['water_cells_grid'], 'dry now', len(r['grid_water_now_dry']), 'wet walk', len(r['painted_water_on_walk_cells']))
        print('  ', r['shore_shift_by_row (painted - grid, cells; + = east)'])


if __name__ == '__main__':
    main()
