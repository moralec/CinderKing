# Rowan's fight strips grow by the five poses of gen5.py (fight redesign step 1, 15 Dec; the author: "go with your recommendations and
# go ahead and generate all visuals"): frames 12-16 are the big overhead raise, the overhead chop, the rising back-slash, the
# overswing and the stumble forward (px/rowan-c1, -c2, -blunt-c, -axe-c, cut by process2.py at the blade sheets' scale 0.0548). The
# raised blade is taller than the old 46 px cell, so every cell grows to 56 x 54: the old twelve frames are copied with their feet on
# the bottom row, as before, so nothing that was drawn moves. Run: uv run --with pillow python make_crit_strips.py <cinderking/assets>
import os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = sys.argv[1]
OW, OH, W, H, OLD = 56, 46, 56, 54, 12

def figure(im):
    """Only the figure: the largest 8-connected part of the opaque pixels and any part within 2 px of it (the cutter took a piece of
    the next figure's cloak into some boxes, and a speck or two); then cropped to what is left."""
    w, h = im.size; a = im.load(); seen = {}; parts = []
    for y in range(h):
        for x in range(w):
            if a[x, y][3] > 0 and (x, y) not in seen:
                st, part = [(x, y)], []; seen[(x, y)] = len(parts)
                while st:
                    p = st.pop(); part.append(p)
                    for dx in (-1, 0, 1):
                        for dy in (-1, 0, 1):
                            q = (p[0] + dx, p[1] + dy)
                            if 0 <= q[0] < w and 0 <= q[1] < h and q not in seen and a[q][3] > 0: seen[q] = len(parts); st.append(q)
                parts.append(part)
    big = max(parts, key=len); near = set()
    for (x, y) in big:
        for dx in range(-2, 3):
            for dy in range(-2, 3): near.add((x + dx, y + dy))
    keep = [p for part in parts if part is big or any(q in near for q in part) for p in part]
    out = Image.new('RGBA', im.size)
    for q in keep: out.putpixel(q, a[q])
    return out.crop(out.getbbox())
px = lambda d, i: figure(Image.open(f'{HERE}/px/{d}/px-{i:02d}.png').convert('RGBA'))
# per weapon: the strip and the (folder, frame) of raise, chop, back-slash, overswing, stumble. The blade's chop is the second sheet's
# (the first's chop read as a raise); its raise is the first's (the second drew it twice the size)
PICK = {
  'rowan-arena': [('rowan-c1', 1), ('rowan-c2', 2), ('rowan-c1', 3), ('rowan-c1', 4), ('rowan-c1', 5)],
  'rowan-arena-blunt': [('rowan-blunt-c', i) for i in range(1, 6)],
  'rowan-arena-axe': [('rowan-axe-c', i) for i in range(1, 6)],
}
for name, pick in PICK.items():
    path = f'{OUT}/people/{name}.png'
    old = Image.open(path).convert('RGBA')
    n = old.width // OW
    if old.height == H and n == OLD + len(pick):
        old = old.crop((0, 0, OLD * W, H)); n = OLD; tall = True   # run again: the old frames are already in tall cells
    else:
        assert old.height == OH and n == OLD, (name, old.size)
        tall = False
    im = Image.new('RGBA', (W * (OLD + len(pick)), H))
    for i in range(OLD):
        cell = old.crop((i * W, 0, i * W + W, H)) if tall else old.crop((i * OW, 0, i * OW + OW, OH))
        im.alpha_composite(cell, (i * W, H - cell.height))
    for k, (d, j) in enumerate(pick):
        f = px(d, j)
        assert f.width <= W and f.height <= H, (name, d, j, f.size)
        im.alpha_composite(f, ((OLD + k) * W + (W - f.width) // 2, H - f.height))
    im.save(path); print(name, im.size)
