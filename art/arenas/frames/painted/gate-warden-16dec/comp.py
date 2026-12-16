# gen 2: figures touch, so take connected components of the keyed picture instead of column gaps
import sys
sys.path.insert(0, '/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2/art/machine')
import keyer
from pix import load, save
from PIL import Image
save(keyer.key(load('gw-new2.png')), 'k2.png'); k = Image.open('k2.png').convert('RGBA'); W, H = k.size
a = k.getchannel('A').point(lambda v: 255 if v > 40 else 0)
lab = {}; comps = []
px = a.load()
for y0 in range(0, H, 4):
    for x0 in range(0, W, 4):
        if px[x0, y0] and (x0, y0) not in lab:
            n = len(comps); st = [(x0, y0)]; lab[(x0, y0)] = n; pts = []
            while st:
                x, y = st.pop(); pts.append((x, y))
                for dx, dy in ((4, 0), (-4, 0), (0, 4), (0, -4)):
                    q = (x + dx, y + dy)
                    if 0 <= q[0] < W and 0 <= q[1] < H and px[q] and q not in lab: lab[q] = n; st.append(q)
            comps.append(pts)
comps.sort(key=len, reverse=True)
for c in comps[:4]:
    xs = [p[0] for p in c]; print(len(c), min(xs), max(xs))
