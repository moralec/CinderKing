import sys
sys.path.insert(0, '/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2/art/machine')
import keyer
from pix import load, save
from PIL import Image
G = '/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2/cinderking/assets/foes/arena/giant-rat.png'
old = Image.open(G).convert('RGBA'); ob = old.crop((0, 0, 50, 30)).getbbox(); target_w = ob[2] - ob[0]   # its old walk's length
F = [Image.open(f'f{i}.png').convert('RGBA') for i in range(11)]
order = [1, 2, 4, 5, 6, 7, 8, 9, 10]          # walk x4, wind-up, bite, hurt, guard, opening
walkw0 = sum(F[i].width for i in (1, 2, 4, 5)) / 4
s = target_w * 1.1 / walkw0
walkw = walkw0
px = []
for i in order:
    f = F[i]; k = s * (walkw / f.width) if i in (9, 10) else s   # the two drawn bigger: as long as its walk
    f.save('fig.png'); save(keyer.pixelate(load('fig.png'), max(1, round(f.width * k)), max(1, round(f.height * k)), fit=False), 'p.png')
    g = Image.open('p.png').convert('RGBA'); px.append(g.crop(g.getbbox()))
CW = max(f.width for f in px); CH = max(f.height for f in px); CW += CW % 2
strip = Image.new('RGBA', (CW * 9, CH))
for i, f in enumerate(px): strip.alpha_composite(f, (i * CW + (CW - f.width) // 2, CH - f.height))
strip.save('grat-strip.png'); print('cell', CW, CH, [f.size for f in px], 'old walk', ob)
view = Image.new('RGBA', (strip.width * 4, CH * 4), (143, 180, 106, 255)); view.alpha_composite(strip.resize((strip.width * 4, CH * 4), Image.NEAREST)); view.save('grat-strip-view.png')
