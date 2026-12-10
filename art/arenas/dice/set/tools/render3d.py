"""Render the six dice from their exact geometry: flat-shaded, outlined, light from the upper left. For each die 3 tumbling
angles and a rest view (one face turned to the viewer, tilted up a little, a vertex or edge up), on a magenta sheet laid out
6 rows x 4. Writes sheet.png (the reference for the painter), and faces.json: each rest view's front face centre and outline in
sheet pixels, and each cell's box."""
import json, math, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.spatial import ConvexHull
OUT = sys.argv[1]; CELL = 240; R = 92           # cell size and die radius in sheet px
phi = (1 + 5 ** 0.5) / 2
def d10():
    v = [(0, 0, 1.15), (0, 0, -1.15)]; a = 1.15 * (1 - math.cos(math.pi / 5)) / (1 + math.cos(math.pi / 5))
    for k in range(10): t = 2 * math.pi * k / 10; v.append((math.cos(t), math.sin(t), a if k % 2 == 0 else -a))
    return v
SOLIDS = {
 'd4': [(1, 1, 1), (1, -1, -1), (-1, 1, -1), (-1, -1, 1)],
 'd6': [(x, y, z) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)],
 'd8': [(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)],
 'd10': d10(),
 'd12': [(x, y, z) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)] + [p for a in (-1, 1) for b in (-1, 1) for p in ((0, a / phi, b * phi), (a / phi, b * phi, 0), (a * phi, 0, b / phi))],
 'd20': [p for a in (-1, 1) for b in (-1, 1) for p in ((0, a, b * phi), (a, b * phi, 0), (a * phi, 0, b))],
}
def faces_of(V):
    V = np.array(V, float); V /= np.linalg.norm(V, axis=1).max()
    h = ConvexHull(V); groups = {}
    for simplex, eq in zip(h.simplices, h.equations):
        key = tuple(np.round(eq[:3], 4)); groups.setdefault(key, set()).update(simplex)
    F = []
    for n, idx in groups.items():
        idx = list(idx); P = V[idx]; c = P.mean(0); n = np.array(n)
        u = P[0] - c; u /= np.linalg.norm(u); w = np.cross(n, u)
        idx.sort(key=lambda i: math.atan2(np.dot(V[i] - c, w), np.dot(V[i] - c, u)))
        F.append((n, idx))
    return V, F
def rot_to(a, b):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); v = np.cross(a, b); c = np.dot(a, b)
    if np.linalg.norm(v) < 1e-9: return np.eye(3) if c > 0 else -np.eye(3)
    K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)
def rot_axis(ax, t):
    ax = ax / np.linalg.norm(ax); K = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]])
    return np.eye(3) + math.sin(t) * K + (1 - math.cos(t)) * K @ K
LIGHT = np.array([-0.55, 0.6, 0.6]); LIGHT /= np.linalg.norm(LIGHT)
BASE = np.array([70, 110, 190])
def render(draw, V, F, M, ox, oy, front=None):
    P = V @ M.T; info = None
    vis = [(n @ M.T, idx) for n, idx in F]
    vis = [(n, idx) for n, idx in vis if n[2] > 1e-3]
    vis.sort(key=lambda f: np.mean([P[i][2] for i in f[1]]))
    for n, idx in vis:
        sh = 0.35 + 0.65 * max(0, float(n @ LIGHT))
        col = tuple(int(min(255, c * sh * 1.25)) for c in BASE)
        pts = [(ox + P[i][0] * R, oy - P[i][1] * R) for i in idx]
        draw.polygon(pts, fill=col, outline=(20, 16, 40), width=4)
        if front is not None and n[2] > 0.99 * max(m[2] for m, _ in vis):
            info = {'centre': [round(sum(p[0] for p in pts) / len(pts), 1), round(sum(p[1] for p in pts) / len(pts), 1)], 'poly': [[round(a, 1), round(b, 1)] for a, b in pts]}
    return info
img = Image.new('RGB', (CELL * 4, CELL * 6), (255, 0, 255)); dr = ImageDraw.Draw(img); out = {}
rng = np.random.default_rng(7)
for row, (name, verts) in enumerate(SOLIDS.items()):
    V, F = faces_of(verts)
    # rest: the face whose normal is closest to straight-on turned to the viewer, tilted up 14 degrees, then rolled so its first
    # vertex (a triangle's tip) points up
    n0, idx0 = max(F, key=lambda f: f[0][2] + 0.01 * f[0][1])
    tilt = np.array([0, math.sin(math.radians(14)), math.cos(math.radians(14))])
    if name == 'd4': tilt = np.array([0.42, 0.28, 0.86]); tilt /= np.linalg.norm(tilt)
    M = rot_to(n0, tilt)
    # roll about the face normal so the face's farthest vertex from its centre (a triangle's tip, the kite's apex) points up
    c = V[idx0].mean(0) @ M.T; tips = [V[i] @ M.T - c for i in idx0]
    top = max(tips, key=lambda p: (round(float(np.linalg.norm(p)), 3), p[1]))
    ang = math.atan2(top[0], top[1])
    M = rot_axis(tilt, ang) @ M
    if name == 'd6': M = rot_axis(np.array([1.0, 0, 0]), math.radians(14))
    if name == 'd4':
        # a pyramid look: the front face mostly towards the viewer and a second face showing beside it, the front face's tip up
        best = None; r2 = np.random.default_rng(3)
        for _ in range(4000):
            Mt = rot_axis(r2.normal(size=3), r2.uniform(0, math.pi))
            nz = sorted(((n @ Mt.T)[2], i) for i, (n, _) in enumerate(F))[::-1]
            if nz[0][0] < 0.8: continue
            score = -abs(nz[1][0] - 0.38)
            if best is None or score > best[0]: best = (score, Mt, nz[0][1])
        _, M, fi = best; n0, idx0 = F[fi]
        nn = n0 @ M.T; c = V[idx0].mean(0) @ M.T; tips = [V[i] @ M.T - c for i in idx0]
        top = max(tips, key=lambda p: p[1]); M = rot_axis(nn, math.atan2(top[0], top[1])) @ M
    cells = []
    for k in range(3):
        q = rng.normal(size=3); Mt = rot_axis(q, rng.uniform(0.6, 2.6)) @ M
        render(dr, V, F, Mt, k * CELL + CELL / 2, row * CELL + CELL / 2)
    info = render(dr, V, F, M, 3 * CELL + CELL / 2, row * CELL + CELL / 2, front=True)
    out[name] = {'row': row, 'cell': CELL, 'rest_face': info}
img.save(f'{OUT}/sheet3d.png'); json.dump(out, open(f'{OUT}/faces3d.json', 'w'), indent=1)
print({k: v['rest_face']['centre'] for k, v in out.items()})
