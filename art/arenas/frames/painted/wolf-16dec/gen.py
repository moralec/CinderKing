import sys
sys.path.insert(0, '/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2/art/machine')
from kie import generate
out = sys.argv[1] if len(sys.argv) > 1 else 'new.png'
p = ("Image 1 shows poses of a grey wolf drawn in pixel art; image 2 is its walking pose, enlarged. Paint THREE figures of exactly this wolf in one row, "
     "well apart, left to right, all facing RIGHT, all exactly the same size and scale, all four paws on the same flat ground line: "
     "LEFT, a faithful copy of image 2's walking pose; "
     "MIDDLE, the wolf ON GUARD: standing still, side-on, braced on four legs spread wide and planted, head held low and forward, teeth bared, "
     "the fur on the neck and shoulders bristling (hackles up), but the BACK STRAIGHT AND LEVEL, not arched, not hunched like a cat; "
     "the same length and height as the walking wolf; "
     "RIGHT, the wolf OFF BALANCE after a missed bite: all four feet on the ground, stumbling forward, front legs buckled and splayed, "
     "body lurching and twisted, head down near the ground, flank exposed; clearly not running, not leaping. "
     "Only this wolf, no other creature. Pixel art exactly in the style of image 1 (the same greys, dark outline, red mouth, shading and level of detail). "
     "Flat solid magenta (#FF00FF) background everywhere, no ground, no shadow, no borders, no text.")
r = generate(p, ['ref.png', 'walk.png'], out, model='nano-banana-pro', aspect='16:9', resolution='2K')
print('ok', r)
