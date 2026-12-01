"""Walk behind buildings (the author, 29 Nov). Usage, from the repo root:

    python3 tools/maps/roofmask.py cinderking/assets/maps/brindlemere.png <over in> <over out> tools/maps/roofs-brindlemere.txt

Run it again after a re-export (export_tmj.py copies the run's over.png, without the roofs); the walk cells are in
tools/maps/places/brindlemere.json "walk".

ROOFS: one building per line, cells x0 x1 y0 y1 name [last pixel column]; in each column the roof starts at the first run
of four non-grass pixels (smoothed over 7 columns); those pixels are copied onto the front layer."""
import sys, subprocess, re, os, tempfile
G, O, OUT, R = sys.argv[1:5]
def pixels(path, X, Y, w, h):
    t = subprocess.run(['magick', path, '-crop', f'{w}x{h}+{X}+{Y}', '+repage', 'txt:-'], capture_output=True, text=True).stdout
    px = {}
    for ln in t.splitlines()[1:]:
        m = re.match(r'(\d+),(\d+): \((\d+(?:\.\d+)?),(\d+(?:\.\d+)?),(\d+(?:\.\d+)?)', ln)
        if m: px[int(m[1]), int(m[2])] = tuple(float(v) for v in m.groups()[2:5])
    return px
tmp = tempfile.mkdtemp(); acc = os.path.join(tmp, 'acc.png'); subprocess.run(['cp', O, acc])
for line in open(R):
    if not line.strip(): continue
    f = line.split(); x0, x1, y0, y1, name = f[:5]; x0, x1, y0, y1 = map(int, (x0, x1, y0, y1))
    pxr = int(f[5]) if len(f) > 5 else None   # optional: the roof's last pixel column on the map
    X, Y, w, h = x0 * 16 - 16, y0 * 16, (x1 - x0 + 3) * 16, (y1 - y0 + 1) * 16
    px = pixels(G, X, Y, w, h)
    s = max(px.values(), key=lambda c: max(c))[0] and 255.0
    dark = lambda c: (0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]) / 255 < 0.24 and not (c[1] > c[0] + 6 and c[1] > c[2] + 6)
    green = lambda c: c[1] > c[0] + 6 and c[1] > c[2] + 6
    raw = [None] * w
    grass = lambda c: c[1] >= c[0] - 12 and c[2] < c[1] - 25
    last = w - 16 if pxr is None else min(w - 16, pxr - X + 1)
    for x in range(16, last):                       # the building's own columns only
        for y in range(h - 4):
            if all(not grass(px[x, y + k]) for k in range(4)):
                raw[x] = y; break
    tops = [None] * w
    for x in range(w):                               # the median of the column and its 3 neighbours each side
        win = sorted(t for t in raw[max(0, x - 3):x + 4] if t is not None)
        if len(win) >= 4: tops[x] = win[len(win) // 2]
    if not any(t is not None for t in tops): print(name, 'no roof found'); continue
    mask = {(x, yy) for x in range(w) if tops[x] is not None for yy in range(tops[x], h)}
    top = min(t for t in tops if t is not None)
    pbm = os.path.join(tmp, 'm.pbm')
    with open(pbm, 'w') as f:
        f.write(f'P1\n{w} {h}\n' + '\n'.join(' '.join('0' if (x, y) in mask else '1' for x in range(w)) for y in range(h)) + '\n')
    piece = os.path.join(tmp, 'p.png')
    subprocess.run(['magick', G, '-crop', f'{w}x{h}+{X}+{Y}', '+repage', pbm, '-alpha', 'off',
                    '-compose', 'CopyOpacity', '-composite', piece], check=True)
    subprocess.run(['magick', acc, piece, '-geometry', f'+{X}+{Y}', '-compose', 'Over', '-composite', acc], check=True)
    print(name, 'roof line at pixel row', Y + top, f'(cell {(Y + top) // 16})')
subprocess.run(['cp', acc, OUT])
