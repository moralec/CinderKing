# The stone knight on the Knight's Hall map holds a broken blade (her look: "a broken blade"; the author approved the look pictures on
# 12 Dec, where the map's whole sword was flagged): the blade's lower part is painted over as the stone between her legs, the break
# jagged. Hand pixels on cinderking/assets/maps/crypt-f1.png. Run once: uv run -q --with pillow python tools/art/knight_sword_broken.py
from PIL import Image
P = '/home/moralec/Work/CinderKing/cinderking/assets/maps/crypt-f1.png'
im = Image.open(P).convert('RGBA'); px = im.load()
OX, OY = 44, 88                      # the zoomed crop's corner; the blade is columns 14-15 of it
lid = px[OX + 3, OY + 33]            # the tomb lid beside her
dark = px[OX + 13, OY + 33]          # an outline
# below the break the lid shows between her legs, each leg keeping its edge (columns 12-17 of the crop)
for y in range(29, 43):
    px[OX + 12, OY + y] = dark; px[OX + 17, OY + y] = dark
    for x in range(13, 17):
        px[OX + x, OY + y] = lid
# the jagged end of the iron
px[OX + 13, OY + 28] = lid; px[OX + 16, OY + 28] = lid
im.save(P)
