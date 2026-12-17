# giant-rat poses 4 (wind-up) and 6 (hurt) from grat-gen2.png (a row: copy of walk pose 0, wind-up, hurt, a rearing hurt not used);
# the painting has a ground line from y=1184 down, cut off first (at 1178, clear of its soft edge)
import sys; sys.path.insert(0, '..')
from cutlib import *
k = keyed('grat-gen2.png', (0, 0, 2752, 1178))
figs = [k.crop(b) for b in ((0, 0, 680, 1178), (680, 0, 1430, 1178), (1430, 0, 2060, 1178))]   # the wind-up's chin and the hurt rat's tail nearly touch: split by x
figs = [f.crop(f.getbbox()) for f in figs]
print('figures', [f.size for f in figs])
strip = Image.open(A + 'giant-rat.png').convert('RGBA'); cw, h = 50, 28
wb = strip.crop((0, 0, cw, h)).getbbox(); cx = (wb[0] + wb[2]) / 2
s = (wb[2] - wb[0]) / figs[0].width
g0 = pix(figs[0], s); print('scale', s, 'copy', g0.size, 'old walk', (wb[2] - wb[0], wb[3] - wb[1]))
for cell, f in ((4, figs[1]), (6, figs[2])):
    g = pix(f, s, palette='palette.png'); print(cell, place(strip, cw, h, cell, g, cx))
strip.save('giant-rat-v2.png')
