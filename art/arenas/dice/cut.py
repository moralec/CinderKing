import sys, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
S = sys.argv[1]; H = int(sys.argv[2])
im = np.array(Image.open(f'{S}/d20-a.png').convert('RGB')).astype(int)
mag = (abs(im[..., 0] - 255) + im[..., 1] + abs(im[..., 2] - 255)) < 200
lab, n = ndimage.label(~mag)
objs = [(sl, (lab[sl] == i + 1).sum()) for i, sl in enumerate(ndimage.find_objects(lab))]
objs = [sl for sl, a in objs if a > 2000]
objs.sort(key=lambda sl: ((sl[0].start + sl[0].stop) / 2 > im.shape[0] * 0.5, sl[1].start))
print(len(objs), 'pieces')
frames = []
for sl in objs:
    rgb = im[sl].astype(np.uint8); a = (~mag[sl]).astype(np.uint8) * 255
    p = Image.fromarray(np.dstack([rgb, a]), 'RGBA')
    w = round(p.width * H / p.height)
    q = p.resize((w, H), Image.BOX)
    arr = np.array(q); arr[..., 3] = np.where(arr[..., 3] >= 128, 255, 0); frames.append(Image.fromarray(arr))
W = max(f.width for f in frames)
strip = Image.new('RGBA', (W * len(frames), H))
for i, f in enumerate(frames): strip.paste(f, (i * W + (W - f.width) // 2, 0))
strip.save(f'{S}/d20-strip-{H}.png'); print('frame', W, H)
