"""preview.py STRIP W SPOT_X SPOT_Y OUT: every number 1-19 on the resting die and 20 on the gold one, written as the engine will (the
text box's middle at SPOT_X: left = SPOT_X - 8 x digits / 2; top at SPOT_Y), 4x, with a check that each number's ink keeps 1 px
inside the face."""
import sys, numpy as np
from PIL import Image
from scipy import ndimage
st = np.array(Image.open(sys.argv[1]).convert('RGBA')); W = int(sys.argv[2]); X, Y = int(sys.argv[3]), int(sys.argv[4])
H = st.shape[0]; mid = W // 2
font = np.array(Image.open('engine/assets/fonts/press-start-8.png').convert('RGBA'))[..., 3] > 0
chars = ' !"#$%&\'()*+,-./0123456789'
def face_of(f):
    al = f[..., 3] > 0; lum = f[..., :3].astype(int).sum(-1)
    L, _ = ndimage.label(al & (lum >= np.percentile(lum[al], 55))); return ndimage.binary_erosion(L == L[int(H * 0.55), mid])
tiles, bad = [], []
for v in range(1, 21):
    fr = 7 if v == 20 else 6
    f = st[:, fr * W:(fr + 1) * W].copy(); inner = face_of(f); s = str(v); left = X - 8 * len(s) // 2
    ink = (20, 24, 16) if v < 20 else (160, 90, 0)
    for n, ch in enumerate(s):
        i = chars.index(ch); g = font[(i // 16) * 8:(i // 16) * 8 + 8, (i % 16) * 8:(i % 16) * 8 + 8]
        for y, x in zip(*np.nonzero(g)):
            yy, xx = Y + y, left + n * 8 + x; f[yy, xx, :3] = ink; f[yy, xx, 3] = 255
            if not inner[yy, xx]: bad.append(v)
    xs = [left + n * 8 + x for n, ch in enumerate(s) for x in np.nonzero(font[(chars.index(ch) // 16) * 8:(chars.index(ch) // 16) * 8 + 8, (chars.index(ch) % 16) * 8:(chars.index(ch) % 16) * 8 + 8].any(0))[0]]
    tiles.append((f, min(xs) + max(xs) - 2 * mid))
print('outside the face:', sorted(set(bad)) or 'none', '| ink middle vs axis (half px):', [t[1] for t in tiles])
sheet = Image.new('RGBA', (W * 10 + 18, H * 2 + 4), (150, 170, 160, 255))
for i, (f, _) in enumerate(tiles): sheet.alpha_composite(Image.fromarray(f), ((i % 10) * (W + 2), (i // 10) * (H + 4)))
sheet.resize((sheet.width * 3, sheet.height * 3), Image.NEAREST).save(sys.argv[5])
