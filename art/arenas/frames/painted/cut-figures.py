import sys
sys.path.insert(0, '/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2/art/machine')
import keyer
from pix import load, save
from PIL import Image
G = '/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2/cinderking/assets/foes/arena/giant-rat.png'
save(keyer.key(load('grat-new2.png')), 'k.png'); k = Image.open('k.png').convert('RGBA'); W, H = k.size
a = k.getchannel('A').point(lambda v: 255 if v > 40 else 0).resize((W // 8, H // 8), Image.BOX).point(lambda v: 255 if v > 20 else 0)
w, h = a.size; q = a.load(); seen = set(); boxes = []
for y0 in range(h):
    for x0 in range(w):
        if q[x0, y0] and (x0, y0) not in seen:
            st = [(x0, y0)]; seen.add((x0, y0)); xs = []; ys = []
            while st:
                x, y = st.pop(); xs.append(x); ys.append(y)
                for dx in (-2, -1, 0, 1, 2):
                    for dy in (-2, -1, 0, 1, 2):
                        m = (x + dx, y + dy)
                        if 0 <= m[0] < w and 0 <= m[1] < h and m not in seen and q[m]: seen.add(m); st.append(m)
            if len(xs) > 40: boxes.append((min(xs) * 8, min(ys) * 8, (max(xs) + 1) * 8, (max(ys) + 1) * 8))
boxes.sort(key=lambda b: (round((b[1] + b[3]) / 2 / (H / 5)), b[0]))
print(len(boxes), boxes)
figs = [k.crop(b) for b in boxes]
for i, f in enumerate(figs): f.crop(f.getbbox()).save(f'f{i}.png')
