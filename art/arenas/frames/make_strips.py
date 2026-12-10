# Addendum C (approved 7 Dec): the arena frame strips from the reduced frames in px/ (made by process2.py from the Gemini sheets).
# A foe's strip: 7 cells of one size (walk 0-3, wind-up 4, attack 5, recoil 6), facing right, each frame centred with its feet
# on the cell's bottom row. Rowan's: walk 0-3, ready 4, wind-up 5, slash 6, hurt 7, drink 8, roll 9-11 (addendum F). Prints the size of each strip.
# Run: uv run --with pillow python make_strips.py <cinderking/assets>
import glob, json, os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = sys.argv[1]
FOES = ['wolf', 'rat', 'giant-rat', 'risen', 'stray-dog', 'fox', 'giant-wolf-spider', 'stirge', 'thornreach-dead', 'choir-acolyte', 'ash-shade', 'gate-warden', 'gravecaller']
def strip(frames, path):
    W = max(f.width for f in frames); H = max(f.height for f in frames); W += W % 2
    im = Image.new('RGBA', (W * len(frames), H))
    for i, f in enumerate(frames): im.alpha_composite(f, (i * W + (W - f.width) // 2, H - f.height))
    os.makedirs(os.path.dirname(path), exist_ok=True); im.save(path); return [W, H]
px = lambda d: [Image.open(p).convert('RGBA') for p in sorted(glob.glob(f'{HERE}/px/{d}/px-*.png'))]
sizes = {f: strip(px(f), f'{OUT}/foes/arena/{f}.png') for f in FOES}
a, b = px('rowan-a'), px('rowan-b')
sizes['rowan'] = strip(a[0:4] + [b[4], a[4], a[5], a[6], b[3]] + b[0:3], f'{OUT}/people/rowan-arena.png')
print(json.dumps(sizes))
