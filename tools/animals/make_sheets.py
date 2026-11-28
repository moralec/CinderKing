#!/usr/bin/env python3
"""make_sheets.py: the animals' frame sheets for the engine (card V2AN), from the approved library stills (art/library/animals/).
Each sheet is one row of 8 frames of the still's size plus 1 px on top: facing right 0 idle, 1 step (up 1 px), 2 idle, 3 eat (the
head end of the body dipped 1 px; 2 for the sheep), then the same 4 facing left (mirrored). The library still's own facing is noted
here (it was drawn facing one way); nothing is redrawn by hand.
    uv run --with pillow python -I tools/animals/make_sheets.py <game root>"""
import json, os, sys
from PIL import Image
REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
# kind: (library still, the way it faces, how far the head dips when eating)
KINDS = {'hen': ('cotswold-hen', 'right', 1), 'rooster': ('cotswold-rooster', 'left', 1), 'duck': ('cotswold-duck', 'left', 1),
         'sheep': ('cotswold-sheep', 'left', 2)}

def dip(im, head_right, n):
    w, h = im.size; k = max(2, round(w * 0.4))
    box = (w - k, 0, w, h) if head_right else (0, 0, k, h)
    part = im.crop(box); out = im.copy()
    out.paste(Image.new('RGBA', part.size, (0, 0, 0, 0)), box[:2])
    out.alpha_composite(part.crop((0, 0, part.size[0], h - n)), (box[0], n))
    return out

def main(root):
    out_dir = os.path.join(root, 'assets', 'animals'); os.makedirs(out_dir, exist_ok=True)
    sizes = {}
    for kind, (lib, faces, n) in KINDS.items():
        still = Image.open(os.path.join(REPO, 'art', 'library', 'animals', lib + '.png')).convert('RGBA')
        w, h = still.size; H = h + 1
        right = still if faces == 'right' else still.transpose(Image.FLIP_LEFT_RIGHT)
        frames = []
        for f in (right, right.transpose(Image.FLIP_LEFT_RIGHT)):
            head_right = f is right
            for i, y in ((0, 1), (1, 0), (2, 1), (3, 1)):
                c = Image.new('RGBA', (w, H), (0, 0, 0, 0))
                c.alpha_composite(dip(f, head_right, n) if i == 3 else f, (0, y))
                frames.append(c)
        sheet = Image.new('RGBA', (w * 8, H), (0, 0, 0, 0))
        for i, c in enumerate(frames): sheet.alpha_composite(c, (i * w, 0))
        sheet.save(os.path.join(out_dir, kind + '.png')); sizes[kind] = [w, H]
    print(json.dumps(sizes))

if __name__ == '__main__':
    main(sys.argv[1])
