"""make_set_a.py: Set A "Minstrel" for the listening page. The same eleven arena sounds as tools/sfx/make_sfx_arena.py, but with
medieval timbres in place of square waves: plucked strings (Karplus-Strong lute and harp) for alert, blip, win and lose; a frame drum
(tabor) for hit and crit; cloth-and-air whooshes for swing, foe and miss; wooden dice clicks; a cork and two gulps for the potion.
Seeded, so a rerun makes the same files. Writes sfx/a/arena-<id>.ogg (Vorbis, mono, 22050 Hz) beside this script."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from sfxlib import SR, T, env, fade, bp, lp, hp, reson, tv_bp, place, write, HERE
rng = np.random.default_rng(1597)                     # the year of Dowland's First Booke
OUT = os.path.join(HERE, 'sfx', 'a')
NOTE = {n: 440 * 2 ** ((i - 9) / 12) for i, n in enumerate(['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'])}
def hz(name):                                          # 'D4' -> Hz
    return NOTE[name[:-1]] * 2 ** (int(name[-1]) - 4)

def pluck(f, dur, bright=0.5, decay=0.996, harp=False):
    """Karplus-Strong string: a noise burst in a delay line with a two-point average. Lute: softer pluck, a wooden body; harp: brighter, longer."""
    n = len(T(dur)); N = max(2, int(round(SR / f - 0.5)))
    burst = rng.uniform(-1, 1, N); burst = lp(burst, 1500 + 6000 * bright, 1) if not harp else burst
    burst -= burst.mean(); buf = burst.copy(); y = np.zeros(n); k = 0
    for i in range(n):
        v = buf[k]; nxt = buf[(k + 1) % N]; buf[k] = decay * 0.5 * (v + nxt); y[i] = v; k = (k + 1) % N
    if harp: y = y + 0.15 * reson(y, f * 2, 30)
    else:    y = 0.6 * y + 0.25 * reson(y, 110, 4) + 0.2 * reson(y, 245, 6) + 0.15 * reson(y, 470, 8)   # lute body
    y = hp(y, 60) * env(T(dur), 0.0015, dur * 0.55)
    return y
def strum(notes, dur, gap=0.014, **kw):
    x = np.zeros(len(T(dur + gap * len(notes))))
    for i, nm in enumerate(notes): place(x, pluck(hz(nm), dur, **kw) * (0.8 + 0.2 * (i == 0)), i * gap)
    return x
def run(seq, **kw):
    """(note or None, seconds) in a row, each note let ring a little past its slot."""
    tot = sum(d for _, d in seq) + 0.6; x = np.zeros(len(T(tot))); at = 0
    for nm, d in seq:
        if nm: place(x, pluck(hz(nm), d + 0.5, **kw), at)
        at += d
    return x[:int(SR * (at + 0.45))]

def drum(dur=0.28, f0=120, f1=72, skin=0.6, size=1.0):
    """Frame drum / tabor: a falling membrane tone, two inharmonic modes, and a slap of skin noise."""
    t = T(dur); ph = 2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-t / 0.03)) / SR
    body = np.sin(ph) * env(t, 0.001, 0.09 * size) + 0.35 * np.sin(1.59 * ph) * env(t, 0.001, 0.04) + 0.2 * np.sin(2.14 * ph) * env(t, 0.001, 0.025)
    slap = bp(rng.standard_normal(len(t)), 300, 2200) * env(t, 0.0005, 0.012)
    return body + skin * slap
def jingles(dur=0.35):
    """Tambourine zils: bright, shimmering metal bursts."""
    t = T(dur); x = np.zeros(len(t))
    for k in range(5):
        b = bp(rng.standard_normal(len(t)), 5500, 9500) * env(t, 0.001, 0.05 + 0.03 * k)
        place(x, b * (1 - 0.15 * k), 0.008 * k)
    return x[:len(t)]
def whoosh(dur, f0, f1, q=1.4, flutter=0.0, peak_at=0.4):
    """Cloth and air: noise through a gliding band, swelled in the middle; flutter adds a flapping cloth edge."""
    t = T(dur); n = rng.standard_normal(len(t)); y = tv_bp(n, f0, f1, q)
    shape = np.sin(np.pi * np.clip(t / dur, 0, 1) ** (np.log(0.5) / np.log(peak_at))) ** 2
    if flutter: y = y + flutter * lp(rng.standard_normal(len(t)), 500) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 34 * t)))
    return y * shape
def wood_click(f, dec=0.006):
    n = len(T(0.03)); c = rng.standard_normal(n) * np.exp(-np.arange(n) / (0.0015 * SR))
    return reson(c, f, 12) * np.exp(-np.arange(n) / (dec * SR)) + 0.3 * c

def alert():    # a fight is coming: a quick rising lute run in D Dorian, a strummed chord and a tabor beat under it
    x = run([('D4', .06), ('E4', .06), ('F4', .06), ('A4', .06), ('C5', .06), ('D5', .05)], bright=0.6, decay=0.995)
    ch = strum(['D3', 'A3', 'D4', 'F4', 'A4'], 0.5, gap=0.01, bright=0.7)
    y = np.zeros(len(T(0.36 + 0.55))); place(y, x, 0); place(y, ch * 0.9, 0.36)
    place(y, drum(0.3) * 0.9, 0.36); place(y, drum(0.2, 150, 90) * 0.4, 0.18)
    return y
def swing(): return whoosh(0.24, 500, 2600, 1.3, flutter=0.25, peak_at=0.45)
def foe():   return whoosh(0.32, 220, 1100, 1.1, flutter=0.5, peak_at=0.55) + 0.4 * whoosh(0.32, 120, 300, 0.8, peak_at=0.6)
def dice():  # wooden dice on a board: bounces closer and softer, then a roll and a settle
    x = np.zeros(len(T(0.46))); at = 0.0; gap = 0.085; a = 1.0
    for k in range(9):
        place(x, wood_click(rng.uniform(1400, 2900)) * a, at)
        if k % 3 == 1: place(x, wood_click(rng.uniform(1800, 3300)) * a * 0.6, at + 0.012)   # the second die
        at += gap; gap *= 0.78; a *= 0.82
    return x
def hit():  return drum(0.26, 130, 75, skin=0.8) + 0.25 * bp(rng.standard_normal(len(T(0.26))), 150, 600) * env(T(0.26), 0.001, 0.02)
def miss(): return 0.8 * whoosh(0.22, 1200, 3500, 1.8, peak_at=0.35)
def crit():
    t = T(0.62); x = np.zeros(len(t))
    place(x, drum(0.4, 150, 65, skin=1.0, size=1.6), 0); place(x, drum(0.2, 170, 95) * 0.5, 0.0)
    place(x, jingles(0.4) * 0.45, 0.0); place(x, strum(['D3', 'A3', 'D4', 'A4', 'D5'], 0.5, gap=0.008, bright=0.9) * 0.55, 0.01)
    return x
def drink():  # the cork comes out, then two gulps
    x = np.zeros(len(T(0.6))); t = T(0.03)
    pop = np.sin(2 * np.pi * np.cumsum(np.geomspace(1500, 380, len(t))) / SR) * env(t, 0.0005, 0.008) + 0.4 * bp(rng.standard_normal(len(t)), 1500, 5000) * env(t, 0.0003, 0.003)
    place(x, pop, 0.0)
    for at, f in ((0.2, 180), (0.39, 160)):
        tt = T(0.11); g = np.sin(2 * np.pi * np.cumsum(f + 260 * (tt / 0.11) ** 2) / SR) * env(tt, 0.012, 0.035)
        g += 0.5 * lp(rng.standard_normal(len(tt)), 700) * env(tt, 0.005, 0.02)
        place(x, g * 0.8, at)
    return x
def win():    # a lute flourish up D Dorian and a strummed chord with the major third to finish (a Picardy close)
    x = run([('D4', .07), ('F4', .07), ('A4', .07), ('C5', .07), ('B4', .07), ('D5', .07)], bright=0.6)
    ch = strum(['D3', 'A3', 'D4', 'F#4', 'A4', 'D5'], 0.9, gap=0.018, bright=0.65, decay=0.998)
    y = np.zeros(len(T(0.45 + 1.0))); place(y, x, 0); place(y, ch, 0.44)
    return y
def blip(): # a reward: two harp notes
    y = np.zeros(len(T(0.3))); place(y, pluck(hz('A5'), 0.25, harp=True, decay=0.997), 0); place(y, pluck(hz('E6'), 0.24, harp=True, decay=0.997), 0.06)
    return y
def lose(): # down the lute to the low D, one muffled drum
    x = run([('A3', .2), ('G3', .2), ('F3', .2), ('D3', .3)], bright=0.35, decay=0.994)
    place(x, drum(0.3, 90, 55, skin=0.2) * 0.6, 0.6)
    return x

if __name__ == '__main__':
    for sid in ['alert', 'swing', 'foe', 'dice', 'hit', 'miss', 'crit', 'drink', 'win', 'blip', 'lose']:
        write(OUT, sid, globals()[sid]())
