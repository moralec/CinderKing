import sys
sys.path.insert(0, '/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2/art/machine')
from kie import generate
out = sys.argv[1] if len(sys.argv) > 1 else 'gen1.png'
p = ("Image 1 shows poses of an ash shade, a hooded wraith of dark purple smoke with two glowing violet eyes, drawn in pixel art; image 2 is its standing pose. "
     "Paint TWO figures of exactly this shade in one row, left to right, both facing RIGHT, both exactly the same size and scale, the bottom of each figure's trailing smoke on the same flat line: "
     "LEFT, a faithful copy of image 2's standing pose; "
     "RIGHT, the same hooded shade ON GUARD: the same narrow hooded figure, the same height and width as the left one, drawn back and leaning slightly away, "
     "two thin smoky arms crossed in front of its chest, its smoky robe wrapped tightly around itself like a cloak, hood low over the glowing eyes. "
     "It is clearly a hooded figure, NOT a round ball or cloud of smoke. Only this shade, no other creature. "
     "Pixel art exactly in the style of image 1 (the same dark purple colours, violet eyes, dark outline, shading and level of detail). "
     "Flat solid magenta (#FF00FF) background everywhere, no ground, no shadow, no borders, no text.")
r = generate(p, ['ref-sheet.png', 'ref-pose0.png'], out, model='nano-banana-pro', aspect='16:9', resolution='2K')
print('ok', r)
