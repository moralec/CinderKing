# giant-rat poses 4 (wind-up) and 6 (hurt) from grat-gen1.png (one row: copy of walk pose 0, wind-up, hurt)
import sys; sys.path.insert(0, '..')
from cutlib import *
figs = figures(keyed('grat-gen1.png'))
print('figures', [f.size for f in figs])
strip = Image.open(A + 'giant-rat.png').convert('RGBA'); cw, h = 50, 28
wb = strip.crop((0, 0, cw, h)).getbbox(); cx = (wb[0] + wb[2]) / 2
s = (wb[2] - wb[0]) / figs[0].width                 # the copy of the walk as long as pose 0
g0 = pix(figs[0], s); print('scale', s, 'copy', g0.size, 'old walk', (wb[2] - wb[0], wb[3] - wb[1]))
for cell, f in ((4, figs[1]), (6, figs[2])):
    g = pix(f, s, palette='palette.png'); print(cell, place(strip, cw, h, cell, g, cx))
strip.save('giant-rat.png')
