import sys
sys.path.insert(0, '/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2/art/machine')
import keyer
from pix import load, save
from PIL import Image
G = '/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2/cinderking/assets/foes/arena/fox.png'
old = Image.open(G).convert('RGBA'); ob = old.crop((0, 0, 44, 29)).getbbox(); target_h = ob[3] - ob[1]   # its old walk pose's height
im = Image.open('fox-new.png').convert('RGB'); W, H = im.size; cw, ch = W // 3, H // 3; ins = W // 80
figs = []
for i in range(9):
    im.crop((i % 3 * cw + ins, i // 3 * ch + ins, (i % 3 + 1) * cw - ins, (i // 3 + 1) * ch - ins)).save('cell.png')
    save(keyer.key(load('cell.png')), f'k{i}.png'); k = Image.open(f'k{i}.png').convert('RGBA'); figs.append(k.crop(k.getbbox()))
s = target_h / figs[0].height
px = []
for i, f in enumerate(figs):
    f.save('fig.png'); save(keyer.pixelate(load('fig.png'), max(1, round(f.width * s)), max(1, round(f.height * s)), fit=False), f'p{i}.png')
    g = Image.open(f'p{i}.png').convert('RGBA')
    # specks: drop small separate blobs (as the Warden's cuts)
    q = g.load(); w, h = g.size; seen = set(); blobs = []
    for y0 in range(h):
        for x0 in range(w):
            if q[x0, y0][3] and (x0, y0) not in seen:
                st = [(x0, y0)]; seen.add((x0, y0)); bl = []
                while st:
                    x, y = st.pop(); bl.append((x, y))
                    for dx in (-1, 0, 1):
                        for dy in (-1, 0, 1):
                            m = (x + dx, y + dy)
                            if 0 <= m[0] < w and 0 <= m[1] < h and m not in seen and q[m][3]: seen.add(m); st.append(m)
                blobs.append(bl)
    blobs.sort(key=len, reverse=True)
    for bl in blobs[1:]:
        if len(bl) < max(6, len(blobs[0]) // 10):
            for x, y in bl: q[x, y] = (0, 0, 0, 0)
    px.append(g.crop(g.getbbox()))
CW = max(f.width for f in px); CH = max(f.height for f in px); CW += CW % 2
strip = Image.new('RGBA', (CW * 9, CH))
for i, f in enumerate(px): strip.alpha_composite(f, (i * CW + (CW - f.width) // 2, CH - f.height))
strip.save('fox-strip.png'); print('scale', round(s, 4), 'cell', CW, CH, [f.size for f in px])
view = Image.new('RGBA', (strip.width * 4, CH * 4), (143, 180, 106, 255)); view.alpha_composite(strip.resize((strip.width * 4, CH * 4), Image.NEAREST)); view.save('fox-strip-view.png')
