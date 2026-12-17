# a 3x3 painting -> the foe's strip, in its own cells: each figure keyed, scaled by the walk's height to the old walk's, specks dropped,
# centred on the old pose 0's middle, feet on the bottom row
import sys, json
sys.path.insert(0, '/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2/art/machine')
import keyer
from pix import load, save
from PIL import Image
foe, src, out = sys.argv[1], sys.argv[2], sys.argv[3]
W = '/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2/cinderking/'
w, h = json.load(open(W + 'data/battle.json'))['moves'][foe]['frames']['size']
W2, H2 = [int(x) for x in sys.argv[4].split("x")] if len(sys.argv) > 4 else (w, h)
old = Image.open(W + f'assets/foes/arena/{foe}.png').convert('RGBA')
ob = [old.crop((i * w, 0, (i + 1) * w, h)).getbbox() for i in range(4)]
oh = sum(b[3] - b[1] for b in ob) / 4; ocx = (ob[0][0] + ob[0][2]) / 2
im = Image.open(src).convert('RGB'); WW, HH = im.size; cw, ch = WW // 3, HH // 3; ins = WW // 90
figs = []
for i in range(9):
    im.crop((i % 3 * cw + ins, i // 3 * ch + ins, (i % 3 + 1) * cw - ins, (i // 3 + 1) * ch - ins)).save('cell.png')
    save(keyer.key(load('cell.png')), 'k.png'); k = Image.open('k.png').convert('RGBA'); figs.append(k.crop(k.getbbox()))
s = oh / (sum(f.height for f in figs[:4]) / 4)
ocx += (W2 - w) / 2; w0, h0 = w, h; w, h = W2, H2
strip = Image.new('RGBA', (w * 9, h)); sizes = []
for i, f in enumerate(figs):
    f.save('fig.png'); save(keyer.pixelate(load('fig.png'), max(1, round(f.width * s)), max(1, round(f.height * s)), fit=False), 'p.png')
    g = Image.open('p.png').convert('RGBA'); q = g.load(); gw, gh = g.size; seen = set(); blobs = []
    for y0 in range(gh):
        for x0 in range(gw):
            if q[x0, y0][3] > 100 and (x0, y0) not in seen:
                st = [(x0, y0)]; seen.add((x0, y0)); bl = []
                while st:
                    x, y = st.pop(); bl.append((x, y))
                    for dx in (-1, 0, 1):
                        for dy in (-1, 0, 1):
                            m = (x + dx, y + dy)
                            if 0 <= m[0] < gw and 0 <= m[1] < gh and m not in seen and q[m][3] > 100: seen.add(m); st.append(m)
                blobs.append(bl)
    blobs.sort(key=len, reverse=True)
    for bl in blobs[1:]:
        if len(bl) < max(6, len(blobs[0]) // 10):
            for x, y in bl: q[x, y] = (0, 0, 0, 0)
    for y in range(gh):
        for x in range(gw):
            if 0 < q[x, y][3] <= 100: q[x, y] = (0, 0, 0, 0)
            elif q[x, y][3]: q[x, y] = q[x, y][:3] + (255,)
    g = g.crop(g.getbbox()); sizes.append(g.size)
    if g.width > w - 2 or g.height > h - 1:
        k2 = min((w - 2) / g.width, (h - 1) / g.height); g = g.resize((max(1, round(g.width * k2)), max(1, round(g.height * k2))), Image.NEAREST); sizes[-1] = (g.size, 'shrunk')
    x0 = round(ocx - g.width / 2); x0 = max(1, min(w - 1 - g.width, x0))
    strip.alpha_composite(g, (i * w + x0, h - g.height))
strip.save(out); print(foe, 'scale', round(s, 4), 'cell', (w, h), sizes)
v = Image.new('RGBA', (strip.width * 4, h * 4), (143, 180, 106, 255)); v.alpha_composite(strip.resize((strip.width * 4, h * 4), Image.NEAREST)); v.save(out.replace('.png', '-view.png'))
