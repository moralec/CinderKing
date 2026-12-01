#!/usr/bin/env python3
"""grid.py <map.png> <out.png> [walk-rows-file]: the map at 4x with a red cell grid and cell numbers (for marking the walk grid);
with a walk file (one line a row: '.' walk, '#' wall, 'D' door), blocked cells are tinted red."""
import subprocess, sys
src, out = sys.argv[1:3]
w, h = map(int, subprocess.run(['magick', 'identify', '-format', '%w %h', src], capture_output=True, text=True).stdout.split())
cw, ch = w // 16, h // 16
d = ['-stroke', '#ff3030', '-strokewidth', '1', '-fill', 'none']
for i in range(1, cw): d += ['-draw', f'line {i*64},0 {i*64},{h*4}']
for j in range(1, ch): d += ['-draw', f'line 0,{j*64} {w*4},{j*64}']
if len(sys.argv) > 3:
    rows = [l.rstrip('\n') for l in open(sys.argv[3])][:ch]
    for y, r in enumerate(rows):
        for x, c in enumerate(r):
            if c == '#': d += ['-stroke', 'none', '-fill', '#ff000060', '-draw', f'rectangle {x*64},{y*64} {x*64+63},{y*64+63}']
            if c == 'D': d += ['-stroke', 'none', '-fill', '#ffff0080', '-draw', f'rectangle {x*64},{y*64} {x*64+63},{y*64+63}']
d += ['-stroke', 'none', '-fill', 'yellow', '-pointsize', '12']
for y in range(ch):
    for x in range(cw): d += ['-draw', f'text {x*64+2},{y*64+12} "{x},{y}"']
subprocess.run(['magick', src, '-filter', 'point', '-resize', '400%'] + d + [out], check=True)
