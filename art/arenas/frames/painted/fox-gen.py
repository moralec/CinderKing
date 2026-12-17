import sys
sys.path.insert(0, '/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2/art/machine')
from kie import generate
p = ("Image 1 is a red fox drawn in pixel art (its walk, wind-up and leaping bite). Image 2 shows another creature of the same game, for the pixel-art style only. "
     "Paint NINE poses of exactly this fox in a 3x3 grid of equal boxes (left to right, top to bottom), one fox centred in each box, every fox facing RIGHT, "
     "all exactly the same size and scale, all four paws on the same ground line in each box except where it leaps: "
     "1-4. a trotting walk cycle, four clearly different steps: (1) right forepaw and left hind paw forward, (2) legs passing under the body, "
     "(3) left forepaw and right hind paw forward, (4) legs passing again, the tail swinging a little; "
     "5. the wind-up before a bite: crouched low, weight on the haunches, ears pinned back, lips curled in a snarl, coiled to spring; "
     "6. the strike: leaping forward, body stretched out, jaws wide open, forelegs reaching; "
     "7. hurt: recoiling backwards from a blow, head jerked up and away, eyes shut, one forepaw lifted; "
     "8. ON GUARD: standing firmly planted, side-on, all four legs spread wide and braced on the ground, head low, ears flat, teeth bared, "
     "tail low and bushy, wary and defensive; clearly standing, not walking, not curled up; "
     "9. off balance after a missed bite: stumbling forward, front legs buckled, head down, body twisted, exposed. "
     "Natural fox anatomy in every pose. Pixel art exactly in the style of image 2 (the same dark outline, shading and level of detail), the fox's colours from image 1. "
     "Flat solid magenta (#FF00FF) background everywhere, no box lines, no ground, no shadow, no text.")
r = generate(p, ['fox-ref.png', 'wolf-ref.png'], 'fox-new.png', model='nano-banana-pro', aspect='1:1', resolution='2K')
print('ok', r.get('credits') if isinstance(r, dict) else r)
