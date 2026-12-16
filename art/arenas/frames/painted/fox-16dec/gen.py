import sys
sys.path.insert(0, '/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2/art/machine')
from kie import generate
out = sys.argv[1] if len(sys.argv) > 1 else 'new.png'
p = ("Image 1 shows poses of a red fox drawn in pixel art; image 2 is its walking pose, enlarged. Paint THREE figures of exactly this fox in one row, "
     "well apart, left to right, all facing RIGHT, all exactly the same size and scale, all four paws on the same flat ground line: "
     "LEFT, a faithful copy of image 2's walking pose; "
     "MIDDLE, the fox's WIND-UP before it bites, seen from the side: crouched low on all four legs, weight on the haunches, coiled to spring forward, "
     "head forward and low, mouth open in a snarl showing teeth, the pointed ears clearly visible, the eye clearly visible, the bushy tail low behind; "
     "RIGHT, another version of the same crouched snarling wind-up. "
     "Its coat is the same bright orange as the walking pose all over, with a pale muzzle; NO dark stripe down the back, no grey or black body, it must not look like a badger. "
     "Only this fox, no other creature. Pixel art exactly in the style of image 1 (the same orange colours, dark outline, shading and level of detail). "
     "Flat solid magenta (#FF00FF) background everywhere, no ground, no shadow, no borders, no text.")
r = generate(p, ['ref.png', 'walk.png'], out, model='nano-banana-pro', aspect='16:9', resolution='2K')
print('ok', r)
