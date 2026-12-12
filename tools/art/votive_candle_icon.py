# The votive candle's icon (the author, 11 Dec: candles found in Chapter 1, sold later), hand pixels, 16x16, in the candle stub's
# colours: a tall white candle with a small flame. Run: uv run -q --with pillow python tools/art/votive_candle_icon.py
from PIL import Image
ROWS = [
    "................",
    ".......o........",
    "......oyo.......",
    "......oYo.......",
    ".......o........",
    ".......k........",
    ".....LLLLLL.....",
    ".....LwwwsL.....",
    ".....LWwwsL.....",
    ".....LWwwsL.....",
    ".....LwwwsL.....",
    ".....LwwwsL.....",
    ".....LwwssL.....",
    "....LLLLLLLL....",
    "....LddddddL....",
    ".....LLLLLL.....",
]
C = {'o': (240, 140, 40), 'y': (255, 214, 90), 'Y': (252, 248, 204), 'k': (60, 50, 40), 'L': (90, 66, 50),
     'w': (240, 236, 220), 'W': (252, 248, 236), 's': (200, 190, 168), 'd': (170, 96, 47)}
im = Image.new('RGBA', (16, 16), (0, 0, 0, 0))
for y, r in enumerate(ROWS):
    for x, ch in enumerate(r):
        if ch != '.':
            im.putpixel((x, y), C[ch] + (255,))
im.save('/home/moralec/Work/CinderKing/cinderking/assets/keepsakes/votive-candle.png')
im.resize((128, 128), Image.NEAREST).save('/tmp/claude-1000/s/043130475069/scratchpad/votive-candle-x8.png')
