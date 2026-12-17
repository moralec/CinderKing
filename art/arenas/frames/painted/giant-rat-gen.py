import sys
sys.path.insert(0, '/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2/art/machine')
from kie import generate
p = ("Image 1 is a giant brown rat drawn in pixel art (its walk, wind-up and lunging bite). Image 2 is the same rat again. Draw ONLY this rat: no other animal anywhere. "
     "Paint NINE poses of exactly this giant rat in a 3x3 grid of equal boxes (left to right, top to bottom), one rat centred in each box, every rat facing RIGHT, "
     "all exactly the same size and scale, all four paws on the same ground line in each box except where it leaps: "
     "1-4. a scurrying walk cycle, four clearly different steps: (1) right forepaw and left hind paw forward, (2) legs passing under the body, "
     "(3) left forepaw and right hind paw forward, (4) legs passing again, the long tail swinging; "
     "5. the wind-up before a bite: crouched low, weight on the haunches, ears back, long front teeth bared, coiled to spring; "
     "6. the strike: leaping forward, body stretched out, jaws wide open, forelegs reaching; "
     "7. hurt: recoiling backwards from a blow, head jerked up and away, eyes shut, one forepaw lifted; "
     "8. ON GUARD: standing firmly planted, side-on, all four legs spread wide and braced on the ground, head low, ears flat, teeth bared, "
     "tail low, wary and defensive; clearly standing, not walking, not curled up; "
     "9. off balance after a missed bite: stumbling forward, front legs buckled, head down, body twisted, exposed. "
     "Natural rat anatomy, always on its feet, never on its back in every pose. Pixel art exactly in the style of image 1 (the same grey fur, pink ears and tail, dark outline, shading and level of detail). Every box shows the giant rat. "
     "Flat solid magenta (#FF00FF) background everywhere, no box lines or borders between the boxes, no ground, no shadow, no text.")
r = generate(p, ['grat-ref.png', 'grat-ref.png'], 'grat-new2.png', model='nano-banana-pro', aspect='1:1', resolution='2K')
print('ok', r.get('credits') if isinstance(r, dict) else r)
