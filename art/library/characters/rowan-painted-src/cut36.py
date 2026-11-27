#!/usr/bin/env python3
"""cut36.py <sheet.png> <out.png> <scale>: cut a 3x4 painted walking sheet (rows down/left/right/up) into the game's people row:
10 frames of 36 x 36 (down0 down1 down2 left0 left1 right0 right1 up0 up1 up2), one global scale for every sheet (same body size),
feet (outline included) on row 32, horizontally placed by the model's cell centre; right = left flipped after cutting."""
import subprocess, sys, os, tempfile
sheet, out, S = sys.argv[1], sys.argv[2], float(sys.argv[3])
F, FEET = 36, 32
def mg(*a, cap=False):
    r = subprocess.run(['magick', *a], check=True, capture_output=True, text=True); return r.stdout
w, h = map(int, mg('identify', '-format', '%w %h', sheet).split())
cw, ch = w / 3, h / 4
tmp = tempfile.mkdtemp()
def cell(r, c, o):
    a = f'{tmp}/a.png'
    mg(sheet, '-crop', f'{int(cw)-14}x{int(ch)-10}+{int(c*cw)+7}+{int(r*ch)+7}', '+repage', '-fuzz', '32%', '-transparent', '#FF00FF',
       '-channel', 'A', '-threshold', '50%', '+channel', a)
    mg(a, '-filter', 'Lanczos', '-resize', f'{S*100:.4f}%', '-unsharp', '0x0.7+1.2+0', '-modulate', '100,108', '-brightness-contrast', '0x5',
       '-channel', 'A', '-threshold', '45%', '+channel', '+dither', '-colors', '24', '-bordercolor', 'none', '-border', '2', a)
    sw = int(mg('identify', '-format', '%w', a))
    bw, bh, bx, by = [int(v) for v in mg(a, '-format', '%@', 'info:').replace('x', '+').split('+')]
    mg(a, '(', '+clone', '-alpha', 'extract', '-morphology', 'EdgeOut', 'Diamond:1', '-fill', '#2A1E24', '-opaque', 'white', '-transparent', 'black', ')',
       '-compose', 'DstOver', '-composite', a)
    xo = round(F / 2 - sw / 2); yo = FEET - (by + bh)   # outlined bottom row = by+bh
    mg('-size', f'{F}x{F}', 'xc:none', a, '-geometry', f'{xo:+d}{yo:+d}', '-compose', 'Over', '-composite', o)
    return bh + 2
order = []
for n, (r, c) in [('down0', (0, 0)), ('down1', (0, 1)), ('down2', (0, 2)), ('left0', (1, 0)), ('left1', (1, 1)),
                  ('up0', (3, 0)), ('up1', (3, 1)), ('up2', (3, 2))]:
    hh = cell(r, c, f'{tmp}/{n}.png'); print(n, hh, end='  ')
for i in (0, 1): mg(f'{tmp}/left{i}.png', '-flop', f'{tmp}/right{i}.png')
names = ['down0', 'down1', 'down2', 'left0', 'left1', 'right0', 'right1', 'up0', 'up1', 'up2']
mg(*[f'{tmp}/{n}.png' for n in names], '-background', 'none', '+append', '+repage', out); print('->', out)
