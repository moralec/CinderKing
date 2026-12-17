# retry: the first painting gave a slim robed monk, not the wispy round-hooded shade
import sys
sys.path.insert(0, '/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2/art/machine')
from kie import generate
p = ("Image 1 shows poses of an ash shade drawn in pixel art: a ghost made of ragged dark purple smoke, a big rounded hood with two small glowing violet eyes, "
     "its body a mass of wispy smoke tendrils trailing down and back, no legs, no human body; image 2 is its standing pose. "
     "Paint TWO figures of exactly this shade in one row, left to right, both facing RIGHT, both exactly the same size and scale, the bottom of each figure's smoke on the same flat line: "
     "LEFT, a faithful copy of image 2; "
     "RIGHT, the same shade ON GUARD: exactly as tall and as wide as the left one, the same big rounded hood and ragged wispy smoke, "
     "leaning back a little, two thin smoky claw-arms crossed in front of its chest, its smoke tendrils wrapped forward around its body like a cloak pulled tight, eyes narrowed. "
     "It must look like the same ragged smoke ghost, NOT a robed monk, NOT a round ball or cloud. Only this shade, no other creature. "
     "Pixel art exactly in the style of image 1 (the same dark purple colours, violet eyes, ragged outline, shading and level of detail). "
     "Flat solid magenta (#FF00FF) background everywhere, no ground, no shadow, no borders, no text.")
r = generate(p, ['ref-sheet.png', 'ref-pose0.png'], 'gen2.png', model='nano-banana-pro', aspect='16:9', resolution='2K')
print('ok', r)
