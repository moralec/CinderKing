"""Each rest frame's front face: the painted blank face is teal-ish (green close to blue), the others blue. Its centre (the
largest such region's centroid) replaces the 3D estimate in dice.json; the 3D one is kept as face_c3d."""
import json, numpy as np
from PIL import Image
from scipy import ndimage
import os; D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); m = json.load(open(f'{D}/dice.json'))
for name, v in m.items():
    W = v['w']; a = np.array(Image.open(f'{D}/{name}.png').convert('RGBA').crop((3 * W, 0, 4 * W, W))).astype(int)
    r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    face = (al > 0) & (g > 0.78 * b) & (g > 90)
    lab, n = ndimage.label(face)
    if n == 0: print(name, 'no face found'); continue
    sizes = ndimage.sum(face, lab, range(1, n + 1)); big = lab == (np.argmax(sizes) + 1)
    ys, xs = np.nonzero(big)
    v.setdefault('face_c3d', v['face_c']); v['face_c'] = [round(float(xs.mean()), 1), round(float(ys.mean()), 1)]
    v['face_px'] = int(big.sum())
    print(name, v['face_c3d'], '->', v['face_c'], v['face_px'], 'px')
json.dump(m, open(f'{D}/dice.json', 'w'), indent=1)
