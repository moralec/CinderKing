# A small 3D model of Thornreach as it stood before the Night of Ash, built on Thornwood's map (cinderking/data/maps/thornwood.tmj,
# 64 x 44 tiles, 1 tile = 1 m; places from tools/maps/places/thornwood.json's note): the river (x 45..54) and its bridge (rows 8..9),
# the stream (x 6..7) and the pond (5..12 x 19..25), the road in (row 3, then east along rows 8..9), the dirt roads north (30..31)
# and south (42..44). The crypt house (33..40 x 20..28) is the city's chapel with its bell tower; the ruined chapel across the river
# (55..62 x 11..21) stands whole; where the graveyard is now (x 16..31, y 17..38) and along the road, the town's houses and lanes.
# For the painting on Tobin's wall (the author, 12 Dec: "this is approved. Let's do both"; plan page Qjkdyxg1qdjEXn4gMgWqgF).
# The same flat-shaded painter's-algorithm render as model_waystation.py, no 3D library: the shot is the painting's reference.
# Usage: python3 model_thornreach.py OUT_PREFIX   (needs Pillow and numpy)
import math, random, sys
import numpy as np
from PIL import Image, ImageDraw

random.seed(12)
W, H = 960, 720
# --- geometry ---------------------------------------------------------------------------------------------------------------
FACES = []        # (points [(x, y, z)], rgb, is_ground)
def face(pts, rgb, ground=False): FACES.append((pts, rgb, ground))

def box(x0, y0, x1, y1, z0, z1, rgb):
    p = lambda x, y, z: (x, y, z)
    face([p(x0, y0, z1), p(x1, y0, z1), p(x1, y1, z1), p(x0, y1, z1)], rgb)
    face([p(x0, y0, z0), p(x1, y0, z0), p(x1, y0, z1), p(x0, y0, z1)], rgb)
    face([p(x1, y0, z0), p(x1, y1, z0), p(x1, y1, z1), p(x1, y0, z1)], rgb)
    face([p(x1, y1, z0), p(x0, y1, z0), p(x0, y1, z1), p(x1, y1, z1)], rgb)
    face([p(x0, y1, z0), p(x0, y0, z0), p(x0, y0, z1), p(x0, y1, z1)], rgb)

def cylinder(cx, cy, r, z0, z1, rgb, n=14, top=True):
    for i in range(n):
        a, b = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
        face([(cx + r * math.cos(a), cy + r * math.sin(a), z0), (cx + r * math.cos(b), cy + r * math.sin(b), z0),
              (cx + r * math.cos(b), cy + r * math.sin(b), z1), (cx + r * math.cos(a), cy + r * math.sin(a), z1)], rgb)
    if top:
        face([(cx + r * math.cos(2 * math.pi * i / n), cy + r * math.sin(2 * math.pi * i / n), z1) for i in range(n)], rgb)

def blob(cx, cy, cz, r, rgb, rz=None):
    rz = rz or r
    rings, segs = 5, 8
    for i in range(rings):
        t0, t1 = math.pi * i / rings, math.pi * (i + 1) / rings
        for j in range(segs):
            a0, a1 = 2 * math.pi * j / segs, 2 * math.pi * (j + 1) / segs
            q = lambda t, a: (cx + r * math.sin(t) * math.cos(a), cy + r * math.sin(t) * math.sin(a), cz + rz * math.cos(t))
            face([q(t0, a0), q(t0, a1), q(t1, a1), q(t1, a0)], rgb)

def tree(x, y, s=1.0, rgb=(70, 110, 50)):
    cylinder(x, y, 0.18 * s, 0, 2.2 * s, (90, 66, 44), n=6, top=False)
    blob(x, y, 3.4 * s, 1.5 * s, rgb, 1.7 * s)


def gable(x0, y0, x1, y1, z, h, rgb, ridge='x'):
    """a pitched roof on a box's top, its ridge along x or y"""
    if ridge == 'x':
        my = (y0 + y1) / 2
        face([(x0, y0, z), (x1, y0, z), (x1, my, z + h), (x0, my, z + h)], rgb)
        face([(x1, y1, z), (x0, y1, z), (x0, my, z + h), (x1, my, z + h)], tuple(int(c * 1.08) for c in rgb))
        face([(x0, y0, z), (x0, y1, z), (x0, my, z + h)], (150, 140, 118)); face([(x1, y1, z), (x1, y0, z), (x1, my, z + h)], (150, 140, 118))
    else:
        mx = (x0 + x1) / 2
        face([(x0, y0, z), (x0, y1, z), (mx, y1, z + h), (mx, y0, z + h)], rgb)
        face([(x1, y1, z), (x1, y0, z), (mx, y0, z + h), (mx, y1, z + h)], tuple(int(c * 1.08) for c in rgb))
        face([(x0, y1, z), (x1, y1, z), (mx, y1, z + h)], (150, 140, 118)); face([(x1, y0, z), (x0, y0, z), (mx, y0, z + h)], (150, 140, 118))

def house(x0, y0, w, d, h=3.0, ridge='x'):
    wall = random.choice([(196, 186, 160), (184, 172, 146), (204, 194, 170), (170, 160, 136)])
    roof = random.choice([(150, 84, 60), (136, 76, 56), (120, 96, 72), (160, 100, 70)])
    box(x0, y0, x0 + w, y0 + d, 0, h, wall); gable(x0 - 0.2, y0 - 0.2, x0 + w + 0.2, y0 + d + 0.2, h, 1.8, roof, ridge)

RIVER = lambda x, y: 45.5 + 1.5 * math.sin(y * 0.25) <= x <= 53.5 + 1.5 * math.sin(y * 0.25)
ROAD = set()
def band(x0, y0, x1, y1, w=2):
    n = int(max(abs(x1 - x0), abs(y1 - y0)) * 2) + 1
    for i in range(n + 1):
        t = i / n; x = x0 + (x1 - x0) * t; y = y0 + (y1 - y0) * t
        for dx in range(w):
            for dy in range(w): ROAD.add((int(x) + dx, int(y) + dy))
band(0, 3, 10, 3); band(10, 3, 10, 8); band(10, 8, 63, 8)      # the road in, then east over the bridge
band(30, 0, 30, 8); band(42, 8, 42, 43)                         # north, and the south road
band(27, 9, 27, 38)                                              # the town's high street (the lych-gate's line, now)
for yy in (14, 22, 30): band(14, yy, 41, yy, 1)                  # lanes
band(36, 18, 36, 20, 1)

# ground: grass, cobbles in the town, water in the river, the stream and the pond
for ty in range(-20, 80):
    for tx in range(-20, 100):
        if RIVER(tx + 0.5, ty + 0.5) or (6 <= tx <= 7 and ty < 20) or (5 <= tx <= 12 and 19 <= ty <= 25): c = (110, 140, 160)
        elif (tx, ty) in ROAD and -1 <= tx < 64 and 0 <= ty < 44: c = (170, 160, 140)
        elif 13 <= tx <= 42 and 10 <= ty <= 39: c = (150, 146, 120)    # the town's trodden ground
        else: c = (96, 132, 62) if (tx + ty) % 2 else (100, 136, 64)
        face([(tx, ty, 0), (tx + 1, ty, 0), (tx + 1, ty + 1, 0), (tx, ty + 1, 0)], c, ground=True)

# the bridge (rows 8..9) over the river
box(44.5, 7.6, 55.5, 10.4, 0.0, 0.9, (160, 150, 130))

# the city's chapel, where the crypt house stands (33..40 x 20..28): a nave east-west, its bell tower at the west end
box(33, 21, 40.5, 27.5, 0, 6.0, (176, 170, 156)); gable(32.8, 20.8, 40.7, 27.7, 6.0, 3.2, (96, 92, 98), 'x')
box(31.0, 22.5, 34.0, 25.5, 0, 13.0, (168, 162, 148))           # the bell tower
face([(31.0, 22.5, 13.0), (34.0, 22.5, 13.0), (32.5, 24.0, 16.5)], (86, 84, 92)); face([(34.0, 22.5, 13.0), (34.0, 25.5, 13.0), (32.5, 24.0, 16.5)], (92, 90, 98))
face([(34.0, 25.5, 13.0), (31.0, 25.5, 13.0), (32.5, 24.0, 16.5)], (96, 94, 102)); face([(31.0, 25.5, 13.0), (31.0, 22.5, 13.0), (32.5, 24.0, 16.5)], (90, 88, 96))
face([(31.0, 25.51, 9.5), (34.0, 25.51, 9.5), (34.0, 25.51, 11.5), (31.0, 25.51, 11.5)], (40, 36, 34))   # the belfry's opening (south)
# the old chapel across the river, whole (55..62 x 11..21)
box(55.5, 11.5, 61.5, 20.5, 0, 7.0, (180, 176, 160)); gable(55.3, 11.3, 61.7, 20.7, 7.0, 3.6, (100, 96, 104), 'y')
# the lodge (34..40 x 13..18) as a house, Hale's hut (15..20 x 2..6) as a cottage
house(34.5, 13.5, 5.5, 4.0); house(15.5, 2.5, 4.5, 3.5)
# the town where the graves are: blocks of houses either side of the high street and the lanes
for y0 in (10.6, 15.0, 23.0, 31.0):
    for x0 in (14.0, 18.5, 23.0):
        if y0 + 3 < 39: house(x0, y0, 3.6, 3.0 if y0 != 23.0 else 6.0, random.uniform(2.6, 3.8), random.choice('xy'))
    for x0 in (29.0,):
        if y0 not in (23.0,): house(x0, y0, 3.4, 3.0, random.uniform(2.6, 3.4))
for x0 in (12.0, 16.0, 20.0, 34.0, 38.0):
    house(x0, 4.5, 3.0, 2.6, 2.8)                                   # along the road, north side
# a town wall on the south and west, low
box(12.5, 39.0, 43.0, 39.6, 0, 2.2, (150, 144, 128)); box(12.5, 9.8, 13.1, 39.6, 0, 2.2, (150, 144, 128))
# trees beyond the town
for _ in range(160):
    x, y = random.uniform(-15, 95), random.uniform(-18, 75)
    if (12 <= x <= 43 and 2 <= y <= 40) or (8 <= x <= 48 and 40 <= y <= 75) or RIVER(x, y) or (44 <= x <= 63 and 6 <= y <= 22): continue
    tree(x, y, random.uniform(1.1, 1.7))

# --- the camera -----------------------------------------------------------------------------------------------------------
SUN = np.array([1.0, 0.15, 0.45]); SUN /= np.linalg.norm(SUN)      # dawn: low in the east

def render(eye, target, fov=58, out=None):
    eye, target = np.array(eye, float), np.array(target, float)
    f = target - eye; f /= np.linalg.norm(f)
    up = np.array([0, 0, 1.0]); r = np.cross(f, up); r /= np.linalg.norm(r); u = np.cross(r, f)
    k = (W / 2) / math.tan(math.radians(fov) / 2)
    img = Image.new('RGB', (W, H)); d = ImageDraw.Draw(img)
    for y in range(H):        # the sky: pale gold low, paler blue high
        t = y / H
        d.line([(0, y), (W, y)], fill=(int(200 + 40 * t), int(206 + 20 * t), int(214 - 40 * t)))
    items = []
    for pts, rgb, ground in FACES:
        P = np.array(pts, float) - eye
        z = P @ f
        if (z < 0.3).any():
            continue
        # y runs south on the map, so the cross product points left: flip it
        sx = W / 2 - (P @ r) / z * k; sy = H / 2 - (P @ u) / z * k
        if sx.max() < 0 or sx.min() > W or sy.max() < 0 or sy.min() > H:
            continue
        a, b = np.array(pts[1]) - np.array(pts[0]), np.array(pts[2]) - np.array(pts[0])
        n = np.cross(a, b); nn = np.linalg.norm(n)
        n = n / nn if nn else np.array([0, 0, 1.0])
        if n @ (np.array(pts[0]) - eye) > 0: n = -n          # face the camera
        light = 0.55 + 0.45 * max(0.0, float(n @ SUN))
        fog = min(1.0, z.mean() / 120.0) * 0.55                # distance haze
        col = tuple(int((c * light) * (1 - fog) + 210 * fog) for c in rgb)
        items.append((0 if ground else 1, -z.mean(), list(zip(sx, sy)), col))
    items.sort(key=lambda t: (t[0], t[1]))
    for _, _, poly, col in items:
        d.polygon(poly, fill=col)
    img.save(out)


SHOTS = {
    'a': ((26.0, 62.0, 16.0), (35.0, 20.0, 3.0)),    # from the hill south of the town, looking north: the wall, the roofs, the chapel's tower
    'b': ((14.0, 60.0, 20.0), (40.0, 18.0, 2.0)),    # higher, from the south-west: the river, the bridge and the old chapel too
    'c': ((30.0, 58.0, 11.0), (33.0, 22.0, 5.0)),    # lower, straight up the high street to the tower
}
if __name__ == '__main__':
    pre = sys.argv[1]
    for name, (e, t) in SHOTS.items():
        render(e, t, out=f'{pre}-{name}.png')
