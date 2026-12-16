# rat walk poses 0-3 from the candidates cut by cut-all.py (rat-gen1.png): stride, gathered, other stride, gathered;
# the tail is lifted in the strides and low in the gathered steps. Each placed with its nose where pose 0's nose was.
import sys; sys.path.insert(0, '..')
from cutlib import *
strip = Image.open(A + 'rat.png').convert('RGBA'); cw, h = 36, 15
wb = strip.crop((0, 0, cw, h)).getbbox()
for cell, i in ((0, 2), (1, 3), (2, 4), (3, 6)):
    g = Image.open(f'cand{i}.png').convert('RGBA')
    print(cell, place(strip, cw, h, cell, g, wb[2] - g.width / 2))
strip.save('rat.png')
