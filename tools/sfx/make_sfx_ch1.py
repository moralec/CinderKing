"""make_sfx_ch1.py OUT_DIR: Chapter 1's sounds (The Restless Crypt; story/CHAPTER-1-EXTRAS.md, part 1), made like make_sfx.py from
noise and sine waves (no samples, so no licence but the project's own). Seeded, so a rerun makes the same files. Its own seed, so the
Prologue's five sounds (make_sfx.py) never change when this file does.

No loops: the author, 5 Dec, "We did not have additional sounds in the prologue and we should not have it here".
The Bell Chamber's backwards bell is the Prologue's bell.ogg reversed (ffmpeg -af areverse), not made here.
Once:
  gate         the iron gate of the Catacombs opening: a grinding creak and a clang
  stone        a stone lid dragged aside
Writes OUT_DIR/<id>.ogg (Vorbis, mono, 22050 Hz)."""
import os, sys
import numpy as np, soundfile as sf

SR = 22050
rng = np.random.default_rng(1101)


def lowpass(x, a):            # one-pole low-pass, a in (0, 1): smaller is darker
    y = np.empty_like(x); acc = 0.0
    for i, v in enumerate(x):
        acc += a * (v - acc); y[i] = acc
    return y


def norm(x, peak=0.8):
    return x * (peak / (np.max(np.abs(x)) + 1e-9))


def gate():
    n = int(SR * 2.2); t = np.arange(n) / SR
    f = 95 + 35 * np.sin(2 * np.pi * 0.7 * t) + 25 * t
    grind = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * lowpass(rng.standard_normal(n), 0.15)
    grind = lowpass(grind, 0.25) * np.clip((1.6 - t) / 1.6, 0, 1) * np.minimum(t / 0.1, 1)
    clang = np.zeros(n); k = int(SR * 1.6); m = n - k; tt = t[:m]
    clang[k:] = sum(np.sin(2 * np.pi * f0 * tt) * np.exp(-tt / d) for f0, d in ((210, 0.35), (523, 0.2), (1187, 0.1))) * np.minimum(tt / 0.002, 1)
    return norm(0.6 * grind + clang, 0.75)


def stone():
    n = int(SR * 1.8); t = np.arange(n) / SR
    scrape = (lowpass(rng.standard_normal(n), 0.12) - lowpass(rng.standard_normal(n), 0.01))
    scrape *= (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 7 * t))) * np.clip((1.4 - t) / 1.4, 0, 1) * np.minimum(t / 0.05, 1)
    thump = np.zeros(n); k = int(SR * 1.35); m = n - k
    thump[k:] = (np.sin(2 * np.pi * 55 * t[:m]) + 0.5 * lowpass(rng.standard_normal(m), 0.05)) * np.exp(-t[:m] / 0.12)
    return norm(scrape + 1.2 * thump, 0.75)


SOUNDS = (("gate", gate), ("stone", stone))

if __name__ == "__main__":
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for name, fn in SOUNDS:
        x = fn().astype(np.float32); sf.write(os.path.join(out, name + ".ogg"), x, SR, format="OGG", subtype="VORBIS")
        print(name, f"{len(x) / SR:.1f} s")
