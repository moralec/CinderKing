#!/usr/bin/env python3
"""reduce.py <painted.png> <w cells> <h cells> <out.png>: bring a painting to exact map size the way art/machine/paint_room.py's
reduce() does: every pixel opaque, box-reduced ONCE to w*16 x h*16 (aspect not kept: the painting was asked at the map's ratio),
then quantized to 128 colours without dither."""
import subprocess, sys
src, w, h, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
subprocess.run(['magick', src, '-alpha', 'off', '-filter', 'Box', '-resize', f'{w * 16}x{h * 16}!', '+dither', '-colors', '128',
                'PNG24:' + out], check=True)
