# stray-dog poses 4-8 from dog-gen2.png (a 3x3 grid; box 0 is the painter's copy of walk pose 0, used for the scale)
import sys; sys.path.insert(0, '..')
from cutlib import *
src = 'dog-gen2.png'
im = Image.open(src); W, H = im.size; cw_, ch_ = W / 3, H / 3; m = 18
cells = []
for r in range(3):
    for c in range(3):
        k = keyed(src, (int(c * cw_ + m), int(r * ch_ + m), int((c + 1) * cw_ - m), int((r + 1) * ch_ - m)))
        cells.append(k.crop(k.getbbox()))
strip = Image.open(A + 'stray-dog.png').convert('RGBA'); cw, h = 58, 31
wb = strip.crop((0, 0, cw, h)).getbbox(); cx = (wb[0] + wb[2]) / 2
s = (wb[3] - wb[1]) / cells[0].height          # the copy of the walk stands as tall as pose 0
g0 = pix(cells[0], s); print('scale', s, 'copy of walk', g0.size, 'old walk', (wb[2] - wb[0], wb[3] - wb[1]))
pick = {4: 1, 5: 2, 6: 3, 7: 7, 8: 5}           # wind-up, bite, hurt, guard, off balance
for cell, i in pick.items():
    g = pix(cells[i], s, palette='palette.png'); print(cell, place(strip, cw, h, cell, g, cx))
strip.save('stray-dog.png')
