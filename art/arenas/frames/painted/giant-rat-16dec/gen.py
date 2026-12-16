import sys
sys.path.insert(0, '/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2/art/machine')
from kie import generate
out = sys.argv[1] if len(sys.argv) > 1 else 'grat-gen2.png'
p = ("Image 1 is a giant grey rat drawn in pixel art, facing right (its walk and its guard). Draw ONLY this rat: no other animal. "
     "Paint FOUR figures of exactly this same rat in one row, left to right, all facing RIGHT, seen from the side, all exactly the same size as each other, "
     "all four paws on the same flat ground line, each rat well apart from the others: "
     "LEFT, a faithful copy of the first walking pose of image 1; "
     "SECOND, the wind-up before a bite: crouched low and coiled, body bunched up over its legs, head low and forward, ears pinned back, mouth open in a hiss with its long yellow-white front teeth clearly showing, "
     "the thin tail lying low and straight out behind along the ground (NOT curled), the same size as the left rat; "
     "THIRD, hurt: flinching from a blow, knocked sideways, body twisted, head turned away to the left and down, eyes shut, all four paws on the ground, "
     "NOT standing up on its hind legs, low and the same height as the left rat, tail trailing; FOURTH (RIGHT), hurt in another way: recoiling backwards from a blow to the face, its body pushed back onto its haunches, front paws skidding, head jerked back and twisted to look away over its shoulder (towards the left), eyes squeezed shut, mouth open in a squeal, still on all four feet, no taller than the left rat. "
     "Pixel art exactly in the style of image 1 (the same grey fur, pink ears and tail, dark outline, shading, plain dark eye, level of detail). "
     "Flat solid magenta (#FF00FF) background everywhere, no ground, no shadow, no borders, no text.")
r = generate(p, ['giantRat-walk-ref-x10.png'], out, model='nano-banana-pro', aspect='16:9', resolution='2K')
print('ok', r)
