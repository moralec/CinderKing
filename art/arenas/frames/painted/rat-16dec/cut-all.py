# rat: cut all eight figures of rat-gen1.png (2 columns x 4 rows) at the rat's scale, to choose four steps
import sys; sys.path.insert(0, '..')
from cutlib import *
k = keyed('rat-gen1.png'); W, H = k.size
strip = Image.open(A + 'rat.png').convert('RGBA'); cw, h = 36, 15
wb = strip.crop((0, 0, cw, h)).getbbox()
figs = []
for r in range(4):
    for c in range(2):
        f = k.crop((c * W // 2, r * H // 4, (c + 1) * W // 2, (r + 1) * H // 4)); figs.append(f.crop(f.getbbox()))
print([f.size for f in figs])
s = (wb[3] - wb[1]) / figs[0].height
out = []
for i, f in enumerate(figs):
    g = pix(f, s, palette='palette.png'); g.save(f'cand{i}.png'); out.append(g); print(i, g.size)
v = Image.new('RGBA', (9 * 40 * 8, 16 * 8), (143, 180, 106, 255))
v.alpha_composite(strip.crop((0, 0, cw, h)).resize((cw * 8, h * 8), Image.NEAREST), (0, 8))
for i, g in enumerate(out): v.alpha_composite(g.resize((g.width * 8, g.height * 8), Image.NEAREST), ((i + 1) * 320, 16 * 8 - g.height * 8))
v.save('cands.png')
