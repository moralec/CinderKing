# Fight step 2: a foe's fight sequences built into its strip and its frames data (the author, 15 Dec: "polish each mini sequence";
# "This is approved ... wire them to the game"). Each pose is placed in its cell by its feet (the middle of its lowest rows), so the
# body stands still in the cell while the sword sweeps out; the cells are the same size, the screen sets a cell by its bottom centre.
# Run: python3 seqstrip.py <spec json> <poses dir (name.png, facing right, game size)> <strip png out> [--write <battle.json>]
#   -> the frames JSON on stdout; --write puts it in battle.json moves.<foe>.frames, in the file's own style (one value a line)
import json, sys
from PIL import Image
spec, poses_dir, out = json.load(open(sys.argv[1])), sys.argv[2], sys.argv[3]
names = []
for steps in spec['seq'].values():
    for p, _ in steps:
        if p not in names: names.append(p)
for v in spec['old'].values():
    for p in (spec['seq'][v] if isinstance(v, str) else [[q, 0] for q in v]):
        if p[0] not in names: names.append(p[0])
P = {n: Image.open(f'{poses_dir}/{n}.png').convert('RGBA') for n in names}
# spec flip: poses drawn facing away, mirrored (the author, 16 Dec, rating the poses: the Warden's sword-stuck pose "facing the wrong way")
P = {n: im.transpose(Image.FLIP_LEFT_RIGHT) if n in spec.get('flip', []) else im for n, im in P.items()}
def feet(im):
    w, h = im.size; xs = [x for y in range(max(0, h - 6), h) for x in range(w) if im.getpixel((x, y))[3]]
    return sorted(xs)[len(xs) // 2] if xs else w // 2
F = {n: feet(im) for n, im in P.items()}
half = max(max(F[n], P[n].width - F[n]) for n in names) + 1
CW, CH = 2 * half, max(im.height for im in P.values()) + 1
strip = Image.new('RGBA', (CW * len(names), CH), (0, 0, 0, 0))
for i, n in enumerate(names): strip.paste(P[n], (i * CW + half - F[n], CH - P[n].height), P[n])
strip.save(out)
cell = {n: i for i, n in enumerate(names)}
T = dict(spec['trail']); T['pivot'] = [half, CH - T.pop('shoulder')]
fr = {'sheet': f"assets/foes/arena/{spec['foe']}.png", 'size': [CW, CH], 'faces': 'right'}
for k, v in spec['old'].items(): fr[k] = [cell[p] for p, _ in spec['seq'][v]] if isinstance(v, str) else [cell[p] for p in v]
fr['seq'] = {k: [[cell[p], ms] for p, ms in steps] for k, steps in spec['seq'].items()}
fr['loop'] = spec['loop']; fr['contact'] = spec['contact']; fr['trail'] = T
print(json.dumps(fr))
if '--write' in sys.argv:
    p = sys.argv[sys.argv.index('--write') + 1]; L = open(p).read().split('\n')
    i = next(n for n, l in enumerate(L) if l.strip() == f'"sheet": "assets/foes/arena/{spec["foe"]}.png",') - 1
    assert L[i].strip() == '"frames": {'
    depth = 0
    for j in range(i, len(L)):
        depth += L[j].count('{') - L[j].count('}')
        if depth == 0: break
    ind = len(L[i]) - len(L[i].lstrip()); body = json.dumps(fr, indent=1).split('\n')
    new = [' ' * ind + '"frames": ' + body[0]] + [' ' * ind + l for l in body[1:]]
    if L[j].rstrip().endswith(','): new[-1] += ','
    L[i:j + 1] = new; open(p, 'w').write('\n'.join(L)); json.load(open(p))
print(len(names), 'poses, cell', CW, 'x', CH, file=sys.stderr)
