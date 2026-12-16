import sys
sys.path.insert(0, '/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2/art/machine')
import keyer
from pix import load, save
from PIL import Image
G = '/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2/cinderking/assets/foes/arena/giant-wolf-spider.png'
save(keyer.key(load('sp-new.png')), 'k.png'); k = Image.open('k.png').convert('RGBA'); W, H = k.size
# the three figures by the gaps between them (columns with nothing drawn)
col = [any(k.getpixel((x, y))[3] > 40 for y in range(0, H, 3)) for x in range(W)]
runs = []; x = 0
while x < W:
    if col[x]:
        s0 = x
        while x < W and col[x]: x += 1
        if x - s0 > 40: runs.append((s0, x))
    x += 1
print('figures', runs)
figs = [k.crop((a, 0, b, H)) for a, b in runs]; figs = [f.crop(f.getbbox()) for f in figs]
strip = Image.open(G).convert('RGBA'); w, h = 62, 41
wb = strip.crop((0, 0, w, h)).getbbox(); s = (wb[2] - wb[0]) / figs[0].width
for cell, f in ((5, figs[1]), (8, figs[2])):
    f.save('fig.png'); save(keyer.pixelate(load('fig.png'), round(f.width * s), round(f.height * s), fit=False), 'p.png')
    g = Image.open('p.png').convert('RGBA'); g = g.crop(g.getbbox())
    x0 = max(0, min(w - g.width, round((wb[0] + wb[2]) / 2 - g.width / 2))); y0 = max(0, h - g.height)
    c = Image.new('RGBA', (w, h)); c.alpha_composite(g, (x0, y0)); strip.paste(c, (cell * w, 0)); print(cell, g.size)
strip.save('sp-strip.png')
v = Image.new('RGBA', (strip.width * 3, h * 3), (143, 180, 106, 255)); v.alpha_composite(strip.resize((strip.width * 3, h * 3), Image.NEAREST)); v.save('sp-strip-view.png')
