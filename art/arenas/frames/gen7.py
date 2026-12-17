# Fight step 2, sequences instead of single poses (the author, 15 Dec, after the frame-by-frame review: "Walking with both feet is
# important. Frames should retain all elements - the guardian should retain his sword. Laughing requires intermediate frames. Flying
# elements also should have more frames. Some poses are crazy ... I recommend replacing individual frames for sequences"): all of a
# foe's action sequences in ONE picture, a row an action, so size, style and colours hold across every frame. nano-banana-pro via
# kie.ai, the foe's 7 Dec sheet as the reference. Run: OUT=<trials dir> python3 gen7.py gate-warden ...
import os, sys, time
sys.path.insert(0, os.path.expanduser('~/Work/CinderKing/art/machine'))
from kie import generate
SHEETS = os.environ.get('SHEETS', os.path.expanduser('~/Work/CinderKing/art/arenas/frames/sheets'))
OUT = os.environ.get('OUT', '.'); MODEL = os.environ.get('MODEL', 'nano-banana-pro'); RES = os.environ.get('RES', '4K')
# id: (what it is and what it always carries, [(ROW NAME, frames, what happens across the frames)])
FOES = {
 'gate-warden': ('the gate warden: a tall animated suit of grey plate armour with a horned helm and a tattered grey cloak, empty inside. '
                 'It ALWAYS holds its heavy greatsword in both gauntlets, in every single frame, the whole blade visible', [
   ('STANCE', 4, 'standing ready, feet apart, greatsword held diagonally in front pointing up and forward; a slow breath: shoulders rise a little then settle, the cloak hem sways'),
   ('WALK', 6, 'a full walking cycle forward: frame 1 left foot forward, 2 feet passing, 3 right foot forward, 4 passing, 5 left foot forward, 6 passing; heavy steps, the knees bend, the sword held the same as in STANCE'),
   ('GUARD', 4, 'bringing the greatsword up to upright in front of its body, blade vertical, covering helm and chest: 1 from stance, 2 halfway, 3 upright, 4 upright and braced, feet set wide'),
   ('WIND-UP', 4, 'lifting the greatsword from stance up over its right shoulder to high overhead, the body coiling back, weight on the back foot'),
   ('STRIKE', 4, 'the overhead chop: 1 blade high, 2 blade sweeping forward at shoulder height, 3 blade low in front, arms extended, 4 the blade\'s tip touching the ground in front, the body leaning into the blow'),
   ('SPENT', 5, 'after its heavy chop, stuck and open: 1 the greatsword\'s point driven into the ground in front of it, the warden bent over gripping the hilt with both hands, 2 the same, pulling back on the hilt, 3 the blade coming free of the ground, 4 lifting the blade, 5 back to STANCE with the sword held diagonally'),
   ('HURT', 3, 'rocked back by a blow on its breastplate: 1 leaning back, helm tipped up, 2 a step back, sword still gripped, 3 steadying to STANCE'),
 ]),
}
def prompt(fid):
    what, rows = FOES[fid]
    lines = '\n'.join(f'ROW {i}, {name} ({n} frames): {desc}.' for i, (name, n, desc) in enumerate(rows, 1))
    return ("Image 1 is a pixel-art sprite sheet of " + what + ", facing RIGHT, on a flat magenta background. "
      "Draw a NEW animation sprite sheet of the SAME character in the SAME pixel style: the same colours, proportions, outline and the same "
      "size per figure in every frame. " + str(len(rows)) + " ROWS, one animation per row, frames left to right in time order, evenly spaced, "
      "with empty magenta space around every figure, nothing touching, every figure on its row's ground line, all facing RIGHT. Neighbouring "
      "frames change only a little, like real animation in-betweens. Every pose must be physically believable, weight balanced on the feet.\n"
      + lines + "\nNo text, no labels, no numbers, no ground, no shadows, no motion lines, no effects. Flat solid magenta (#FF00FF) background.")
for fid in sys.argv[1:]:
    t = time.time()
    try: r = generate(prompt(fid), [f'{SHEETS}/{fid}-sheet.png'], f'{OUT}/{fid}-seq.png', model=MODEL, aspect='4:3', resolution=RES)
    except Exception as x: print(fid, 'ERROR', x, flush=True); continue
    print(fid, 'ok', r.get('credits'), 'credits', round(time.time() - t), 's', flush=True)
