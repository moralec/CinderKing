#!/usr/bin/env python3
"""cut48.py <rd walk sheet 192x192> <out.png>: a Retro Diffusion four-direction walk sheet (rows up, right, down, left; 4 frames
of 48 x 48, frame 1 standing, 0 and 2 the strides) re-cut into the game's people format (data/people.json, CK88): one row of 10
frames: down0 down1 down2 left0 left1 right0 right1 up0 up1 up2 (stand frames: down1, left0, right0, up1). Nearest pixels only."""
import subprocess, sys
src, out = sys.argv[1], sys.argv[2]
ROW = {'up': 0, 'right': 1, 'down': 2, 'left': 3}
ORDER = [('down', 0), ('down', 1), ('down', 2), ('left', 1), ('left', 0), ('right', 1), ('right', 0), ('up', 0), ('up', 1), ('up', 2)]
args = ['magick']
for d, f in ORDER: args += ['(', src, '-crop', f'48x48+{f * 48}+{ROW[d] * 48}', '+repage', ')']
subprocess.run(args + ['+append', out], check=True)
print(out)
