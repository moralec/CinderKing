"""make_sfx.py OUT_DIR: the game's five sounds (data/audio.json), synthesized from noise and sine waves (no samples, so no licence
but the project's own): thunder, bell (the chapel's, rung once), door, and the loops rain and birdsong (seamless: the end fades into
the start). Seeded, so a rerun makes the same files. Writes OUT_DIR/<id>.ogg (Vorbis, mono, 22050 Hz)."""
import os, sys
import numpy as np, soundfile as sf

SR = 22050
rng = np.random.default_rng(7)

def lowpass(x, a):            # one-pole low-pass, a in (0, 1): smaller is darker
    y = np.empty_like(x); acc = 0.0
    for i, v in enumerate(x):
        acc += a * (v - acc); y[i] = acc
    return y

def env(n, attack, decay):
    t = np.arange(n) / SR
    return np.minimum(t / max(attack, 1e-4), 1.0) * np.exp(-t / decay)

def norm(x, peak=0.8):
    return x * (peak / (np.max(np.abs(x)) + 1e-9))

def thunder():
    n = int(SR * 4.5); x = rng.standard_normal(n)
    crack = lowpass(x, 0.35) * env(n, 0.01, 0.25)
    rumble = lowpass(lowpass(x, 0.02), 0.03) * env(n, 0.15, 1.6)
    rolls = sum(lowpass(rng.standard_normal(n), 0.025) * np.roll(env(n, 0.08, 0.6), int(SR * d)) * g for d, g in ((0.9, 0.6), (1.7, 0.5), (2.6, 0.35)))
    return norm(0.5 * crack + 3.0 * rumble + 2.0 * rolls, 0.85)

def bell():
    n = int(SR * 6.0); t = np.arange(n) / SR; f = 392.0      # a small chapel bell, G4; partials of a church bell (hum, prime, tierce, quint, nominal)
    parts = [(0.5, 0.6, 3.5), (1.0, 1.0, 2.6), (1.2, 0.5, 2.0), (1.5, 0.35, 1.6), (2.0, 0.45, 1.2), (2.5, 0.2, 0.8), (3.0, 0.15, 0.6)]
    x = sum(a * np.sin(2 * np.pi * f * r * t + rng.uniform(0, 6)) * np.exp(-t / d) for r, a, d in parts)
    strike = lowpass(rng.standard_normal(n), 0.5) * env(n, 0.001, 0.02) * 0.3
    tail = np.clip((6.0 - t) / 1.5, 0, 1)                    # the last 1.5 s fade to nothing: no click at the end
    return norm((x + strike) * np.minimum(t / 0.004, 1) * tail, 0.7)

def door():
    n = int(SR * 0.9); t = np.arange(n) / SR
    creak_f = 180 + 60 * np.sin(2 * np.pi * 1.3 * t) + 40 * t
    creak = np.sign(np.sin(2 * np.pi * np.cumsum(creak_f) / SR)) * lowpass(rng.standard_normal(n), 0.1) * 0.6
    creak = lowpass(creak, 0.3) * np.clip((0.55 - t) / 0.55, 0, 1) * np.minimum(t / 0.05, 1)
    thud = np.zeros(n); k = int(SR * 0.6); m = n - k
    thud[k:] = (np.sin(2 * np.pi * 70 * t[:m]) + 0.6 * lowpass(rng.standard_normal(m), 0.08)) * np.exp(-t[:m] / 0.08)
    return norm(0.5 * creak + thud, 0.75)

def loopable(x, fade):
    """The last `fade` seconds cross-fade into the first: played round, there is no seam."""
    k = int(SR * fade); head, body, tail = x[:k], x[k:-k], x[-k:]
    w = np.linspace(0, 1, k)
    return np.concatenate([tail * (1 - w) + head * w, body])

def rain():
    n = int(SR * 10); x = rng.standard_normal(n)
    hiss = lowpass(x, 0.25) - lowpass(x, 0.03)               # a band of noise: steady rain
    drops = np.zeros(n)
    for p in rng.integers(0, n - 400, 900):                   # single drops on the roof
        drops[p:p + 400] += rng.uniform(0.2, 1.0) * np.exp(-np.arange(400) / 40) * np.sin(np.arange(400) * rng.uniform(0.6, 1.2))
    body = lowpass(rng.standard_normal(n), 0.01) * 2.0       # the low wash
    return norm(loopable(hiss + 0.25 * drops + body, 1.0), 0.5)

def birdsong():
    n = int(SR * 12); out = np.zeros(n)
    for _ in range(26):                                       # short phrases of chirps at random times, three voices
        voice = rng.integers(3); base = (2600, 3400, 4200)[voice]; at = int(rng.uniform(0.2, 10.8) * SR)
        for j in range(rng.integers(2, 6)):
            d = rng.uniform(0.05, 0.13); m = int(SR * d); tt = np.arange(m) / SR
            f = base * (1 + rng.uniform(-0.1, 0.15)) + rng.choice([-1, 1]) * rng.uniform(400, 1400) * tt / d
            ph = 2 * np.pi * np.cumsum(f) / SR
            s = np.sin(ph + 0.8 * np.sin(2 * np.pi * rng.uniform(20, 60) * tt)) * np.sin(np.pi * tt / d) ** 2 * rng.uniform(0.4, 1.0)
            p = at + int(j * SR * rng.uniform(0.09, 0.2))
            if p + m < n: out[p:p + m] += s
    air = lowpass(rng.standard_normal(n), 0.02) * 0.15        # a breath of wind under it
    return norm(loopable(out + air, 1.0), 0.45)

if __name__ == "__main__":
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    # thunder and rain are made by make_sfx_storm.py since 7 Dec (the author's pick); the old ones stay here, unused
    for name, fn in (("bell", bell), ("door", door), ("birdsong", birdsong)):
        x = fn().astype(np.float32); sf.write(os.path.join(out, name + ".ogg"), x, SR, format="OGG", subtype="VORBIS")
        print(name, f"{len(x) / SR:.1f} s")
