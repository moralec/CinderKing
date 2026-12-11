# Rowan's fight strips by weapon kind (the author, 10 Dec: "just broad categories"): the frames of gen4.py's sheets (px/rowan-<kind>-a,
# -b, cut by process2.py at the blade sheets' scale 0.0548) in the order of make_strips.py's Rowan strip, in cells of the blade strip's
# size (56 x 46), each frame centred with its feet on the bottom row. Run: uv run --with pillow python make_weapon_strips.py <cinderking/assets>
import glob, os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = sys.argv[1]; W, H = 56, 46
px = lambda d: [Image.open(p).convert('RGBA') for p in sorted(glob.glob(f'{HERE}/px/{d}/px-*.png'))]
for kind in ('blunt', 'axe'):
    a, b = px(f'rowan-{kind}-a'), px(f'rowan-{kind}-b')
    frames = a[0:4] + [b[4], a[4], a[5], a[6], b[3]] + b[0:3]
    im = Image.new('RGBA', (W * len(frames), H))
    for i, f in enumerate(frames):
        assert f.width <= W and f.height <= H, (kind, i, f.size)
        im.alpha_composite(f, (i * W + (W - f.width) // 2, H - f.height))
    im.save(f'{OUT}/people/rowan-arena-{kind}.png'); print(kind, im.size)
