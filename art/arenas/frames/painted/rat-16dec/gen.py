import sys
sys.path.insert(0, '/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2/art/machine')
from kie import generate
out = sys.argv[1] if len(sys.argv) > 1 else 'rat-gen1.png'
p = ("Image 1 is a small dark red-brown rat drawn in pixel art, facing right. Draw ONLY this rat: no other animal. "
     "Paint FOUR figures of exactly this same rat in a 2x2 grid of equal boxes (left to right, top to bottom), one rat centred in each box, all facing RIGHT, seen from the side, "
     "all exactly the same size, body shape and colours as image 1, all paws on the same ground line, a scurrying walk cycle with four clearly different steps: "
     "1. right forepaw stretched forward and left hind paw stretched back, legs spread wide; "
     "2. legs gathered together under the body, body slightly raised; "
     "3. left forepaw stretched forward and right hind paw stretched back, legs spread wide; "
     "4. legs passing under the body again, body slightly lower. "
     "The legs short, thick and clearly visible below the body, in plainly different positions in each step; the long thin tail swinging a little up and down between steps. "
     "Pixel art exactly in the style of image 1 (the same dark red-brown fur, pink-tan ears, nose and paws, near-black outline, chunky pixels, same level of detail). "
     "Flat solid magenta (#FF00FF) background everywhere, no box lines or borders, no ground, no shadow, no text.")
r = generate(p, ['ref.png'], out, model='nano-banana-pro', aspect='1:1', resolution='2K')
print('ok', r)
