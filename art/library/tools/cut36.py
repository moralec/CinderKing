#!/usr/bin/env python3
"""cut36.py <rd walk sheet 192x192> <out.png>: cut48.py's re-cut (rows up/right/down/left, 4 frames of 48 x 48 -> one row of 10:
down0 down1 down2 left0 left1 right0 right1 up0 up1 up2) shrunk to 36 x 36 frames with nearest pixels (-sample 75%), every frame
moved so its lowest opaque row (the boots' outline) is row 32, like Orwyn's 48 px sheet shrunk to 36. Horizontal place kept."""
import subprocess, sys, tempfile
src, out = sys.argv[1], sys.argv[2]
ROW = {'up': 0, 'right': 1, 'down': 2, 'left': 3}
ORDER = [('down', 0), ('down', 1), ('down', 2), ('left', 1), ('left', 0), ('right', 1), ('right', 0), ('up', 0), ('up', 1), ('up', 2)]
FEET = 32
tmp = tempfile.mkdtemp(); frames = []
for k, (d, f) in enumerate(ORDER):
    a = f'{tmp}/{k}.png'
    subprocess.run(['magick', src, '-crop', f'48x48+{f * 48}+{ROW[d] * 48}', '+repage', '-sample', '36x36', a], check=True)
    bw, bh, bx, by = [int(v) for v in subprocess.run(['magick', a, '-format', '%@', 'info:'], capture_output=True, text=True, check=True).stdout.replace('x', '+').split('+')]
    dy = FEET - (by + bh - 1)
    subprocess.run(['magick', '-size', '36x36', 'xc:none', a, '-geometry', f'+0{dy:+d}', '-compose', 'Over', '-composite', a], check=True)
    frames.append(a)
subprocess.run(['magick', *frames, '+append', '+repage', out], check=True)
print(out)
