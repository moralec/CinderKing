#!/usr/bin/env python3
"""face.py: Rowan's face redrawn pixel by pixel on every frame (author, 26 Nov: "for manual edits, I prefer that we focus on editing the
face pixel by pixel"). The face is designed by hand once per facing (FRONT, SIDE below: a grid of letters, one per pixel) and placed on
each frame where the frame's face is: the skin area under the fringe is found, its first full row is the brow line. Colours are the
frame's own (skin = its most common skin colour, the rest the nearest of its palette), so every outfit keeps its palette.

  python3 art/characters/face.py <in_dir> <out_dir>      (frames named walk-<facing>-N.png; walk-up is copied as it is)
"""
import glob, os, sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'machine'))
from pix import load, save

# one letter per pixel, centred on the face's middle column ('.' = leave the frame's pixel):
#   s skin, d skin shade, e eye, b brow, c cheek, m mouth
FRONT = [            # rows from the brow line down; 9 wide, centre column 4. Face E (author, 26 Nov: "great"): the other characters' eyes
    ".bbsssbb.",     #   (2 x 2, dark, a light highlight) so Rowan blends in with Orwyn, Maren, Pella, Mabel
    ".hessshe.",
    ".eesssee.",
    ".csssssc.",
    "...sms...",
]
SIDE = [             # facing LEFT (mirrored for right); column 0 = the front of the face (nose side)
    "sbss",
    "sess",
    "scss",
    "smss",
]
ROLE = {'h': (238, 232, 214), 's': None, 'd': (172, 100, 76), 'e': (40, 24, 28), 'b': (120, 64, 34), 'c': (222, 122, 104), 'm': (150, 72, 60)}


def is_skin(c):
    r, g, b = c
    return r > 150 and 80 < g < 150 and 50 < b < 120 and r - g > 50


def colours(im):
    return {tuple(im.buf[i:i + 3]) for i in range(0, len(im.buf), 4) if im.buf[i + 3]}


def nearest(c, pal):
    return min(pal, key=lambda p: sum((a - b) ** 2 for a, b in zip(p, c)))


def place(im, grid, cx, top, mirror=False):
    pal = colours(im)
    W = im.w
    skins = [tuple(im.buf[(y * W + x) * 4:(y * W + x) * 4 + 3]) for y in range(top, top + len(grid)) for x in range(max(0, cx - 5), min(W, cx + 6))
             if im.buf[(y * W + x) * 4 + 3] and is_skin(tuple(im.buf[(y * W + x) * 4:(y * W + x) * 4 + 3]))]
    if not skins: return False
    skin = max(set(skins), key=skins.count)
    want = {k: (skin if v is None else nearest(v, pal | {v})) for k, v in ROLE.items()}
    for j, row in enumerate(grid):
        for i, ch in enumerate(row):
            if ch == '.': continue
            x = cx - (len(row) // 2) + i if not mirror else cx + (len(row) // 2) - i
            y = top + j
            if 0 <= x < W and 0 <= y < im.h and im.buf[(y * W + x) * 4 + 3] and tuple(im.buf[(y * W + x) * 4:(y * W + x) * 4 + 3]) != (40, 36, 40):   # never over the outline
                im.buf[(y * W + x) * 4:(y * W + x) * 4 + 3] = bytes(want[ch])
    return True


def face_box(im):
    """(first skin row, the face's middle column, left-most skin x, right-most skin x) in the head (top third of the figure)."""
    W = im.w
    ys = [y for y in range(im.h) for x in range(W) if im.buf[(y * W + x) * 4 + 3]]
    y0, y1 = min(ys), max(ys)
    for y in range(y0, y0 + (y1 - y0) // 3):
        xs = [x for x in range(W) if im.buf[(y * W + x) * 4 + 3] and is_skin(tuple(im.buf[(y * W + x) * 4:(y * W + x) * 4 + 3]))]
        runs = [x for x in xs if x + 1 in xs and x + 2 in xs]        # a solid run of 3 skin pixels, not stray pixels in the hair
        if runs:
            rows = [[x for x in range(W) if im.buf[(yy * W + x) * 4 + 3] and is_skin(tuple(im.buf[(yy * W + x) * 4:(yy * W + x) * 4 + 3]))] for yy in (y + 1, y + 2)]
            allx = xs + rows[0] + rows[1]
            return y, round(sum(allx) / len(allx)), min(allx), max(allx)
    return None


def main(src, out):
    os.makedirs(out, exist_ok=True)
    done = 0
    for f in sorted(glob.glob(os.path.join(src, 'walk-*.png'))):
        name = os.path.basename(f); im = load(f)
        fb = face_box(im) if not name.startswith('walk-up') else None
        if fb:
            top, cx, xl, xr = fb
            if name.startswith('walk-down'):
                done += place(im, FRONT, cx, top)
            elif name.startswith('walk-left'):
                done += place(im, SIDE, xl + len(SIDE[0]) // 2, top)
            elif name.startswith('walk-right'):
                done += place(im, SIDE, xr - len(SIDE[0]) // 2, top, mirror=True)
        save(im, os.path.join(out, name))
    return done


if __name__ == '__main__':
    print(main(sys.argv[1], sys.argv[2]), 'faces redrawn')
