"""make_sfx_arena.py OUT_DIR: the arena's eleven sounds (design action-battle, addendum D, approved 7 Dec), synthesized from noise and
sine/square waves like make_sfx.py (no samples). Seeded, so a rerun makes the same files. Writes OUT_DIR/arena-<id>.ogg (Vorbis, mono,
22050 Hz): alert (a fight is coming), swing, foe (its lunge), dice, hit, miss, crit, drink, win, blip (a reward), lose."""
import os, sys
import numpy as np, soundfile as sf
SR = 22050; rng = np.random.default_rng(11); OUT = sys.argv[1]
T = lambda s: np.arange(int(SR * s)) / SR
def lp(x, a):
    y = np.empty_like(x); acc = 0.0
    for i, v in enumerate(x): acc += a * (v - acc); y[i] = acc
    return y
def env(t, att, dec): return np.minimum(t / max(att, 1e-4), 1) * np.exp(-t / dec)
def norm(x, p=0.8): return x * (p / (np.max(np.abs(x)) + 1e-9))
def fade(x, ms=8):
    n = int(SR * ms / 1000); x = x.copy(); x[-n:] *= np.linspace(1, 0, n); return x
def sq(f, t): return np.sign(np.sin(2 * np.pi * f * t))
def sweep_noise(dur, f0, f1, dec):          # a whoosh: noise through a moving one-pole band
    t = T(dur); n = rng.standard_normal(len(t)); a = np.linspace(f0, f1, len(t))
    y = np.empty_like(n); acc = acc2 = 0.0
    for i, v in enumerate(n): acc += a[i] * (v - acc); acc2 += a[i] * 0.6 * (acc - acc2); y[i] = acc - acc2
    return y * env(t, dur * 0.35, dec)
def swing(): return fade(norm(sweep_noise(0.26, 0.08, 0.45, 0.09), 0.6))
def foe(): return fade(norm(sweep_noise(0.32, 0.04, 0.22, 0.12) + 0.4 * lp(rng.standard_normal(len(T(0.32))), 0.02) * env(T(0.32), 0.05, 0.1), 0.65))
def hit():
    t = T(0.22); thud = np.sin(2 * np.pi * (140 - 260 * t) * t) * env(t, 0.002, 0.06)
    crunch = lp(rng.standard_normal(len(t)), 0.5) * env(t, 0.001, 0.025)
    return fade(norm(thud + 0.7 * crunch, 0.85))
def miss():
    t = T(0.2); return fade(norm(sweep_noise(0.2, 0.3, 0.7, 0.04) * 0.6 + 0.0 * t, 0.45))
def crit():
    t = T(0.6); h = np.zeros(len(t)); hh = hit(); h[:len(hh)] = hh
    ring = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t / d) for f, a, d in ((1320, 0.5, 0.25), (1980, 0.3, 0.18), (2640, 0.2, 0.12)))
    return fade(norm(h + 0.5 * ring * env(t, 0.003, 0.4), 0.85))
def dice():
    t = T(0.42); x = np.zeros(len(t))
    for k, at in enumerate((0.0, 0.07, 0.13, 0.2, 0.25, 0.3, 0.34)):
        i = int(at * SR); n = int(0.018 * SR); c = lp(rng.standard_normal(n), 0.7) * np.exp(-np.arange(n) / (0.004 * SR)); x[i:i + n] += c * (1 - k * 0.09)
    return fade(norm(x, 0.6))
def drink():
    t = T(0.55); x = np.zeros(len(t))
    for at, f in ((0.0, 260), (0.17, 220), (0.34, 240)):
        i = int(at * SR); tt = T(0.14); x[i:i + len(tt)] += np.sin(2 * np.pi * (f + 900 * tt) * tt) * env(tt, 0.005, 0.04)
    return fade(norm(x, 0.55))
def notes(seq, wave=sq, vol=0.35):
    out = []
    for f, d in seq:
        t = T(d); s = (wave(f, t) * 0.6 + np.sin(2 * np.pi * f * t) * 0.4) * env(t, 0.004, d * 0.6) if f else np.zeros(len(t)); out.append(s)
    return fade(norm(np.concatenate(out), vol * 2))
def win(): return notes([(523, .09), (659, .09), (784, .09), (1047, .35), (0, .05), (988, .09), (1047, .45)])
def lose(): return notes([(392, .22), (330, .22), (262, .5)], vol=0.3)
def blip(): return notes([(880, .05), (1320, .08)], vol=0.25)        # a gain pop-up
os.makedirs(OUT, exist_ok=True)
for name in ['swing', 'foe', 'hit', 'miss', 'crit', 'dice', 'drink', 'win', 'lose', 'blip']:
    x = globals()[name](); sf.write(f'{OUT}/arena-{name}.ogg', x.astype(np.float32), SR, format='OGG', subtype='VORBIS'); print(name, round(len(x) / SR, 2), 's')
def alert():   # the fight is coming: a quick rising run over a low pulse, then a hit
    run = notes([(330, .05), (440, .05), (554, .05), (659, .05), (880, .05), (659, .05), (880, .05), (1109, .22)], vol=0.3)
    t = T(len(run) / SR); pulse = np.sin(2 * np.pi * 70 * t) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 8 * t))) * env(t, 0.01, 0.4) * 0.5
    h = np.zeros(len(t)); hh = hit(); h[-len(hh):] = hh * 0.8
    return fade(norm(run + pulse + h, 0.8))
x = alert(); sf.write(f'{OUT}/arena-alert.ogg', x.astype(np.float32), SR, format='OGG', subtype='VORBIS'); print('alert', round(len(x) / SR, 2))
