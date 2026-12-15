# Fight step 2, poses from puppets (the author, 15 Dec: "Why don't we use a 3D model of the character to do the poses? even if it's
# super vector simple"; "once we have a human and an animal puppet it is pretty easy to extend"). Dead Cells' way, simply: a jointed
# puppet seen from the side (near and far limbs at two depths), a few key poses per action, the frames in between computed, so the
# feet alternate, the weapon never leaves the hands and every in-between exists. The frames are pose guides for the painted art.
# No 3D library (as art/library/paintings/model_waystation.py): numpy-free forward kinematics, two-bone IK for the arms, PIL drawing.
# Run: python3 tools/arena/puppet.py <foe> <out dir>   -> <out>/<foe>-<action>.gif, -strip.png, and frames/<action>-NN.png
import math, os, sys
from PIL import Image, ImageDraw

# ---------- the biped: lengths in metres, angles in radians ----------
# legs: angle from straight down, + forward (towards +x, the way it faces); knee: bend, + folds the shin back
# torso: lean from upright, + forward; head: tilt, + forward
# the weapon: its grip point (relative to the near shoulder) and its angle (0 = pointing forward, + turns up/back); both hands on it
BIPED = dict(thigh=0.46, shin=0.46, foot=0.2, torso=0.62, neck=0.08, head=0.26, upper=0.33, fore=0.31, hip_w=0.08, sh_w=0.1)

def lerp(a, b, t): return a + (b - a) * t
def ease(t): return t * t * (3 - 2 * t)
def rot(v, a): return (v[0] * math.cos(a) - v[1] * math.sin(a), v[0] * math.sin(a) + v[1] * math.cos(a))
def add(a, b): return (a[0] + b[0], a[1] + b[1])
def down(angle, L): return (L * math.sin(angle), -L * math.cos(angle))   # a limb hanging at `angle` from straight down

def ik(s, t, a, b, bend=1):
    """Two-bone IK: shoulder s, target t, bones a and b; bend +1 puts the elbow below and behind the line. Returns (elbow, hand)."""
    dx, dy = t[0] - s[0], t[1] - s[1]; d = max(1e-6, math.hypot(dx, dy))
    if d > a + b - 1e-4: k = (a + b - 1e-4) / d; t = (s[0] + dx * k, s[1] + dy * k); dx, dy = t[0] - s[0], t[1] - s[1]; d = a + b - 1e-4
    cosA = max(-1, min(1, (a * a + d * d - b * b) / (2 * a * d))); A = math.acos(cosA); base = math.atan2(dy, dx)
    ang = base - bend * A
    return (s[0] + a * math.cos(ang), s[1] + a * math.sin(ang)), t

def pose_biped(p, B=BIPED):
    """Joints of a pose p (a dict of the knobs below); the pelvis at (0, 0); the ground found after."""
    J = {}
    pel = (p.get('x', 0), p.get('y', 0)); J['pelvis'] = pel
    lean = p.get('lean', 0)
    J['chest'] = add(pel, rot((0, B['torso']), -lean))
    J['neck'] = add(J['chest'], rot((0, B['neck']), -lean - p.get('head', 0) * 0.3))
    J['head'] = add(J['neck'], rot((0, B['head'] * 0.55), -lean - p.get('head', 0)))
    for side in ('n', 'f'):   # near, far
        hip = add(pel, (B['hip_w'] * (0.3 if side == 'n' else -0.3), 0))
        a = p.get('hip' + side, 0); knee = add(hip, down(a, B['thigh']))
        b = a - p.get('knee' + side, 0); ank = add(knee, down(b, B['shin']))
        fa = p.get('foot' + side, 0); toe = add(ank, (B['foot'] * math.cos(fa), B['foot'] * math.sin(fa)))
        heel = add(ank, (-0.05 * math.cos(fa), -0.05 * math.sin(fa)))
        J['hip' + side], J['knee' + side], J['ank' + side], J['toe' + side], J['heel' + side] = hip, knee, ank, toe, heel
    sh = add(J['chest'], rot((0, -0.06), -lean))
    J['shn'], J['shf'] = add(sh, (0.03, 0)), add(sh, (-0.05, 0.02))
    # the weapon: grip centre relative to the near shoulder, its angle; the near hand nearer the guard, the far hand nearer the pommel
    g = add(J['shn'], (p.get('gx', 0.3), p.get('gy', -0.35))); w = p.get('w', 0.6); d = (math.cos(w), math.sin(w))
    hn, hf = add(g, (d[0] * 0.06, d[1] * 0.06)), add(g, (-d[0] * 0.08, -d[1] * 0.08))
    J['elbn'], J['handn'] = ik(J['shn'], hn, B['upper'], B['fore'], p.get('bendn', 1))
    J['elbf'], J['handf'] = ik(J['shf'], hf, B['upper'], B['fore'], p.get('bendf', 1))
    J['pommel'] = add(g, (-d[0] * 0.17, -d[1] * 0.17)); J['guard'] = add(g, (d[0] * 0.13, d[1] * 0.13))
    J['tip'] = add(J['guard'], (d[0] * p.get('blade', 1.05), d[1] * p.get('blade', 1.05)))
    J['wdir'] = d
    return J

def grounded(J, p):
    """Shift the whole body up or down so its lowest foot point sits on the ground (y = 0), unless the pose says airborne."""
    low = min(J[k][1] for k in ('toen', 'heeln', 'ankn', 'toef', 'heelf', 'ankf'))
    dy = -low + p.get('lift', 0)
    return {k: (v if k == 'wdir' else (v[0], v[1] + dy)) for k, v in J.items()}

# ---------- the actions: key poses, frames between ----------
READY = dict(lean=0.05, hipn=0.32, kneen=0.25, footn=0.0, hipf=-0.28, kneef=0.15, footf=0.0, gx=0.28, gy=-0.42, w=0.75)

def k(**kw): d = dict(READY); d.update(kw); return d

WARDEN = {
 # breathing: the chest and the blade rise and settle
 'stance': (8, True, [k(), k(lean=0.03, gy=-0.39, w=0.79, kneen=0.22, kneef=0.13), k()]),
 # a walk cycle: contact, down, passing, up, for each leg in turn (the sword held as in READY)
 'walk': (8, True, [
     k(hipn=0.42, kneen=0.05, footn=0.25, hipf=-0.38, kneef=0.1, footf=-0.25, lean=0.08),
     k(hipn=0.25, kneen=0.3, footn=0.0, hipf=-0.2, kneef=0.5, footf=-0.4, lean=0.1),
     k(hipn=0.0, kneen=0.1, footn=0.0, hipf=0.1, kneef=0.9, footf=-0.6, lean=0.1),
     k(hipn=-0.2, kneen=0.05, footn=0.0, hipf=0.32, kneef=0.4, footf=0.1, lean=0.08),
     k(hipn=-0.38, kneen=0.1, footn=-0.25, hipf=0.42, kneef=0.05, footf=0.25, lean=0.08),
     k(hipn=-0.2, kneen=0.5, footn=-0.4, hipf=0.25, kneef=0.3, footf=0.0, lean=0.1),
     k(hipn=0.1, kneen=0.9, footn=-0.6, hipf=0.0, kneef=0.1, footf=0.0, lean=0.1),
     k(hipn=0.32, kneen=0.4, footn=0.1, hipf=-0.2, kneef=0.05, footf=0.0, lean=0.08)]),
 # the sword brought upright before the body, feet set wide
 'guard': (6, False, [k(), k(gx=0.22, gy=-0.3, w=1.2), k(gx=0.18, gy=-0.25, w=1.57, hipn=0.38, hipf=-0.36, kneen=0.3, kneef=0.25, lean=0.0)]),
 # the sword lifted over the right shoulder to high overhead, the body coiling back
 'windup': (6, False, [k(), k(gx=0.1, gy=0.05, w=1.6, lean=-0.02), k(gx=-0.05, gy=0.32, w=2.75, lean=-0.12, hipn=0.36, hipf=-0.32, kneef=0.3)]),
 # the overhead chop: high, forward at the shoulder, low in front, the tip at the ground; the body leaning into it
 'strike': (6, False, [k(gx=-0.05, gy=0.32, w=2.75, lean=-0.12, hipf=-0.32, kneef=0.3),
     k(gx=0.2, gy=0.25, w=1.6, lean=0.1, hipn=0.5, kneen=0.5),
     k(gx=0.4, gy=-0.05, w=0.3, lean=0.3, hipn=0.6, kneen=0.75, hipf=-0.45, kneef=0.2),
     k(gx=0.42, gy=-0.4, w=-0.55, lean=0.42, hipn=0.62, kneen=0.85, hipf=-0.5, kneef=0.2)]),
 # spent: the point bitten into the ground, bent over the hilt; tugging; free; lifted; ready
 'spent': (10, False, [k(gx=0.42, gy=-0.5, w=-1.0, lean=0.5, hipn=0.6, kneen=0.85, hipf=-0.5, kneef=0.2),
     k(gx=0.38, gy=-0.5, w=-1.05, lean=0.45, hipn=0.55, kneen=0.8, hipf=-0.45, kneef=0.25),
     k(gx=0.32, gy=-0.45, w=-1.0, lean=0.2, hipn=0.5, kneen=0.6, hipf=-0.4, kneef=0.3),
     k(gx=0.32, gy=-0.4, w=-0.6, lean=0.12),
     k()]),
 # hurt: rocked back on the heels, the helm tipped up, the sword still gripped; then steady again
 'hurt': (6, False, [k(), k(lean=-0.45, head=-0.45, gx=0.12, gy=-0.2, w=1.15, hipn=0.55, kneen=0.05, footn=0.3, hipf=-0.05, kneef=0.5), k(lean=-0.15, head=-0.1), k()]),
}

def frames_of(keys, n, loop):
    """n frames through the keys, eased between each pair; a loop ends just before its first key again."""
    seq = keys + ([keys[0]] if loop else [])
    spans = len(seq) - 1; out = []
    for i in range(n):
        t = i / n * spans if loop else i / max(1, n - 1) * spans
        j = min(spans - 1, int(t)); u = t - j
        out.append({kk: lerp(seq[j].get(kk, 0), seq[j + 1].get(kk, 0), ease(u) if not loop else u) for kk in set(seq[j]) | set(seq[j + 1])})
    return out

# ---------- drawing: side view, far side darker; a horned helm, a cloak, plate; the greatsword ----------
INK = dict(far=(92, 86, 96), near=(150, 142, 152), body=(122, 116, 126), cloak=(70, 70, 92), blade=(196, 200, 206), hilt=(70, 56, 44),
           line=(28, 24, 30), ground=(110, 150, 80), bg=(214, 226, 232))

def draw_frame(J, size=(520, 470), scale=125, foot_y=440, cx=220, label=None):
    im = Image.new('RGB', size, INK['bg']); d = ImageDraw.Draw(im)
    P = lambda q: (cx + q[0] * scale, foot_y - q[1] * scale)
    d.rectangle([0, foot_y, size[0], size[1]], fill=INK['ground'])
    def limb(a, b, w, ink):
        A, Bp = P(a), P(b); d.line([A, Bp], fill=INK['line'], width=w + 4)
        for q in (A, Bp): d.ellipse([q[0] - (w + 4) / 2, q[1] - (w + 4) / 2, q[0] + (w + 4) / 2, q[1] + (w + 4) / 2], fill=INK['line'])
        d.line([A, Bp], fill=ink, width=w)
        for q in (A, Bp): d.ellipse([q[0] - w / 2, q[1] - w / 2, q[0] + w / 2, q[1] + w / 2], fill=ink)
    def leg(s, ink):
        limb(J['hip' + s], J['knee' + s], 28, ink); limb(J['knee' + s], J['ank' + s], 24, ink); limb(J['heel' + s], J['toe' + s], 16, ink)
    def arm(s, ink):
        limb(J['sh' + s], J['elb' + s], 20, ink); limb(J['elb' + s], J['hand' + s], 18, ink)
    # the cloak: from the shoulders down behind the body, swinging with the lean
    back = (-0.32 - 0.25 * max(0, J['chest'][0] - J['pelvis'][0]), 0)
    cl = [P(add(J['shf'], (-0.02, 0.02))), P(add(J['chest'], (-0.12, -0.05))), P(add(J['pelvis'], (back[0], -0.45))), P(add(J['pelvis'], (back[0] * 0.4, -0.55))), P(add(J['pelvis'], (-0.05, -0.1)))]
    d.polygon(cl, fill=INK['cloak'], outline=INK['line'])
    arm('f', INK['far']); leg('f', INK['far'])
    limb(J['pelvis'], J['chest'], 56, INK['body'])                 # the torso (a breastplate), wide: a suit of plate
    # the plated skirt (tassets) over the hips
    pv = P(J['pelvis']); d.polygon([(pv[0] - 26, pv[1] - 6), (pv[0] + 26, pv[1] - 6), (pv[0] + 30, pv[1] + 26), (pv[0] - 30, pv[1] + 26)], fill=INK['body'], outline=INK['line'])
    leg('n', INK['near'])
    # the helm with its two horns
    hc = P(J['head']); r = 0.17 * scale
    d.ellipse([hc[0] - r, hc[1] - r, hc[0] + r, hc[1] + r], fill=INK['body'], outline=INK['line'], width=3)
    for sx in (-1, 1):
        d.line([(hc[0] + sx * r * 0.7, hc[1] - r * 0.5), (hc[0] + sx * r * 1.3, hc[1] - r * 1.4)], fill=INK['line'], width=7)
        d.line([(hc[0] + sx * r * 0.7, hc[1] - r * 0.5), (hc[0] + sx * r * 1.3, hc[1] - r * 1.4)], fill=(210, 200, 180), width=3)
    d.line([(hc[0] + r * 0.1, hc[1] - r * 0.1), (hc[0] + r * 0.95, hc[1] - r * 0.1)], fill=INK['line'], width=4)   # the visor slit
    # the greatsword: blade, crossguard, hilt and pommel; between the arms (far arm behind, near arm over the hilt)
    limb(J['guard'], J['tip'], 9, INK['blade'])
    gd = J['wdir']; perp = (-gd[1] * 0.12, gd[0] * 0.12)
    limb(add(J['guard'], perp), add(J['guard'], (-perp[0], -perp[1])), 6, INK['hilt'])
    limb(J['pommel'], J['guard'], 7, INK['hilt'])
    # the near pauldron over the shoulder, then the near arm
    sp = P(J['shn']); r2 = 0.12 * scale
    d.ellipse([sp[0] - r2, sp[1] - r2 * 0.8, sp[0] + r2, sp[1] + r2 * 0.8], fill=INK['near'], outline=INK['line'], width=3)
    arm('n', INK['near'])
    if label: d.text((8, 8), label, fill=INK['line'])
    return im

def render(foe, out):
    acts = {'gate-warden': WARDEN}[foe]
    os.makedirs(f'{out}/frames', exist_ok=True); meta = {}
    for name, (n, loop, keys) in acts.items():
        ims = []; boxes = []
        for i, p in enumerate(frames_of(keys, n, loop)):
            J = grounded(pose_biped(p), p); im = draw_frame(J); im.save(f'{out}/frames/{name}-{i:02d}.png'); ims.append(im)
            # the frame's height in metres, the ground to its highest point (the helm's horns or the sword), for sizing the painting
            top = max(max(v[1] for kk, v in J.items() if kk != 'wdir'), J['head'][1] + 0.17 * 1.4)
            boxes.append(round(top, 3))
        meta[name] = boxes
        small = [x.resize((x.width // 2, x.height // 2), Image.LANCZOS) for x in ims]
        small[0].save(f'{out}/{foe}-{name}.gif', save_all=True, append_images=small[1:], duration=110, loop=0)
        strip = Image.new('RGB', (sum(x.width for x in small), small[0].height), 'white'); xo = 0
        for x in small: strip.paste(x, (xo, 0)); xo += x.width
        strip.save(f'{out}/{foe}-{name}-strip.png')
        print(name, n, 'frames')
    import json; json.dump(meta, open(f'{out}/{foe}-heights.json', 'w'))

if __name__ == '__main__':
    render(sys.argv[1], sys.argv[2])
