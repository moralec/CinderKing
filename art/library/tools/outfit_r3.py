#!/usr/bin/env python3
"""outfit_r3.py <rowan-v2-3.png> <outdir>: Rowan's 8 outfits painted on the author's chosen base (rowan-v2-3, Retro Diffusion,
rows up/right/down/left, 4 frames of 48 x 48), the way outfit.py does it for the old tunic base: head and hair untouched (nothing
above frame row 21 is changed; skin and hair colours are never remapped), below it the vest, sleeve and trouser colours are mapped
to the outfit's ramps, and a round wooden shield is drawn on his left arm per facing. Nearest pixels only, no new colours beyond
the ramps. Writes <outdir>/rowan-r3-<n>-rd.png for n = Outfit.frame(): 0 base as is, 1 leather, 2 chain, 3 half plate, +4 shield."""
import subprocess, sys
base, out = sys.argv[1], sys.argv[2]
W = H = 192; F = 48
SLEEVE_Y, VEST_Y, TROU_Y, BOOT_Y = 21, 22, 31, 38     # frame rows: sleeves from 21, vest 22..30, trousers 31..37, boots 38+
raw = bytearray(subprocess.run(['magick', base, '-depth', '8', 'rgba:-'], capture_output=True, check=True).stdout)
hx = lambda s: tuple(int(s[i:i+2], 16) for i in (0, 2, 4))
VEST = [hx(c) for c in ('BD9829', '9E6F29', '7F4620', '513123', '37221F')]            # light -> dark
SLEEVE = [hx(c) for c in ('FFFFFE', 'DBE4E1', 'BCC7C7', '99A2AA', '717B7D', '58443E')]
TROU = [hx(c) for c in ('BD9829', '9E6F29', '7F4620', '513123', '37221F', '58443E')]
O = {
 1: {'vest': ['8C5A34', '6E4024', '5A321C', '3E2214', '2A1810'],                       # dark chestnut boiled leather
     'sleeve': ['D2A06A', 'B88450', '9A6A3C', '7E5430', '624028', '42281A']},          # tan leather sleeves
 2: {'vest': ['C0C8D0', '98A0AA', '747C86', '545A64', '3A3E46'],
     'sleeve': ['E4E8EC', 'C0C8D0', '98A0AA', '747C86', '545A64', '3A3E46'], 'mail': True},
 3: {'vest': ['9CC0E8', '5A82BC', '3E6098', '2A4272', '1A2648'],                       # blue steel
     'sleeve': ['C4D8F4', '8AB0DC', '6890C4', '4A6CA4', '34507E', '22304E'],
     'trou': ['4A4E5C', '3A3E4C', '2C2F3C', '20222E', '161822', '2C2F3C']},
}
OUTL, RIM, W1, W2, BOSS = hx('110B11'), hx('4A4A50'), hx('9A6430'), hx('7A4A20'), hx('8A8A92')
def shield(buf, ox, oy, behind=False):
    """9 x 10 round wooden shield: dark outline, iron rim, two-tone planks, iron boss. behind: only where the body is not."""
    for y in range(10):
        for x in range(9):
            dx, dy = x - 4, y - 4.5
            r = dx * dx / 20.25 + dy * dy / 25
            if r > 1: continue
            c = OUTL if r > 0.8 else RIM if r > 0.55 else (W1 if dx < 0 else W2)
            if abs(dx) <= 0.5 and abs(dy) <= 1: c = BOSS
            i = ((oy + y) * W + ox + x) * 4
            if behind and buf[i+3]: continue
            buf[i:i+4] = bytes(c + (255,))
def paint(n):
    b = bytearray(raw); o = O.get(n % 4)
    if o:
        ramp = lambda k: [hx(c) for c in o[k]] if k in o else None
        vest, sleeve, trou = ramp('vest'), ramp('sleeve'), ramp('trou')
        for y in range(H):
            fy = y % F
            if fy < SLEEVE_Y or fy >= BOOT_Y: continue
            for x in range(W):
                i = (y * W + x) * 4
                if b[i+3] == 0: continue
                c = tuple(b[i:i+3])
                mail = o.get('mail') and (x + y) % 2
                if c in SLEEVE and not (fy >= TROU_Y and c == SLEEVE[5]):
                    k = SLEEVE.index(c); k = min(5, k + 1) if mail and k < 4 else k
                    b[i:i+3] = bytes(sleeve[k])
                elif VEST_Y <= fy < TROU_Y and c in VEST:
                    k = VEST.index(c); k = min(4, k + 1) if mail and k < 3 else k
                    b[i:i+3] = bytes(vest[k])
                elif fy >= TROU_Y and trou and c in TROU:
                    b[i:i+3] = bytes(trou[TROU.index(c)])
    if n >= 4:
        for col in range(4):
            shield(b, col * F + 12, 0 * F + 23)                  # up: his left arm on the viewer's left
            shield(b, col * F + 25, 1 * F + 23, behind=True)     # right: far arm, the rim showing past his chest
            shield(b, col * F + 27, 2 * F + 23)                  # down: his left arm on the viewer's right
            shield(b, col * F + 19, 3 * F + 24)                  # left: near arm, across the body
    subprocess.run(['magick', '-size', f'{W}x{H}', '-depth', '8', 'rgba:-', f'{out}/rowan-r3-{n}-rd.png'], input=bytes(b), check=True)
for n in range(8): paint(n)
print('ok')
