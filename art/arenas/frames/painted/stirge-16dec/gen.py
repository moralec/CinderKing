import sys
sys.path.insert(0, '/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2/art/machine')
from kie import generate
out = sys.argv[1] if len(sys.argv) > 1 else 'gen1.png'
p = ("Image 1 shows poses of a stirge, a giant blood-sucking mosquito-like flying creature with grey translucent wings, a dark grey body with red streaks, "
     "a pink-red head with a long thin proboscis and thin dark legs, drawn in pixel art; image 2 is its flying pose. "
     "Paint THREE figures of exactly this stirge in one row, left to right, all facing RIGHT, all exactly the same size and scale, seen from the side, all right side up: "
     "LEFT, a faithful copy of image 2's flying pose; "
     "MIDDLE, the stirge hovering DEFENSIVELY: wings raised high above its back, legs drawn up tight under its body, body level, proboscis pointed straight forward like a guard; "
     "RIGHT, the stirge TIRED after its attack, hovering low: wings drooping down at its sides, body sagging and tilted slightly down at the back, legs hanging limp, proboscis lowered. "
     "Never upside down, never on its back, never with legs in the air. Only this stirge, no other creature. "
     "Pixel art exactly in the style of image 1 (the same grey, dark red and pink colours, dark outline, shading and level of detail). "
     "Flat solid magenta (#FF00FF) background everywhere, no ground, no shadow, no borders, no text.")
r = generate(p, ['ref-sheet.png', 'ref-pose0.png'], out, model='nano-banana-pro', aspect='16:9', resolution='2K')
print('ok', r)
