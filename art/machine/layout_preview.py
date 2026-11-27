"""layout_preview.py: an area's layout plan drawn with its real pieces, so the author sees the place before the map machine builds it
(author, 27 Nov: "lets do the layout. Keep me posted").

The plan (JSON) is in tiles of 16 px: the map's size; ground areas (fields, water as ellipses or boxes, stream bands, roads as lists of
boxes); buildings by vector id with the anchor = the bottom-left tile of the picture (as in the machine's plan.json); trees and props by
library or vector picture. Textures for grass, road, wheat and water are cut from a painted map (the game's town.png today).
    python3 layout_preview.py <plan.json> <out.png> [--grid]
"""
import json, os, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
T = 16


def main(plan_path, out, grid=False):
    plan = json.load(open(plan_path)); W, H = plan['size']; tex = plan['textures']; tmp = tempfile.mkdtemp()
    src = os.path.expanduser(tex['from'])
    for name, (x, y, w, h) in tex['crops'].items():
        subprocess.run(['magick', src, '-crop', f'{w}x{h}+{x}+{y}', '+repage', f'{tmp}/{name}.png'], check=True)
    cmd = ['magick', '-size', f'{W * T}x{H * T}', f'tile:{tmp}/grass.png']
    def layer(texture, draw):                       # a texture through a mask drawn with magick primitives
        m = f'{tmp}/m{len(os.listdir(tmp))}.png'
        subprocess.run(['magick', '-size', f'{W * T}x{H * T}', 'xc:black', '-fill', 'white'] + sum([['-draw', d] for d in draw], []) + [m], check=True)
        t = f'{tmp}/l{len(os.listdir(tmp))}.png'
        subprocess.run(['magick', '-size', f'{W * T}x{H * T}', f'tile:{tmp}/{texture}.png', m, '-alpha', 'off', '-compose', 'CopyOpacity', '-composite', t], check=True)
        return ['(', t, ')', '-compose', 'over', '-composite']
    box = lambda b: f'rectangle {b[0] * T},{b[1] * T} {(b[0] + b[2]) * T - 1},{(b[1] + b[3]) * T - 1}'
    ell = lambda e: f'ellipse {e[0] * T},{e[1] * T} {e[2] * T},{e[3] * T} 0,360'
    for f in plan.get('fields', []): cmd += layer('wheat', [box(f)])
    poly = lambda pts: 'polygon ' + ' '.join(f'{x * T},{y * T}' for x, y in pts)
    def stroke(texture, paths):                     # winding roads and streams: polylines drawn with a width (tiles)
        out = []
        for pth in paths:
            m = f'{tmp}/s{len(os.listdir(tmp))}.png'
            pts = ' '.join(f'{x * T},{y * T}' for x, y in pth['pts'])
            subprocess.run(['magick', '-size', f'{W * T}x{H * T}', 'xc:black', '-fill', 'none', '-stroke', 'white', '-strokewidth', str(pth['w'] * T),
                            '-draw', f'stroke-linejoin round stroke-linecap round polyline {pts}', m], check=True)
            l = f'{tmp}/l{len(os.listdir(tmp))}.png'
            subprocess.run(['magick', '-size', f'{W * T}x{H * T}', f'tile:{tmp}/{texture}.png', m, '-alpha', 'off', '-compose', 'CopyOpacity', '-composite', l], check=True)
            out += ['(', l, ')', '-compose', 'over', '-composite']
        return out
    water = [ell(e) for e in plan.get('ponds', [])] + [box(s) for s in plan.get('streams', [])] + [poly(p) for p in plan.get('pond_polys', [])]
    if water:
        edge = [ell([e[0], e[1], e[2] + 0.4, e[3] + 0.4]) for e in plan.get('ponds', [])]
        if edge: cmd += layer('bank', edge)
        cmd += layer('water', water)
    if plan.get('stream_paths'): cmd += stroke('water', plan['stream_paths'])
    if plan.get('roads'): cmd += layer('road', [box(r) for r in plan['roads']])   # after the water: a road over the stream is its bridge
    if plan.get('road_paths'): cmd += stroke('road', plan['road_paths'])
    for o in sorted(plan['objects'], key=lambda o: o['y']):        # back to front
        pic = o['pic'] if os.path.isabs(o['pic']) else os.path.join(os.path.expanduser(plan['pieces']), o['pic'])
        w, h = map(int, subprocess.run(['magick', 'identify', '-format', '%w %h', pic], capture_output=True, text=True).stdout.split())
        cmd += ['(', pic, ')', '-geometry', f'+{o["x"] * T}+{(o["y"] + 1) * T - h}', '-compose', 'over', '-composite']
    if grid:
        g = f'{tmp}/grid.png'
        d = [f'line {x * T},0 {x * T},{H * T}' for x in range(0, W, 4)] + [f'line 0,{y * T} {W * T},{y * T}' for y in range(0, H, 4)]
        subprocess.run(['magick', '-size', f'{W * T}x{H * T}', 'xc:none', '-stroke', '#ffffff40'] + sum([['-draw', x] for x in d], []) + [g], check=True)
        cmd += ['(', g, ')', '-compose', 'over', '-composite']
    subprocess.run(cmd + [out], check=True)
    print(out, W * T, H * T)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], '--grid' in sys.argv)
