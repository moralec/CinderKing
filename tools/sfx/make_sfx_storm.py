"""make_sfx_storm.py OUT_DIR [--all]: the storm night's sounds (the author's play note 21, 7 Dec; picked in the mock-up
https://claude.ai/artifact/9VUngEEtUP5KvRh3TRJskq: "b is great" for the indoor rain, the new thunder and outdoor rain liked).
Synthesized from seeded noise (no samples, no outside source), so a rerun makes the same sounds.
Rain = thousands of single drops (a tiny rising-pitch bubble each, the sound a real drop makes) over a gusting wash; indoors it is
the same rain muffled by the walls, with light ticks on the window glass. Thunder = a tearing crack, then rolls of low noise coming
back from far off through a long echo, with enough middle range for the handheld's small speaker.
Writes OUT_DIR/rain.ogg (indoor loop, seamless) and OUT_DIR/thunder.ogg (the middle distance), the two ids of data/audio.json;
with --all also rain-out.ogg (outdoor loop), thunder-near.ogg and thunder-far.ogg (not in the game yet). Vorbis, mono, 44100 Hz."""
import os, sys
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve

SR = 44100

def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def norm(x, peak): return x * (peak / (np.max(np.abs(x)) + 1e-9))
def level(x, rms): return np.clip(x * (rms / (np.sqrt(np.mean(x ** 2)) + 1e-9)), -0.95, 0.95)
def slow(n, rate, depth, seed):
    """A slow random swell between 1-depth and 1: gusts."""
    r = np.random.default_rng(seed); k = max(4, int(n / SR * rate) + 4)
    pts = r.uniform(0, 1, k); t = np.linspace(0, k - 3, n)
    i = t.astype(int); f = t - i
    v = pts[i] * (1 - f) + pts[i + 1] * f
    v = lp(np.concatenate([v, v]), 3)[n:]
    return 1 - depth + depth * (v - v.min()) / (np.ptp(v) + 1e-9)

def loop(x, fade):
    k = int(SR * fade); w = np.linspace(0, 1, k)
    return np.concatenate([x[-k:] * (1 - w) + x[:k] * w, x[k:-k]])

def drops(n, rate, f_lo, f_hi, dur, gain_lo, seed):
    """`rate` drops a second: each a short decaying sine whose pitch rises (a bubble), at a random loudness."""
    r = np.random.default_rng(seed); out = np.zeros(n + int(SR * 0.05))
    for p in r.integers(0, n, int(n / SR * rate)):
        d = r.uniform(*dur); m = int(SR * d); t = np.arange(m) / SR
        f0 = r.uniform(f_lo, f_hi); f = f0 * (1 + 2.5 * t / d)
        s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / (d / 4))
        out[p:p + m] += s * r.uniform(gain_lo, 1) ** 2
    return out[:n]

def rain_raw():
    """The outdoor rain before it is looped: hiss of far rain, close splashes, patter, gusts."""
    rng = np.random.default_rng(11); n = int(SR * 14); w = rng.standard_normal(n)
    wash = bp(w, 400, 9000) * 0.6 + lp(w, 250) * 1.2
    near = drops(n, 260, 900, 3800, (0.004, 0.014), 0.15, 1)
    patter = bp(drops(n, 1400, 2500, 7000, (0.002, 0.006), 0.05, 2), 1500, 12000)
    return (wash * 0.5 + patter * 0.9 + near * 0.35) * slow(n, 0.5, 0.35, 3)

def rain_out():
    return level(loop(rain_raw(), 1.5), 0.11)

def rain_in():
    """Indoors (the mock-up's B): the rain through the walls, plus light ticks of rain on the window glass close by."""
    x = rain_raw(); n = len(x)
    glass = hp(drops(n, 45, 3000, 6000, (0.003, 0.009), 0.3, 12), 1500) * 0.35
    return level(loop(lp(x, 2600, 2) + glass, 1.5), 0.09)

def echo(x, secs, seed):
    """A long outdoor echo: the sound against an exponentially dying noise (valleys, hills, clouds)."""
    r = np.random.default_rng(seed); m = int(SR * secs); t = np.arange(m) / SR
    ir = r.standard_normal(m) * np.exp(-t / (secs / 5)); ir[0] = 6
    return fftconvolve(x, lp(ir, 1200))[:len(x) + m]

def thunder(dist, seed):
    """dist 0 = a strike close by (a crack that tears), 1 = far away (only the rolling)."""
    r = np.random.default_rng(seed); n = int(SR * 6.5); t = np.arange(n) / SR; x = np.zeros(n)
    if dist < 0.7:                                    # the crack: a few sharp tears within the first 0.4 s
        for k in range(r.integers(4, 8)):
            at = int(SR * r.uniform(0, 0.35) * (k > 0)); m = int(SR * r.uniform(0.08, 0.25)); tt = np.arange(m) / SR
            burst = hp(r.standard_normal(m), 300) * np.exp(-tt / r.uniform(0.02, 0.07))
            burst *= 1 + 0.8 * np.sign(r.standard_normal(m)) * (r.uniform(size=m) < 0.05)   # crackle
            x[at:at + m] += burst * (1 - dist) * (1.4 if k == 0 else r.uniform(0.4, 0.9))
    rolls = np.zeros(n); start = 0.05 + dist * 0.5
    for k in range(r.integers(5, 9)):                 # rolls: low noise bursts arriving over seconds, the far ones later and softer
        at = start + r.uniform(0, 2.6 + dist); d = r.uniform(0.6, 1.8); m = int(SR * d); p = int(SR * at)
        if p >= n: continue
        m = min(m, n - p); tt = np.arange(m) / SR
        e = np.minimum(tt / r.uniform(0.04, 0.25), 1) * np.exp(-tt / (d / 2.5))
        rolls[p:p + m] += (lp(r.standard_normal(m), r.uniform(120, 300), 4) + 0.35 * bp(r.standard_normal(m), 250, r.uniform(700, 1400))) * e * r.uniform(0.5, 1) * np.exp(-at / 3)
    flutter = 1 + 0.45 * lp(r.standard_normal(n), 9)  # the rumble's own grumble
    x = hp(x, 60) * 0.9 + rolls * 3.0 * flutter
    x = np.tanh(2.5 * x / (np.max(np.abs(x)) + 1e-9))   # a little grit: harmonics a small speaker can play
    x = lp(x, 6000 - 4500 * dist)
    y = echo(x, 2.5, seed + 1)[:int(SR * 8)]
    tail = np.clip((len(y) / SR - np.arange(len(y)) / SR) / 1.5, 0, 1)
    return norm(y * tail, 0.9 - 0.25 * dist)

if __name__ == "__main__":
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    made = {'rain': rain_in, 'thunder': lambda: thunder(0.45, 33)}
    if '--all' in sys.argv[2:]:
        made.update({'rain-out': rain_out, 'thunder-near': lambda: thunder(0.0, 21), 'thunder-far': lambda: thunder(0.9, 45)})
    for name, fn in made.items():
        x = fn(); sf.write(os.path.join(out, name + '.ogg'), x.astype(np.float32), SR, format='OGG', subtype='VORBIS')
        print(name, f'{len(x) / SR:.1f} s')
