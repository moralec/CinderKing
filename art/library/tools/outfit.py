"""Rowan's outfits painted on ONE base body (the tunic sheet), so head, hair and size are identical in every outfit.
Below the chin (frame row >= NECK) the tunic's colour ramp is mapped to the outfit's ramp; trousers optionally; a round wooden
shield is drawn on his left arm per facing. Nearest pixels only. Usage: outfit.py base.png outdir [--plain] (--plain: each outfit also without the shield, and the tunic with it)"""
import subprocess, sys
base, out = sys.argv[1], sys.argv[2]
W = H = 192; F = 48; NECK = 23
raw = bytearray(subprocess.run(['magick', base, '-depth', '8', 'rgba:-'], capture_output=True, check=True).stdout)
hx = lambda s: tuple(int(s[i:i+2], 16) for i in (0, 2, 4))
TUNIC = [hx(c) for c in ('F9F4D5', 'D0D1AE', 'A9AA89', '838768', '5E604B')]
TROU = [hx(c) for c in ('663912', '483C23', '391F0C', '261508')]
O = {
 'tunic':     {'ramp': ['F9F4D5', 'D0D1AE', 'A9AA89', '838768', '5E604B'], 'trou': None, 'shield': True},
 'leather':   {'ramp': ['D8A870', 'B07840', '8A5428', '64381A', '42240E'], 'trou': None, 'shield': True},
 'chain':     {'ramp': ['DCE0E4', 'B0B8C0', '868E98', '606870', '40464E'], 'trou': None, 'shield': True, 'mail': True},
 'halfplate': {'ramp': ['C8DCF8', '88A8D8', '5878B0', '344C84', '1E2C58'], 'trou': ['4C6CA8', '344C84', '24345E', '161E3C'], 'shield': True},
}
SH_RIM, SH_W1, SH_W2, SH_W3 = hx('4A4A50'), hx('9A6430'), hx('7A4A20'), hx('5A3416')
def shield(buf, ox, oy):
    # a 9 x 10 round wooden shield with an iron rim and a boss
    for y in range(10):
        for x in range(9):
            dx, dy = x - 4, y - 4.5
            r = (dx * dx) / 20.25 + (dy * dy) / 25
            if r > 1: continue
            c = SH_RIM if r > 0.62 else (SH_W1 if dx < 0 else SH_W2)
            if abs(dx) <= 0.5 and abs(dy) <= 1: c = SH_RIM
            i = ((oy + y) * W + ox + x) * 4; buf[i:i+4] = bytes(c + (255,))
PLAIN = '--plain' in sys.argv
for name, o in [(n, o) for n, o in O.items() if n != 'tunic' or PLAIN] + ([(n + '-noshield', dict(o, shield=False)) for n, o in O.items() if n != 'tunic'] if PLAIN else []):
    b = bytearray(raw); ramp = [hx(c) for c in o['ramp']]; trou = [hx(c) for c in o['trou']] if o['trou'] else None
    for y in range(H):
        for x in range(W):
            if y % F < NECK: continue
            i = (y * W + x) * 4
            if b[i+3] == 0: continue
            c = tuple(b[i:i+3])
            if c in TUNIC:
                k = TUNIC.index(c)
                if o.get('mail') and k < 3 and (x + y) % 2: k = min(4, k + 1)   # a fine checker reads as rings of mail
                b[i:i+3] = bytes(ramp[k])
            elif trou and c in TROU:
                b[i:i+3] = bytes(trou[TROU.index(c)])
    if o['shield']:
        for col in range(4):
            shield(b, 0 * F + col * F + 13, 0 * F + 24)    # walking up: his left arm on the viewer's left
            shield(b, 1 * 0 + col * F + 18, 1 * F + 26)    # walking left: the near arm, across the body
            shield(b, col * F + 26, 2 * F + 24)            # walking down: his left arm on the viewer's right
    subprocess.run(['magick', '-size', f'{W}x{H}', '-depth', '8', 'rgba:-', f'{out}/rowan-{name}-base.png' if not PLAIN or name.endswith('-noshield') or name == 'tunic' else f'{out}/rowan-{name}-base.png'], input=bytes(b), check=True)
print('ok')
