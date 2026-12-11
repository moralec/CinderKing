# A small 3D model of Brindlemere today, built from the map (cinderking/assets/maps/brindlemere.png, 64 x 44 tiles, 1 tile = 1 m):
# only the well (tiles 36-39 x 24-27) and the waystation ruin (53-60 x 34-41, rebuilt whole with its roof), every other building
# removed, the map's own trees kept (tiles read from the map) and more added; the roads from the map; the land beyond the map's
# edges from the world map (south: Willowfen's fens; south-east: Autumn Hollow's woods; east: towards Thornwood).
# A flat-shaded painter's-algorithm render, no 3D library: the camera's shot is the reference for the painting and the Rolls'
# picture (the author, 11 Dec: "do a 3d model of the town today, remove all other buildings but keep the well and the waystation,
# add more trees. take a shot from the right perspective and then use that as a reference").
# Usage: python3 model_waystation.py OUT_PREFIX   (needs Pillow and numpy; writes OUT_PREFIX-<shot>.png and OUT_PREFIX-plan.png)
import math, random, sys
import numpy as np
from PIL import Image, ImageDraw

random.seed(11)
W, H = 960, 720

# --- the map's roads (tiles), traced from the map picture -------------------------------------------------------------------
ROAD = set()
def band(x0, y0, x1, y1, w=2):
    n = int(max(abs(x1 - x0), abs(y1 - y0)) * 2) + 1
    for i in range(n + 1):
        t = i / n; x = x0 + (x1 - x0) * t; y = y0 + (y1 - y0) * t
        for dx in range(w):
            for dy in range(w):
                ROAD.add((int(x) + dx, int(y) + dy))
band(32, 0, 32, 21)          # the north road, straight past the chapel
band(3, 21, 58, 21)          # the main street, west to east
band(57, 4, 57, 21)          # up to the east road
band(57, 3, 63, 3)           # out to Thornwood (the east exit, row 3)
band(32, 21, 33, 31)         # the south road from the crossroads
band(33, 31, 45, 42)         # down to the south exit (45, 43)
band(45, 42, 45, 44)
band(46, 41, 52, 41, 1)      # the path to the ruin's door
band(0, 19, 3, 19)           # the west exit

# --- trees: the map's (read from it, minus the buildings), then more ----------------------------------------------------------
TREES = [(51, 21), (51, 24), (56, 28), (56, 30), (36, 34), (36, 37), (46, 34), (46, 37), (62, 22), (62, 26), (62, 30), (62, 34),
         (62, 38), (34, 39), (40, 40), (49, 40), (61, 41), (55, 18), (60, 15), (47, 30)]
def free(x, y):
    if any(abs(x - a) <= 1 and abs(y - b) <= 1 for a, b in ROAD): return False
    if 35 <= x <= 40 and 23 <= y <= 28: return False      # the well's ground
    if 51 <= x <= 62 and 32 <= y <= 43: return False      # the waystation's
    # keep the view from the well to the waystation clear of the added trees (the map's own stay where they are)
    ax, ay, bx, by = 37.5, 26.0, 56.5, 38.0
    t = max(0.0, min(1.0, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)))
    if (x - ax - t * (bx - ax)) ** 2 + (y - ay - t * (by - ay)) ** 2 < 16: return False
    return all((x - a) ** 2 + (y - b) ** 2 > 7 for a, b in TREES)
for _ in range(400):
    x, y = random.uniform(28, 64), random.uniform(22, 44)
    if free(x, y) and len(TREES) < 45:
        TREES.append((x, y))
# the line of sight from the shot's camera to the waystation is kept clear, map trees included (a painter leaves out what hides
# the subject; every other tree stays)
def clear_of_sight(x, y, ax=34.0, ay=22.0, bx=56.7, by=37.7, w=2.2):
    t = max(0.0, min(1.0, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)))
    return (x - ax - t * (bx - ax)) ** 2 + (y - ay - t * (by - ay)) ** 2 >= w * w
TREES = [p for p in TREES if clear_of_sight(*p)]
# beyond the map: Autumn Hollow's woods to the south-east, a scatter of willows along the fens to the south
AUTUMN = [(random.uniform(56, 110), random.uniform(52, 75)) for _ in range(140)]
WILLOW = [(random.uniform(10, 60), random.uniform(48, 80)) for _ in range(40)]
EAST = [(random.uniform(66, 90), random.uniform(10, 50)) for _ in range(90)]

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

# the ground: grass tiles on the map and around it, roads and the pond's water where the map has them; fens and pools to the south
for ty in range(-10, 90):
    for tx in range(-10, 120):
        if (tx, ty) in ROAD and 0 <= tx < 64 and 0 <= ty < 44:
            c = (184, 150, 100)
        elif ty >= 47 and tx < 62 and (math.sin(tx * 0.7) + math.cos(ty * 0.9) + math.sin((tx + ty) * 0.31)) > 1.2:
            c = (150, 170, 178)                     # the fens' pools
        elif ty >= 46 and tx < 64:
            c = (112, 128, 76)                      # the fen meadows
        else:
            c = (96, 132, 62) if (tx + ty) % 2 else (100, 136, 64)
        face([(tx, ty, 0), (tx + 1, ty, 0), (tx + 1, ty + 1, 0), (tx, ty + 1, 0)], c, ground=True)

# the well (the map's: tiles 36-39 x 24-27; its centre 37.5, 26): a stone ring under a small square roof on four posts
WX, WY = 37.5, 26.0
cylinder(WX, WY, 0.85, 0, 0.8, (150, 146, 132))
cylinder(WX, WY, 0.6, 0.79, 0.81, (30, 34, 38))
for dx, dy in ((-0.8, -0.8), (0.8, -0.8), (0.8, 0.8), (-0.8, 0.8)):
    box(WX + dx - 0.07, WY + dy - 0.07, WX + dx + 0.07, WY + dy + 0.07, 0, 2.1, (110, 76, 46))
R0, R1, RH = 2.1, 1.2, 2.9
for (a, b) in (((-1.1, -1.1), (1.1, -1.1)), ((1.1, -1.1), (1.1, 1.1)), ((1.1, 1.1), (-1.1, 1.1)), ((-1.1, 1.1), (-1.1, -1.1))):
    face([(WX + a[0], WY + a[1], R0), (WX + b[0], WY + b[1], R0), (WX, WY, RH)], (140, 92, 58))

# the waystation (the ruin, whole): one storey of stone, 7 x 5, its arched door and two windows on the SOUTH face, roof ridge east-west
X0, Y0, X1, Y1 = 53.5, 35.0, 60.0, 40.5
box(X0, Y0, X1, Y1, 0, 3.0, (168, 160, 132))
face([(X0, Y0 - 0.3, 3.0), (X1, Y0 - 0.3, 3.0), (X1, (Y0 + Y1) / 2, 5.4), (X0, (Y0 + Y1) / 2, 5.4)], (120, 96, 70))   # north roof
face([(X1, Y1 + 0.3, 3.0), (X0, Y1 + 0.3, 3.0), (X0, (Y0 + Y1) / 2, 5.4), (X1, (Y0 + Y1) / 2, 5.4)], (128, 102, 74))  # south roof
face([(X0, Y0, 3.0), (X0, Y1, 3.0), (X0, (Y0 + Y1) / 2, 5.4)], (160, 152, 126))                                     # west gable
face([(X1, Y1, 3.0), (X1, Y0, 3.0), (X1, (Y0 + Y1) / 2, 5.4)], (160, 152, 126))                                     # east gable
box(58.6, 36.3, 59.3, 37.0, 3.0, 6.2, (150, 142, 120))                                                              # chimney
face([(56.1, Y1 + 0.01, 0), (57.5, Y1 + 0.01, 0), (57.5, Y1 + 0.01, 2.2), (56.1, Y1 + 0.01, 2.2)], (40, 34, 30))     # the door (south)
for wx in (54.4, 58.6):
    face([(wx, Y1 + 0.01, 1.1), (wx + 0.9, Y1 + 0.01, 1.1), (wx + 0.9, Y1 + 0.01, 2.0), (wx, Y1 + 0.01, 2.0)], (50, 44, 40))

for x, y in TREES: tree(x, y, random.uniform(1.0, 1.5))
for x, y in EAST: tree(x, y, random.uniform(1.2, 1.7))
for x, y in AUTUMN: tree(x, y, random.uniform(1.3, 1.9), random.choice([(176, 110, 46), (196, 140, 60), (150, 86, 40), (170, 128, 52)]))
for x, y in WILLOW: tree(x, y, random.uniform(0.9, 1.3), (96, 120, 70))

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

def plan(out):
    """the model from above, the camera marked: to check it against the map"""
    S = 8; img = Image.new('RGB', (64 * S, 44 * S), (100, 136, 64)); d = ImageDraw.Draw(img)
    for x, y in ROAD:
        if 0 <= x < 64 and 0 <= y < 44: d.rectangle([x * S, y * S, x * S + S - 1, y * S + S - 1], fill=(184, 150, 100))
    for x, y in TREES: d.ellipse([(x - 1.2) * S, (y - 1.2) * S, (x + 1.2) * S, (y + 1.2) * S], fill=(50, 86, 40))
    d.rectangle([X0 * S, Y0 * S, X1 * S, Y1 * S], fill=(168, 160, 132)); d.rectangle([56.1 * S, (Y1 - 0.3) * S, 57.5 * S, Y1 * S], fill=(40, 34, 30))
    d.ellipse([(WX - 1) * S, (WY - 1) * S, (WX + 1) * S, (WY + 1) * S], fill=(140, 92, 58))
    for name, (e, t) in SHOTS.items():
        d.ellipse([e[0] * S - 5, e[1] * S - 5, e[0] * S + 5, e[1] * S + 5], fill=(230, 40, 30))
        d.line([e[0] * S, e[1] * S, t[0] * S, t[1] * S], fill=(230, 40, 30), width=2)
        d.text((e[0] * S + 8, e[1] * S - 6), name, fill=(255, 255, 255))
    img.save(out)

# from behind the well (north-west of it), looking south-south-east: the well in front, the waystation beyond it
SHOTS = {
    'a': ((35.5, 21.5, 1.7), (47.0, 40.0, 1.5)),     # north-west of the well, looking south-south-east
    'b': ((34.0, 22.0, 2.4), (50.0, 40.0, 1.5)),     # the same, a little higher, more towards the waystation
    'c': ((37.0, 21.0, 1.7), (44.0, 42.0, 1.5)),     # straight south over the well
}
if __name__ == '__main__':
    pre = sys.argv[1]
    for name, (e, t) in SHOTS.items():
        render(e, t, out=f'{pre}-{name}.png')
    plan(f'{pre}-plan.png')
