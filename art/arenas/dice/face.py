"""face.py: the d20's two resting frames made exactly symmetric, and the spot that centres a number on the front face.
Mirrors each resting die's lit left half onto the right about one middle column (odd width), darkens the mirrored side facets one
tone (light from the upper left), keeps the front face as is. Then finds the face (the light region inside the outlines, flood
from the die's middle) and, for every number 1-20 in the 8 px font, the top-left spot that centres its ink on the face's axis at
the face's centroid, checking it keeps 1 px inside the face. Usage: face.py SHEET_STRIP H OUT"""
import sys, json, numpy as np
from PIL import Image
from scipy import ndimage
src, H, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]
S = '/'.join(out.split('/')[:-1])
raw = Image.open(src).convert('RGBA')
# re-cut from the raw sheet at height H (cut.py's way), so the resting frames are reduced once
im = np.array(raw.convert('RGB')).astype(int)
mag = (abs(im[..., 0] - 255) + im[..., 1] + abs(im[..., 2] - 255)) < 200
lab, n = ndimage.label(~mag)
objs = [sl for i, sl in enumerate(ndimage.find_objects(lab)) if (lab[sl] == i + 1).sum() > 2000]
objs.sort(key=lambda sl: ((sl[0].start + sl[0].stop) / 2 > im.shape[0] * 0.5, sl[1].start))
frames = []
for sl in objs:
    p = Image.fromarray(np.dstack([im[sl].astype(np.uint8), (~mag[sl]).astype(np.uint8) * 255]), 'RGBA')
    q = np.array(p.resize((round(p.width * H / p.height), H), Image.BOX)); q[..., 3] = np.where(q[..., 3] >= 128, 255, 0); frames.append(q)
W = max(f.shape[1] for f in frames); W += 1 - W % 2          # odd: a middle column
def pad(f):
    o = np.zeros((H, W, 4), np.uint8); x = (W - f.shape[1]) // 2; o[:, x:x + f.shape[1]] = f; return o
frames = [pad(f) for f in frames]
mid = W // 2
def sym(f):
    a = f[..., 3] > 0
    xs = np.nonzero(a.any(0))[0]; c = int(round((xs.min() + xs.max()) / 2))
    g = np.roll(f, mid - c, axis=1)                          # the die's own middle on the middle column
    o = g.copy()
    for x in range(mid + 1, W): o[:, x] = g[:, 2 * mid - x]
    lum = o[..., :3].astype(int).sum(-1); al = o[..., 3] > 0
    # the front face: light pixels joined to the die's middle below its centre
    light = al & (lum >= np.percentile(lum[al], 55))
    L, _ = ndimage.label(light); seed = L[int(H * 0.55), mid]
    face = L == seed
    right = np.zeros_like(al); right[:, mid + 1:] = True
    shade = right & al & ~face & (lum > 150)
    o[shade, :3] = (o[shade, :3] * 0.88).astype(np.uint8)
    return o, face
font = np.array(Image.open('engine/assets/fonts/press-start-8.png').convert('RGBA'))[..., 3] > 0
chars = ' !"#$%&\'()*+,-./0123456789'
def ink(s):
    g = np.zeros((8, 8 * len(s)), bool)
    for n, ch in enumerate(s):
        i = chars.index(ch); g[:, n * 8:n * 8 + 8] = font[(i // 16) * 8:(i // 16) * 8 + 8, (i % 16) * 8:(i % 16) * 8 + 8]
    ys, xs = np.nonzero(g); return g, xs.min(), xs.max(), ys.min(), ys.max()
report = {}
for f in (6, 7):
    o, face = sym(frames[f]); frames[f] = o
    yy, xx = np.nonzero(face)
    cy = yy.mean()
    inner = ndimage.binary_erosion(face, iterations=1)       # 1 px inside the face's edge
    worst = 99; spots = {}
    for v in range(1, 21):
        g, x0, x1, y0, y1 = ink(str(v)); w, h = x1 - x0 + 1, y1 - y0 + 1
        tx = mid - (w - 1) // 2 - x0                          # ink's middle column on the axis (w odd for 1-20 in this font)
        ty = int(round(cy - (h - 1) / 2)) - y0
        ys, xs = np.nonzero(g); ok = all(0 <= ty + y < H and 0 <= tx + x < W and inner[ty + y, tx + x] for y, x in zip(ys, xs))
        spots[v] = (tx, ty, ok, w)
    report[f] = {'face_rows': [int(yy.min()), int(yy.max())], 'centroid_y': round(float(cy), 2), 'all_fit': all(s[2] for s in spots.values()),
                 'misfits': [v for v, s in spots.items() if not s[2]], 'one': spots[1][:2], 'two': spots[14][:2], 'widths': sorted({s[3] for s in spots.values()})}
strip = np.concatenate(frames, axis=1); Image.fromarray(strip).save(out)
print(json.dumps({'W': W, 'H': H, 'mid': mid, 'faces': report}, default=int))
