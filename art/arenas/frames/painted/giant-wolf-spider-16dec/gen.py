import sys
sys.path.insert(0, '/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2/art/machine')
from kie import generate
out = sys.argv[1] if len(sys.argv) > 1 else 'new.png'
p = ("Image 1 shows poses of a giant wolf spider drawn in pixel art; image 2 is its walking pose, enlarged. Paint THREE figures of exactly this spider in one row, "
     "well apart, left to right, all facing RIGHT, all exactly the same size and scale, every leg tip resting on the same flat ground line: "
     "LEFT, a faithful copy of image 2's walking pose; "
     "MIDDLE and RIGHT, two versions of the spider's THREAT POSE before it bites, seen from the side exactly like image 2 and drawn just like image 2: "
     "the same big round bright orange-gold abdomen at the back, the same thick banded legs, the same bright colours; "
     "the whole body crouched LOWER than in image 2, the abdomen sunk down close to the ground, the back legs bent and spread wide like a coiled spring; "
     "the front pair of legs lifted off the ground and held stretched FORWARD at about head height, pointing ahead toward the enemy, NOT pointing up at the sky; "
     "the head tipped up, the fangs open and bared below the green eyes. "
     "The figure is as wide as the walking pose and no taller. "
     "A spider, not an ant, not a beetle: never upright, never reared up, never on its back, no antennae, no leg pointing straight up. Only this spider, no other creature. "
     "Pixel art exactly in the style of image 1 (the same bright orange and brown colours, green eyes, dark outline, shading and level of detail). "
     "Flat solid magenta (#FF00FF) background everywhere, no ground, no shadow, no borders, no text.")
r = generate(p, ['ref.png', 'walk.png'], out, model='nano-banana-pro', aspect='16:9', resolution='2K')
print('ok', r)
