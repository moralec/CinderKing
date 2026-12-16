import sys
sys.path.insert(0, '/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2/art/machine')
from kie import generate
out = sys.argv[1] if len(sys.argv) > 1 else 'dog-gen2.png'
p = ("Image 1 is a slim, short-haired brown stray dog drawn in pixel art: four steps of its walk, facing right, with red eyes. Draw ONLY this dog: no other animal. "
     "Paint SIX poses of exactly this same slim dog in a 3x2 grid of equal boxes (three across, two rows; left to right, top to bottom), one dog centred in each box, "
     "every dog facing RIGHT and seen from the side, all exactly the same size, build and breed as image 1: a short compact body (the body is no longer than the dog is tall), long thin legs, a deep chest, a short muzzle, upright pointed ears, a glowing red eye, a mottled reddish-brown coat with darker patches, a thin tail; NOT long-bodied, NOT bulky, NOT shaggy, NOT a hyena. "
     "the whole dog well inside its box with space around it (ears, tail and paws never touching the box edge), paws on the same ground line: "
     "1. a faithful copy of the first walking pose of image 1; "
     "2. the wind-up before a bite: crouched low on bent legs, head low and forward, lips drawn back in a snarl showing teeth, ears back, tail low, ready to spring; "
     "3. the bite: a low lunge forward, body stretched, neck reaching forward, jaws wide open, front legs reaching, hind paws pushing off the ground, tail out behind; "
     "4. hurt: flinching from a blow, all four paws on the ground, body bent and twisted sideways, head ducked down and turned away, eyes squeezed shut, ears flat, tail tucked; NOT rearing up, NOT standing on its hind legs, no taller than the walking dog; "
     "5. on guard: standing firm, side-on, all four legs spread wide and braced on the ground, head low, teeth bared, ears flat, wary; "
     "6. off balance after a missed bite: stumbling forward side-on, front legs buckled, head down near the ground, all feet on the ground, exposed. "
     "Pixel art exactly in the style of image 1 (the same reddish-brown coat, darker shading, red eye, dark brown outline, and the same level of detail). "
     "Flat solid magenta (#FF00FF) background everywhere, no box lines, no grid lines, no borders, no ground, no shadow, no text.")
r = generate(p, ['strayDog-walk-ref-x7.png'], out, model='nano-banana-pro', aspect='3:2', resolution='2K')
print('ok', r)
