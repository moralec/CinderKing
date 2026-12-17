import sys
sys.path.insert(0, '/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2/art/machine')
from kie import generate
P = ("Image 1 is a red fox drawn in pixel art. Paint NINE poses of exactly this fox, with exactly its look in every pose (the same orange-red coat, cream-white chest, "
 "cream-white tail tip, dark legs, dark outline, the same shading and the same level of pixel detail), in a 3x3 grid of equal boxes (left to right, top to bottom), "
 "one fox centred in each box, every fox facing RIGHT, all exactly the same size and scale, all paws on the same ground line in each box except where it leaps: "
 "1-4. a trotting walk cycle, four clearly different steps: (1) right forepaw and left hind paw forward, (2) legs passing under the body, (3) left forepaw and right hind paw "
 "forward, (4) legs passing again; the tail held out behind; "
 "5. the wind-up before a bite: crouched low, weight on the haunches, coiled to spring forward, head forward and low, snarling, ears and eye visible, tail out behind (not wrapped round it); "
 "6. the strike: leaping forward, body stretched out, jaws open, forelegs reaching, the tail inside the box; "
 "7. hurt: recoiling backwards from a blow, head jerked up and away, one forepaw lifted, hind paws on the ground; "
 "8. ON GUARD: standing firmly planted, side-on, legs spread and braced, head low, ears flat, teeth bared, back level; "
 "9. off balance after a missed bite: stumbling forward, front legs buckled, head down, exposed. "
 "Natural fox anatomy. Only this fox. Flat solid magenta (#FF00FF) background everywhere, no box lines, no ground, no shadow, no text.")
r = generate(P, ['fox-guardref-1612y.png'], 'fox-gen2.png', model='nano-banana-pro', aspect='1:1', resolution='2K')
print('fox2 ok', r.get('credits') if isinstance(r, dict) else r)
