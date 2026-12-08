# Mock-up only (no engine). Rowan and each foe trade blows: Rowan steps in and swings (wind-up, slash), the foe recoils;
# the foe winds up under the "!" and strikes with its own lunge; Rowan is hit, or rolls clear (every other foe); then it walks back.
import math, glob, sys
from PIL import Image, ImageDraw
CK = '/home/moralec/Work/CinderKing/cinderking/assets/'
FEET = 212
def load(fid, flip): return [(lambda im: im.transpose(Image.FLIP_LEFT_RIGHT) if flip else im)(Image.open(p).convert('RGBA')) for p in sorted(glob.glob(f'{fid}/px-*.png'))]
RA, RB = load('rowan-a', False), load('rowan-b', False)
R = dict(walk=RA[0:4], wind=RA[4], slash=RA[5], hurt=RA[6], roll=RB[0:3], drink=RB[3], ready=RB[4])
def put(im, img, cx, feet, hidden=False):
    if hidden: return
    big = img.resize((img.width * 2, img.height * 2), Image.NEAREST); im.alpha_composite(big, (round(cx - big.width / 2), round(feet - big.height)))
FOES = [('wolf', 'Wolf: leaps', 'forest', 60, 26, 8, 3, 0), ('rat', 'Rat: darts', 'cellar', 44, 0, 4, 4, 0),
 ('giant-rat', 'Giant rat: darts', 'cellar', 56, 0, 4, 4, 0), ('risen', 'Risen: lurches', 'graveyard', 34, 0, 12, 1.5, 0),
 ('stray-dog', 'Stray dog: leaps', 'town', 56, 18, 7, 3, 0), ('fox', 'Fox: pounces', 'forest', 62, 34, 9, 3.5, 0),
 ('giant-wolf-spider', 'Giant wolf spider: pounces', 'forest', 52, 20, 6, 2.5, 0), ('stirge', 'Stirge: dives', 'forest', 64, -22, 7, 3, 34),
 ('thornreach-dead', 'Thornreach dead: swipes', 'graveyard', 30, 0, 6, 2, 0), ('choir-acolyte', 'Choir acolyte: book blow', 'crypt', 30, 0, 8, 1.5, 0),
 ('ash-shade', 'Ash shade: surges', 'crypt', 50, 0, 6, 2, 10), ('gate-warden', 'Gate warden: chops', 'crypt', 24, 0, 10, 1.2, 0),
 ('gravecaller', 'Gravecaller: green blast', 'crypt', 18, 0, 8, 1.5, 0)]
pick = sys.argv[2].split(',') if len(sys.argv) > 2 else None
out = []
for n, (fid, label, back, dist, arc, ticks, speed, fly) in enumerate(FOES):
    if pick and fid not in pick: continue
    bg = Image.open(CK + f'arenas/{back}.png').convert('RGBA')
    F = load(fid, True); fwalk, fwind, fhit, frec = F[0:4], F[4], F[5], F[6]
    st = dict(rx=90.0, rimg=R['ready'], rhide=False, fx=300.0, fimg=fwalk[0], flift=0.0, fhide=False, bang=False)
    def frame(**k):
        st.update(k); im = bg.copy(); d = ImageDraw.Draw(im)
        put(im, st['rimg'], st['rx'], FEET, st['rhide']); put(im, st['fimg'], st['fx'], FEET - fly - st['flift'], st['fhide'])
        if st['bang']: d.text((st['fx'] - 2, FEET - fly - st['fimg'].height * 2 - 12), '!', fill=(232, 48, 32))
        d.rectangle((4, 4, 8 + 6 * len(label), 18), fill=(20, 24, 20)); d.text((8, 6), label, fill=(240, 240, 220)); out.append(im)
    bob = lambda t: 2 * math.sin(t / 3) if fly else 0
    near = 90 + 70 + (fwalk[0].width + 18) // 2 * 2 // 2 + 20     # stops a little more than a sword's reach away
    t = 0
    while st['fx'] > near: frame(fx=st['fx'] - speed, fimg=fwalk[(t // 4) % 4], flift=bob(t)); t += 1
    for i in range(8): frame(fimg=fwalk[0])
    # Rowan steps in and swings: the picture slides forward and straight back (the lunge), the foe recoils and blinks
    for i in range(12): frame(rx=st['rx'] + 1.5, rimg=R['walk'][(i // 3) % 4])
    for i in range(6): frame(rimg=R['wind'])
    for i in range(8):
        k = math.sin(math.pi * i / 7); frame(rimg=R['slash'], rx=108 + 16 * k, fimg=frec if i > 2 else fwalk[0], fhide=(i > 2 and i % 4 < 2))
    for i in range(8): frame(rimg=R['ready'], fimg=frec, fhide=(i % 4 < 2), fx=st['fx'] + 1)
    for i in range(12): frame(rx=st['rx'] - 1.5, rimg=R['walk'][(i // 3) % 4], fimg=fwalk[0], fhide=False)
    frame(rimg=R['ready'])
    # the foe winds up and strikes with its own lunge
    x0 = st['fx']; dodge = n % 2 == 1
    for i in range(15): frame(fimg=fwind, fx=x0 + (2 if i % 6 < 3 else 0), bang=True)
    frame(bang=False)
    for i in range(ticks + 1):
        k = math.sin(math.pi * i / ticks / 2)
        roll = dict(rimg=R['roll'][min(2, i * 3 // (ticks + 1))], rx=90 - 30 * k) if dodge else {}
        frame(fimg=fhit, fx=x0 - dist * k, flift=arc * math.sin(math.pi * k) if arc > 0 else arc * k, **roll)
    for i in range(10):
        if dodge: frame(rimg=R['roll'][2] if i < 4 else R['ready'])
        else: frame(rimg=R['hurt'], rhide=(i % 4 < 2), rx=90 - min(i, 4))
    frame(rhide=False, rimg=R['ready'])
    for i in range(8):
        k = 1 - i / 7; frame(fimg=frec, fx=x0 - dist * k, flift=(arc * 0.4 * math.sin(math.pi * k)) if arc > 0 else arc * k)
    for i in range(18):
        rk = {} if not dodge else dict(rx=60 + 30 * min(1, i / 12), rimg=R['walk'][(i // 3) % 4] if i < 12 else R['ready'])
        if not dodge: rk = dict(rx=86 + 4 * min(1, i / 6))
        frame(fimg=fwalk[(i // 4) % 4], fx=x0 + i * speed * 0.6, flift=bob(i), **rk)
    if fid == 'gravecaller':
        for i in range(30): frame(rimg=R['drink'])
    for i in range(10): frame(rimg=R['ready'], fimg=fwalk[0])
big = [f.convert('RGB').resize((640, 480), Image.NEAREST) for f in out[::2]]
big[0].save(sys.argv[1], save_all=True, append_images=big[1:], duration=66, loop=0)
for i in (40, 60, 75, 95): big[i].save(sys.argv[1].replace('.gif', f'-{i}.png'))
print(sys.argv[1], len(big), 'frames')
