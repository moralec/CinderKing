# Fight step 2 (the author, 15 Dec: "Should we do all? Go ahead"): the timed sequences for every foe drawn with the nine-pose strip
# (walk 0-3, tell 4, strike 5, hurt 6, guard 7, spent 8), from those poses alone: no new pictures. The Gate Warden's own 25-pose
# sequences come from seqstrip.py and seq/gate-warden.json; this is the same idea with the poses each other foe already has.
#
# The arc of its blow is placed from its strike pose: the front-most drawn pixel (a mouth, a claw, a hand) is where the arc meets
# Rowan (contact); the pivot sits behind it by the arc's radius. A bite is a short arc low and forward; a reach (an arm, a
# shade's sweep) starts higher.
#
# Run: uv run --with pillow python seq9.py <battle.json> <foes' arena pictures dir>   -> writes moves.<foe>.frames' seq, loop,
#   contact and trail in battle.json, in the file's own style (one value a line)
import json, math, sys
from PIL import Image

battle, pics = sys.argv[1], sys.argv[2]   # --again: write over sequences already there
REACH = {'risen', 'thornreach-dead', 'choir-acolyte', 'gravecaller', 'ash-shade'}   # an arm or a sweep, not a bite

SEQ = {
    # standing: its first walk pose, held (a held pose breathes, arena.js seqFrame); walking: its four walk poses round
    'stance': [[0, 400]],
    'forward': [[0, 120], [1, 120], [2, 120], [3, 120]],
    'back': [[3, 150], [2, 150], [1, 150], [0, 150]],
    'guard': [[7, 900]],
    'blocked': [[7, 400]],
    'feint': [[4, 150], [0, 300]],
    'windup': [[4, 600]],                      # the tell, held (it trembles while held)
    'hit': [[4, 120], [5, 100], [3, 100], [2, 100], [1, 100], [0, 100]],   # 16 Dec review: walks home, not gliding in its leap
    'miss': [[4, 120], [5, 100], [8, 300]],
    'again': [[5, 120], [4, 200], [5, 300]],   # a second blow: back to the tell, in again
    'spent': [[8, 900]],                       # the opening, held
    'hurt': [[6, 250], [0, 250]],
    'fall': [[6, 2000]],
}


# a foe's own poses in place of the template's, by moment (none now: the rat's guard and the wolf's opening, rated bad on 16 Dec,
# were repainted in their cells instead, art/arenas/frames/painted)
FIX = {
    # 16 Dec review: its steps 2-3 thrust an arm out (it punched as it walked); it walks on 0-1, whose arms hang
    'thornreach-dead': {'forward': [[0, 170], [1, 170]], 'back': [[1, 190], [0, 190]]},
}


def tip(sheet, w, h):
    """The strike pose's front-most drawn pixel (cell 5, facing right): its x and the middle of its drawn rows there."""
    im = Image.open(sheet).convert('RGBA').crop((5 * w, 0, 6 * w, h))
    px = im.load()
    cols = [x for x in range(w) if any(px[x, y][3] > 40 for y in range(h))]
    x = max(cols)
    rows = [y for y in range(h) for xx in range(max(0, x - 2), x + 1) if px[xx, y][3] > 40]
    return x, sum(rows) / len(rows)


def trail(foe, sheet, w, h):
    x, y = tip(sheet, w, h)
    reach = foe in REACH
    contact = 20 if reach else 15
    r = max(7, round((0.32 if reach else 0.26) * max(w, h)))
    q = math.radians(contact)
    pivot = [round(x - r * math.cos(q)), round(y - r * math.sin(q))]
    return {'from': -100 if reach else -55, 'contact': contact, 'to': contact + 30, 'over': contact + 40, 'r': r,
            'width': max(2, round(6 * h / 54)), 'taper': 1.4, 'base': 0, 'pivot': pivot}


L = open(battle).read().split('\n')
B = json.load(open(battle))
done = []
for foe, m in B['moves'].items():
    F = m.get('frames') if isinstance(m, dict) else None
    if not F or (F.get('seq') and '--again' not in sys.argv) or F.get('walk') != [0, 1, 2, 3] or F.get('spent') != [8]:
        continue
    w, h = F['size']
    seq = json.loads(json.dumps(SEQ))
    for k, steps in FIX.get(foe, {}).items():
        seq[k] = steps
    add = {'seq': seq, 'loop': ['forward', 'back'], 'contact': {'hit': 1, 'miss': 1, 'again': 2},
           'trail': trail(foe, pics + '/' + F['sheet'].split('/')[-1], w, h)}
    # its frames block: after the line '"<foe>": {' in moves, the first '"frames": {', to its closing brace
    i = next(n for n, l in enumerate(L) if l.strip() == f'"{foe}": {{' and len(l) - len(l.lstrip()) == 2)
    i = next(n for n in range(i, len(L)) if L[n].strip() == '"frames": {')
    depth = 0
    for j in range(i, len(L)):
        depth += L[j].count('{') - L[j].count('}')
        if depth == 0:
            break
    ind = len(L[i]) - len(L[i].lstrip())
    body = json.dumps({**F, **add}, indent=1).split('\n')
    new = [' ' * ind + '"frames": ' + body[0]] + [' ' * ind + l for l in body[1:]]
    if L[j].rstrip().endswith(','):
        new[-1] += ','
    L[i:j + 1] = new
    done.append((foe, add['trail']['r'], add['trail']['pivot']))
open(battle, 'w').write('\n'.join(L))
json.load(open(battle))
for d in done:
    print(*d)
