import sys
sys.path.insert(0, '/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2/art/machine')
from kie import generate
p = ("Image 1 shows poses of a giant wolf spider drawn in pixel art; image 2 is its walking pose. Paint THREE figures of exactly this spider in one row, "
     "left to right, all facing RIGHT, all exactly the same size and scale, every leg tip resting on the same flat ground line: "
     "LEFT, a faithful copy of image 2's walking pose; "
     "MIDDLE, the spider BITING: lunging forward low along the ground, body stretched forward and down, front legs reaching ahead, fangs bared and open, "
     "its back legs still planted on the ground; it does not jump, its body stays low; "
     "RIGHT, the spider OFF BALANCE after a missed bite: still right side up on its legs, body tilted forward and to one side, legs splayed and scrabbling, head down, exposed. "
     "Never upside down, never on its back, never in the air. Only this spider, no other creature. "
     "Pixel art exactly in the style of image 1 (the same brown and orange colours, green eyes, dark outline, shading and level of detail). "
     "Flat solid magenta (#FF00FF) background everywhere, no ground, no shadow, no borders, no text.")
r = generate(p, ['sp-ref.png', 'sp-walk.png'], 'sp-new.png', model='nano-banana-pro', aspect='16:9', resolution='2K')
print('ok', r.get('credits') if isinstance(r, dict) else r)
