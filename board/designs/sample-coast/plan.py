#!/usr/bin/env python3
"""plan.py <spec.json> <out-4x.png>: draw a map's block plan at 4x (64 px a cell), rectangles in order (each [x0,y0,x1,y1] inclusive,
a colour, `edge`: a black outline for a piece). The idea of art/machine/paint_room.py's plan(), drawn from a list of areas so that an
outdoor map can be planned too."""
import json, subprocess, sys
spec = json.load(open(sys.argv[1])); out = sys.argv[2]
w, h = spec['size']; Z = 64
d = []
for a in spec['areas']:
    x0, y0, x1, y1 = a['cells']
    d += ['-fill', a['col'], '-stroke', '#000000' if a.get('edge') else 'none', '-strokewidth', '6',
          '-draw', f'rectangle {x0 * Z},{y0 * Z} {(x1 + 1) * Z - 1},{(y1 + 1) * Z - 1}']
subprocess.run(['magick', '-size', f'{w * Z}x{h * Z}', 'xc:black'] + d + [out], check=True)
