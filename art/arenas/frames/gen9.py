# Fight step 2, the puppet's poses painted as the foe (the author, 15 Dec: "can we now generate the real ai images with these as
# references?"): image 1 is the puppet's whole action strip (tools/arena/puppet.py: the pose guide, every frame), image 2 one clean
# figure of the foe (its look). One picture per action, so the frames of an action match each other. nano-banana-pro via kie.ai.
# Run: OUT=<dir> REF=<one figure png> python3 gen9.py <foe> <action> <guide strip png> <frames> "<what the foe is and carries>"
import os, sys, time
sys.path.insert(0, os.path.expanduser('~/Work/CinderKing/art/machine'))
from kie import generate
foe, action, guide, n, what = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]), sys.argv[5]
OUT = os.environ.get('OUT', '.')
p = (f"Image 1 is a strip of {n} simple puppet figures: an animation of one action ({action}), frame by frame, left to right. The puppet "
     "is only a pose guide: grey rods for limbs (the darker ones are the far arm and far leg), a round head, a long light-grey bar for the "
     "sword held in both hands. Image 2 is the real character: " + what + ". "
     f"Draw the SAME {n} frames, in ONE row, left to right, each one the character of image 2 in EXACTLY the pose of the puppet frame above "
     "it: the same lean, the same leg positions (which foot is forward), the same arm positions and the same sword angle and place. "
     "Pixel art exactly in the style of image 2: its colours, its dark outline, its shading, its proportions, its horned helm, plate armour "
     "and tattered cloak; the same size in every frame, all facing RIGHT, all on one ground line. The greatsword whole and in its hands in "
     "every frame. " + os.environ.get("EXTRA", "") + " Evenly spaced, wide empty space between frames, nothing touching. No puppet left visible, no text, no ground, no shadow, "
     "no motion lines. Flat solid magenta (#FF00FF) background everywhere, edge to edge, no panels or boxes behind the figures. "
     f"The picture holds EXACTLY {n} figures in ONE single horizontal row and nothing else: never a second row, never a copy of the grey puppet; every figure is the armoured character of image 2.")
t = time.time()
r = generate(p, [guide, os.environ['REF']], f'{OUT}/{foe}-{action}-painted.png', model=os.environ.get('MODEL', 'nano-banana-pro'), aspect='21:9', resolution='2K')
print(foe, action, 'ok', r.get('credits'), 'credits', round(time.time() - t), 's')
