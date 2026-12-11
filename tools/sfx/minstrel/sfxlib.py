"""Shared helpers for the three sound sets: filters, envelopes, and the levelling step (peak about -3 dBFS, loudness close to
today's file of the same id). Written for the listening page only; nothing here touches the game's repo."""
import os, numpy as np, soundfile as sf
from scipy.signal import lfilter, butter, sosfilt
SR = 22050
HERE = os.path.dirname(os.path.abspath(__file__))
TODAY = os.path.join(HERE, 'sfx', 'today')
IDS = ['alert', 'swing', 'foe', 'dice', 'hit', 'miss', 'crit', 'drink', 'win', 'blip', 'lose']
def T(s): return np.arange(int(SR * s)) / SR
def env(t, att, dec): return np.minimum(t / max(att, 1e-4), 1) * np.exp(-t / dec)
def fade(x, ms=8):
    n = min(len(x), int(SR * ms / 1000)); x = x.copy(); x[-n:] *= np.linspace(1, 0, n); return x
def bp(x, lo, hi, order=2): return sosfilt(butter(order, [lo, hi], 'band', fs=SR, output='sos'), x)
def lp(x, f, order=2): return sosfilt(butter(order, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, order=2): return sosfilt(butter(order, f, 'high', fs=SR, output='sos'), x)
def reson(x, f, q):
    """Two-pole resonator (a body mode)."""
    w = 2 * np.pi * f / SR; r = np.exp(-w / (2 * q))
    return lfilter([1 - r], [1, -2 * r * np.cos(w), r * r], x)
def tv_bp(x, f0, f1, q=1.2):
    """Band-pass whose centre glides f0 -> f1 (state-variable filter, per sample)."""
    fc = np.geomspace(f0, f1, len(x)); y = np.zeros_like(x); lo = bd = 0.0
    for i, v in enumerate(x):
        f = 2 * np.sin(np.pi * fc[i] / SR); hi_ = v - lo - bd / q; bd += f * hi_; lo += f * bd; y[i] = bd
    return y
def place(dst, src, at):
    i = int(at * SR); n = min(len(src), len(dst) - i)
    if n > 0: dst[i:i + n] += src[:n]
    return dst
def loud(x, win=0.05):
    n = max(1, int(SR * win)); c = np.convolve(x.astype(float) ** 2, np.ones(n) / n, 'valid') if len(x) > n else [np.mean(x ** 2)]
    return 10 * np.log10(np.max(c) + 1e-12)
def compress(x, thr_db, ratio=4.0, rel=0.06):
    """A plain feed-forward compressor (peak follower), to bring plucked sounds closer to square waves' loudness without clipping."""
    r = np.exp(-1 / (rel * SR)); e = 0.0; g = np.ones(len(x)); thr = 10 ** (thr_db / 20)
    for i, v in enumerate(np.abs(x)):
        e = v if v > e else r * e + (1 - r) * v       # instant attack, so the pluck's first spike is held too
        if e > thr: g[i] = (thr * (e / thr) ** (1 / ratio)) / e
    return x * g
def level(x, sid, peak_db=-3.2):
    """Peak to about -3 dBFS. Loudest 50 ms compared with today's file for the same id: more than 1 dB louder is turned down; more than
    3 dB quieter is compressed (4:1, threshold lowered step by step, at most 21 dB) until within 3 dB or the steps run out."""
    norm = lambda y: y / (np.max(np.abs(y)) + 1e-12) * 10 ** (peak_db / 20)
    x = norm(np.asarray(x, float))
    t, _ = sf.read(os.path.join(TODAY, f'arena-{sid}.ogg')); tl = loud(t); l = loud(x)
    thr = -6
    while l < tl - 3 and thr >= -21:
        y = norm(compress(x, peak_db + thr)); l = loud(y); thr -= 3
        if l >= tl - 3 or thr < -21: x = y
    if l > tl + 1: x *= 10 ** ((tl + 1 - l) / 20)
    return x, loud(x), tl
def write(outdir, sid, x):
    os.makedirs(outdir, exist_ok=True)
    x = fade(np.asarray(x, float), 6); x, l, tl = level(x, sid)
    sf.write(os.path.join(outdir, f'arena-{sid}.ogg'), x.astype(np.float32), SR, format='OGG', subtype='VORBIS')
    print(f'{sid:6s} {len(x)/SR:5.2f}s peak {20*np.log10(np.max(np.abs(x))):5.1f} dBFS  loud {l:6.1f} dB (today {tl:6.1f})')
