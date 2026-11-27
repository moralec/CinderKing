"""doorsize.py: the height of a building piece's front door, in px (author, 27 Nov: "houses have different proportions. We need to scale
them up with a standard door size"). The rule (sizes.json scale.door_h) says a door is 0.9 x Rowan's height; this finds the door the
piece was drawn with, so a piece can be redrawn on a canvas sized to make its door right (doorfit.py).

How: the door column from pieces.door_column; in a band 5 px wide around it, the lower half of the piece is scanned bottom-up for rows
markedly darker than the wall beside the door (the door leaf, or its dark opening); the door is the tallest run of such rows (a 1-2 px
light gap allowed, for a door's frame or knocker). Returns (height, top, bottom, column) or None.
    python3 doorsize.py <piece.png> [--mark out.png]
"""
import sys
from pix import load
from pieces import door_column


def lum(p): return 0.3 * p[0] + 0.59 * p[1] + 0.11 * p[2]


def door(im):
    cx, _ = door_column(im)
    w, h = im.w, im.h
    band = [x for x in range(max(0, cx - 2), min(w, cx + 3))]
    side = [x for x in range(w) if abs(x - cx) in range(7, 14)]
    rows = []
    for y in range(h - 1, h // 3, -1):
        c = [lum(im.px(x, y)) for x in band if im.alpha(x, y) > 127]
        s = [lum(im.px(x, y)) for x in side if 0 <= x < w and im.alpha(x, y) > 127]
        rows.append((y, bool(c) and bool(s) and (sum(c) / len(c)) < 0.72 * (sum(s) / len(s))))
    best, run, gap, start = None, 0, 0, None
    for y, dark in rows:
        if dark:
            if run == 0: start = y
            run += 1 + gap; gap = 0
            if best is None or run > best[0]: best = (run, y, start)
        elif run:
            gap += 1
            if gap > 2: run, gap = 0, 0
    if not best: return None
    n, top, bottom = best
    return bottom - top + 1, top, bottom, cx


if __name__ == '__main__':
    im = load(sys.argv[1]); d = door(im)
    print(sys.argv[1], 'door', d)
    if d and '--mark' in sys.argv:
        import subprocess
        out = sys.argv[sys.argv.index('--mark') + 1]; hgt, top, bottom, cx = d
        subprocess.run(['magick', sys.argv[1], '-fill', 'none', '-stroke', 'red', '-draw', f'rectangle {cx - 4},{top} {cx + 4},{bottom}', out], check=True)
