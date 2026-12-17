import sys
sys.path.insert(0, '/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2/art/machine')
from kie import generate
foe, out = sys.argv[1], sys.argv[2]
P = {
'giant-wolf-spider': ("Image 1 shows a giant wolf spider drawn in pixel art, walking (four steps). Paint NINE poses of exactly this spider in a 3x3 grid of equal boxes "
 "(left to right, top to bottom), one spider centred in each box, every spider facing RIGHT, all exactly the same size and scale, every leg tip on the same flat ground "
 "line in each box: 1-4. a walk cycle, four clearly different steps of its eight legs, body level; "
 "5. the wind-up before a bite: body pressed low, the abdomen touching the ground, the two front legs lifted a little and spread, fangs bared, tense; "
 "6. the bite: lunging forward low along the ground, body stretched forward, front legs reaching, fangs open, back legs still planted; it does not jump; "
 "7. hurt: recoiling backwards from a blow, legs pulled in, body tilted back, right side up; "
 "8. ON GUARD: braced, legs spread wide on the ground, front legs raised defensively before its face, body low; standing, not curled into a ball; "
 "9. off balance after a missed bite: tipped forward and to one side, still right side up, legs scrabbling, exposed. "
 "Never upside down, never on its back, never in the air. EXACTLY the colours of image 1: the same warm brown and orange body, the same banded abdomen, green eyes, "
 "the same dark outline, shading and level of pixel detail in every pose. Only this spider. "
 "Flat solid magenta (#FF00FF) background everywhere, no box lines, no ground, no shadow, no text."),
'fox': ("Image 1 shows a red fox drawn in pixel art, trotting (four steps). Paint NINE poses of exactly this fox in a 3x3 grid of equal boxes (left to right, top to bottom), "
 "one fox centred in each box, every fox facing RIGHT, all exactly the same size and scale, all paws on the same ground line in each box except where it leaps: "
 "1-4. a trotting walk cycle, four clearly different steps: (1) right forepaw and left hind paw forward, (2) legs passing under the body, (3) left forepaw and right hind paw "
 "forward, (4) legs passing again; "
 "5. the wind-up before a bite: crouched low on its haunches, coiled to spring, snarling, its pointed ears and its eye clearly visible, the same orange coat as image 1 all over "
 "(no dark stripe, no dark head); "
 "6. the strike: leaping forward, body stretched out, jaws open, forelegs reaching, the tail inside the box; "
 "7. hurt: recoiling backwards from a blow, head jerked away, one forepaw lifted; "
 "8. ON GUARD: standing firmly planted, side-on, legs spread and braced, head low, ears flat, teeth bared, back level; "
 "9. off balance after a missed bite: stumbling forward, front legs buckled, head down, exposed. "
 "Natural fox anatomy. EXACTLY the colours of image 1: the same orange-red coat, the same cream chest and tail tip, dark legs, the same dark outline, shading and level of "
 "pixel detail in every pose. Only this fox. Flat solid magenta (#FF00FF) background everywhere, no box lines, no ground, no shadow, no text."),
}[foe]
r = generate(P, [f'{foe}-walkref-1612x.png'], out, model='nano-banana-pro', aspect='1:1', resolution='2K')
print(foe, 'ok', r.get('credits') if isinstance(r, dict) else r)
