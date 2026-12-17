"""Cut the painted sheet by its 6x4 cells (the 3D render's layout), every die at one scale (its round size 32 px), and carry
each rest face's centre over from faces3d.json. Writes <die>.png (4 frames of FW x FH: tumble 1-3, rest) and dice.json."""
import json, sys, numpy as np
from PIL import Image
SRC, OUT = sys.argv[1], sys.argv[2]; SIZE = 32; CELL = 240; R = 92
im = Image.open(SRC).convert('RGB'); W, H = im.size; kx, ky = W / (4 * CELL), H / (6 * CELL)
f3 = json.load(open(f'{OUT}/faces3d.json'))
s = SIZE / (2 * R * kx)                       # sheet px -> game px
FW = FH = 36                                  # frame box, the die centred
meta = {}
for name, d in f3.items():
    row = d['row']; frames = []
    for k in range(4):
        box = (round(k * CELL * kx), round(row * CELL * ky), round((k + 1) * CELL * kx), round((row + 1) * CELL * ky))
        c = np.array(im.crop(box)).astype(int)
        mag = (abs(c[..., 0] - 255) + c[..., 1] + abs(c[..., 2] - 255)) < 220
        rgba = np.dstack([c.astype(np.uint8), (~mag).astype(np.uint8) * 255])
        p = Image.fromarray(rgba, 'RGBA'); cw, ch = p.size
        q = p.resize((max(1, round(cw * s)), max(1, round(ch * s))), Image.BOX)
        a = np.array(q); a[..., 3] = np.where(a[..., 3] >= 140, 255, 0); q = Image.fromarray(a)
        # place so the cell centre (the die's centre in the render) lands at the frame centre
        fr = Image.new('RGBA', (FW, FH)); ox = round(FW / 2 - q.width / 2); oy = round(FH / 2 - q.height / 2)
        fr.paste(q, (ox, oy), q); frames.append(fr)
        if k == 3:
            cx, cy = d['rest_face']['centre']; cx -= 3 * CELL + CELL / 2; cy -= row * CELL + CELL / 2
            meta[name] = {'w': FW, 'h': FH, 'face_c': [round(FW / 2 + cx * kx * s, 1), round(FH / 2 + cy * ky * s, 1)],
                          'face_poly': [[round(FW / 2 + (x - 3 * CELL - CELL / 2) * kx * s, 1), round(FH / 2 + (y - row * CELL - CELL / 2) * ky * s, 1)] for x, y in d['rest_face']['poly']]}
    strip = Image.new('RGBA', (FW * 4, FH))
    for k, fr in enumerate(frames): strip.paste(fr, (k * FW, 0))
    strip.save(f'{OUT}/{name}.png')
json.dump(meta, open(f'{OUT}/dice.json', 'w'), indent=1)
print({k: v['face_c'] for k, v in meta.items()})
