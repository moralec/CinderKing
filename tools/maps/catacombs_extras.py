"""The Catacombs' rope and dark places, drawn by hand (checklist I8, the author 13 Dec: "Build all three before your play"):

  - the shaft in the collapsed wing: a pit where the floor fell in, a glint at the bottom (cells 34-35, 31-32);
  - three dark alcoves the lamp does not reach, painted pitch black: the flooded wing's arch (4,16), the vaults' niche (4,29) and a new
    arch in the ossuary's wall (28,3); each with a lit picture (a patch, shown once a torch or the lantern has lit it);
  - the sunken room under the collapsed wing, one small screen put together from the vaults' own art (an older burial level), the
    rope hanging where Rowan came down.

usage: python3 tools/maps/catacombs_extras.py <catacombs.png as it was> <out dir>
writes <out>/catacombs.png, <out>/sunken-room.png and <out>/patches/catacombs-alcove-{flooded,vaults,ossuary}.png
"""
import os
import random
import sys

from PIL import Image, ImageDraw

SRC, OUT = sys.argv[1:3]
T = 16
rnd = random.Random(13)
src = Image.open(SRC).convert('RGBA')
im = src.copy()
px = im.load()
BLACK = (6, 6, 9, 255)


def lum(c):
    return 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]


# ── the shaft: a pit in the floor, broken edges, a glint ─────────────────────────────────────────────────────────────────────────
cx, cy, rx, ry = 35 * T, 32 * T, 15, 12
for y in range(cy - ry - 3, cy + ry + 4):
    for x in range(cx - rx - 3, cx + rx + 4):
        d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2
        edge = 1 + rnd.uniform(-0.12, 0.12)
        if d < 0.55 * edge:
            px[x, y] = BLACK
        elif d < 0.8 * edge:
            k = (d - 0.55) / 0.25                       # the shaft's wall, lit from above at its far (top) side
            r, g, b, _ = px[x, y]
            f = 0.18 + 0.35 * k if y > cy else 0.3 + 0.4 * k
            px[x, y] = (int(r * f), int(g * f), int(b * f), 255)
        elif d < 1.0 * edge and rnd.random() < 0.5:       # cracked tiles round the rim
            r, g, b, _ = px[x, y]
            px[x, y] = (int(r * 0.65), int(g * 0.65), int(b * 0.65), 255)
for dx, dy, c in [(2, 3, (232, 193, 90)), (3, 3, (250, 224, 140)), (3, 4, (200, 160, 70)), (-3, 5, (170, 140, 70))]:
    px[cx + dx, cy + dy] = c + (255,)

# ── the alcoves ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────
def arch_mask(w, h):
    """An arch's opening: a rectangle with a round top, w x h pixels."""
    m = Image.new('L', (w, h), 0)
    d = ImageDraw.Draw(m)
    d.rectangle([0, w // 2, w - 1, h - 1], fill=255)
    d.ellipse([0, 0, w - 1, w - 1], fill=255)
    return m


def lit_fill(w, h, base=(58, 46, 36)):
    """The inside once lit: warm stone, darker at the back (the top) and at the sides, a few bones on the floor."""
    f = Image.new('RGBA', (w, h))
    q = f.load()
    for y in range(h):
        for x in range(w):
            k = 0.45 + 0.55 * (y / (h - 1))
            side = 1 - 0.35 * abs(x - (w - 1) / 2) / ((w - 1) / 2)
            n = rnd.uniform(0.92, 1.08)
            q[x, y] = tuple(min(255, int(c * k * side * n)) for c in base) + (255,)
    for x0 in range(2, w - 3, 4):                           # bones and rubble along the floor
        y0 = h - 3 - rnd.randint(0, 1)
        for x in range(x0, min(w - 1, x0 + 3)):
            q[x, y0] = (176, 160, 128, 255)
    return f


ALCOVES = {
    # name: (left, top, w, h, new)  new: a new arch with its stone frame (the ossuary's wall had none); else the opening already
    # drawn there (the flooded wing's middle arch, a niche of the vaults) is darkened where it is dark or water
    'flooded': (66, 238, 18, 32, False),
    'vaults': (61, 457, 15, 16, False),
    'ossuary': (450, 33, 13, 28, True),
}
os.makedirs(os.path.join(OUT, 'patches'), exist_ok=True)
for name, (x0, y0, w, h, new) in ALCOVES.items():
    if new:
        mask = arch_mask(w, h)
        fm = arch_mask(w + 4, h + 2)
        stone = Image.new('RGBA', (w + 4, h + 2))
        sp = stone.load()
        for y in range(h + 2):
            for x in range(w + 4):
                k = 1.15 - 0.4 * y / (h + 1)
                sp[x, y] = tuple(min(255, int(c * k * rnd.uniform(0.9, 1.1))) for c in (112, 100, 84)) + (255,)
        im.paste(stone, (x0 - 2, y0 - 2), fm)
    else:
        mask = Image.new('L', (w, h), 0)
        mp = mask.load()
        for y in range(h):
            for x in range(w):
                r, g, b, _ = px[x0 + x, y0 + y]
                if lum((r, g, b)) < 46 or (g > r + 12 and b > r and lum((r, g, b)) < 72):      # the dark inside, and the water in the flooded arch
                    mp[x, y] = 255
    im.paste(Image.new('RGBA', (w, h), BLACK), (x0, y0), mask)
    pad = 3
    patch = im.crop((x0 - pad, y0 - pad, x0 + w + pad, y0 + h + pad))
    patch.paste(lit_fill(w, h), (pad, pad), mask)
    patch.save(os.path.join(OUT, 'patches', f'catacombs-alcove-{name}.png'))
    print(f'alcove {name}: patch at [{x0 - pad}, {y0 - pad}], {patch.size}')

im.convert('RGB').save(os.path.join(OUT, 'catacombs.png'))

# ── the sunken room: 10 x 8 squares: the vaults' west half (rows 26-30 its wall, 36-38 its floor's far end), mirrored ────────────────────────
half = Image.new('RGBA', (5 * T, 8 * T))
def tile(sx, sy, dx, dy):
    half.paste(src.crop((sx * T, sy * T, sx * T + T, sy * T + T)), (dx * T, dy * T))
for dy, sy in enumerate([26, 27, 28, 29, 30, 36, 37, 38]):
    for dx in range(5):
        tile(dx, sy, dx, dy)
room = Image.new('RGBA', (10 * T, 8 * T))
room.paste(half, (0, 0))
room.paste(half.transpose(Image.FLIP_LEFT_RIGHT), (5 * T, 0))
rp = room.load()
W, H = room.size
for y in range(H):                                     # deeper, so darker: only the light from the shaft above
    for x in range(W):
        r, g, b, a = rp[x, y]
        dist = (((x - 5.5 * T) / (5 * T)) ** 2 + ((y - 4.5 * T) / (4 * T)) ** 2) ** 0.5
        f = max(0.4, 1.0 - 0.55 * dist)
        rp[x, y] = (int(r * f), int(g * f), int(b * f), a)
d = ImageDraw.Draw(room)
rx0 = int(5.5 * T)                                     # the rope: from the shaft above to a coil on the floor
for y in range(0, int(4.6 * T)):
    sway = 1 if (y // 6) % 2 else 0
    d.point((rx0 + sway, y), fill=(150, 112, 62, 255))
    d.point((rx0 + sway + 1, y), fill=(104, 74, 40, 255))
    if y % 6 == 0:
        d.point((rx0 + sway + 1, y), fill=(190, 150, 90, 255))
d.ellipse([rx0 - 6, int(4.6 * T) - 3, rx0 + 7, int(4.6 * T) + 4], outline=(126, 92, 50, 255))
d.ellipse([rx0 - 4, int(4.6 * T) - 2, rx0 + 5, int(4.6 * T) + 3], outline=(150, 112, 62, 255))
room.convert('RGB').save(os.path.join(OUT, 'sunken-room.png'))
print('sunken room', room.size)
