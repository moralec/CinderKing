import sys
sys.path.insert(0, '/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2/art/machine')
import keyer
from pix import load, save
from PIL import Image
A = '/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2/cinderking/assets/foes/arena/'

def keyed(path, box=None, tmp='_k.png'):
    im = Image.open(path).convert('RGB')
    if box: im = im.crop(box)
    im.save('_src.png'); save(keyer.key(load('_src.png')), tmp)
    k = Image.open(tmp).convert('RGBA'); return k

def figures(k, minw=40):
    """split by empty columns into figures (cropped)"""
    W, H = k.size; a = k.getchannel('A').point(lambda v: 255 if v > 40 else 0)
    col = [a.crop((x, 0, x + 1, H)).getbbox() is not None for x in range(W)]
    runs = []; x = 0
    while x < W:
        if col[x]:
            s0 = x
            while x < W and col[x]: x += 1
            if x - s0 > minw: runs.append((s0, x))
        x += 1
    out = []
    for a0, b0 in runs:
        f = k.crop((a0, 0, b0, H)); out.append(f.crop(f.getbbox()))
    return out

def largest(k):
    """keep only the biggest blob (drop specks), by alpha bbox of the cell"""
    return k.crop(k.getbbox())

def pix(f, s, palette=None):
    f.save('_fig.png')
    save(keyer.pixelate(load('_fig.png'), max(1, round(f.width * s)), max(1, round(f.height * s)), fit=False, palette=palette), '_p.png')
    g = Image.open('_p.png').convert('RGBA')
    # drop semi-transparent shadow and isolated specks
    px = g.load()
    for y in range(g.height):
        for x in range(g.width):
            if 0 < px[x, y][3] < 255: px[x, y] = (0, 0, 0, 0)
    for y in range(g.height):
        for x in range(g.width):
            if px[x, y][3] and not any(0 <= x+dx < g.width and 0 <= y+dy < g.height and px[x+dx, y+dy][3]
                                       for dx in (-1, 0, 1) for dy in (-1, 0, 1) if dx or dy): px[x, y] = (0, 0, 0, 0)
    return g.crop(g.getbbox())

def place(strip, cw, h, cell, g, cx):
    x0 = max(0, min(cw - g.width, round(cx - g.width / 2))); y0 = h - g.height
    if y0 < 0: print("TOO TALL", cell, g.size); g = g.crop((0, -y0, g.width, g.height)); y0 = 0
    c = Image.new('RGBA', (cw, h)); c.alpha_composite(g, (x0, y0))
    strip.paste(c, (cell * cw, 0)); return (x0, y0, g.size)
