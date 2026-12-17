import sys
sys.path.insert(0, '/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2/art/machine')
from kie import generate
out = sys.argv[1] if len(sys.argv) > 1 else 'gw-new.png'
p = ("Image 1 shows poses of a boss knight drawn in pixel art; image 2 is its standing pose, enlarged. Paint THREE figures of exactly this knight in one row, "
     "left to right, well apart, all seen in the same three-quarter side view as image 1, turned and facing to the RIGHT (never facing the viewer), all exactly the same size and scale, both feet planted flat on the same ground line: "
     "LEFT, a faithful copy of image 2's standing pose; "
     "MIDDLE, the knight DRAWING HIS GREATSWORD BACK over his right shoulder to wind up a blow: both hands on the hilt near the shoulder, the long blade "
     "pointing BACK to the LEFT and up, behind his back, the tip on the left side of the picture, body turned slightly, knees bent, feet planted wide; "
     "RIGHT, the knight with the greatsword RAISED HIGH BEHIND HIS HEAD, both gauntlets gripping the hilt above the helmet, the blade pointing up and back to the LEFT behind his head, "
     "ready to cut down, feet planted wide, the cape behind him. "
     "In all three the horned helmet is fully visible with BOTH curved horns and the dark visor slit; the head is never hidden by the arms or the sword; "
     "the hands hold the hilt, the hilt never overlaps the helmet; the whole sword stays inside the picture. "
     "The same muted grey-taupe plate armour (not purple), brown leather, dark blue-grey cape and plain grey sword as image 1. "
     "Pixel art exactly in the style of image 1 (same colours, dark outline, shading and level of detail). Only this knight, no other figure. "
     "Flat solid magenta (#FF00FF) background everywhere, no ground, no shadow, no borders, no text.")
r = generate(p, ['ref-strip.png', 'ref-pose0.png'], out, model='nano-banana-pro', aspect='21:9', resolution='2K')
print('ok', r)
