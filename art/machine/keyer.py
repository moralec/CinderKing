#!/usr/bin/env python3
"""keyer.py: the one magenta keyer every machine step uses (author, 27 Nov: "some purple background that was not removed totally (so
trees has purple shadows, while some other elements have clearly been partially erased)").

The old cuts were ImageMagick `-fuzz 12-22% -transparent/-opaque #FF00FF` (or a corner flood at that fuzz): an RGB distance to pure
magenta. It left blended magenta in edge pixels and in soft shadows (pink fringes, purple tree shadows), and, where a real colour sat
within the fuzz, it ate it. This keyer works in a chroma space instead:

  1. The background colour is measured, not assumed: the median of the picture's border pixels (Gemini paints #FF00FF; Retro
     Diffusion's "magenta" comes back as a hot pink or a dull plum).
  2. Every pixel is put in YCbCr. A pixel is background-like when its chroma (Cb, Cr) points the background's way (hue within
     `hue_deg`) and has some strength. Background = the background-like pixels reached from the picture's border (a flood), plus
     pockets that are almost exactly the background colour anywhere (between legs, under a cart). Purple or pink paint inside a
     piece is never reached by the flood, so it is kept.
  3. Inside the background, a pixel darker than the background with the same hue is a shadow drawn on the magenta: it becomes
     black with an alpha from its darkness (never a tinted colour). Everything else there is cleared.
  4. Kept pixels within `band` px of the background are despilled: the magenta cast (r and b both above g) is taken out; a pixel
     that is mostly cast takes the colour of its nearest clean neighbour.
  5. Alpha stays hard: 255 or 0 for the piece, one shadow level `SHADOW_A` (black) where the art drew a shadow.

Functions:
  key(img, bg=None)                full-size picture on its background -> Img (alpha 255 piece, 0 clear, 1..254 = black shadow strength)
  pixelate(img_keyed, w, h, ...)   box-reduce a keyed painting to w x h once, 1-bit piece alpha, one shadow level, optional outline
  repair(img)                      an already cut piece (no original kept): pink fringes and purple shadows reached from the outside
                                   become clean edges and black shadows
  finish(img)                      quantize alpha: piece 255, shadow SHADOW_A (black), else 0
CLI:
  python3 keyer.py key <in.png> <out.png> [w h]      (with w h: key, then pixelate to w x h)
  python3 keyer.py repair <in.png> <out.png>
Plain Python (no PIL on this machine); pictures through pix.py.
"""
import math, os, subprocess, sys, tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pix import Img, load, save, trim  # noqa: E402

SHADOW_A = 84          # the one shadow level: black at 33%
MAGENTA = (255, 0, 255)


def ycc(r, g, b):
    return (0.299 * r + 0.587 * g + 0.114 * b, -0.168736 * r - 0.331264 * g + 0.5 * b, 0.5 * r - 0.418688 * g - 0.081312 * b)


def border_bg(img):
    """The background colour: the per-channel median of the opaque border pixels."""
    W, H, B = img.w, img.h, img.buf
    px = [(x, 0) for x in range(W)] + [(x, H - 1) for x in range(W)] + [(0, y) for y in range(H)] + [(W - 1, y) for y in range(H)]
    cols = [tuple(B[(y * W + x) * 4:(y * W + x) * 4 + 3]) for x, y in px if B[(y * W + x) * 4 + 3] > 127]
    if not cols: return MAGENTA
    return tuple(sorted(c[i] for c in cols)[len(cols) // 2] for i in range(3))


class Chroma:
    """How much a colour looks like the background: hue difference (degrees) and strength along the background's chroma."""

    def __init__(self, bg):
        self.bg = bg
        self.Y, cb, cr = ycc(*bg)
        self.c = (cb, cr)
        self.C = math.hypot(cb, cr) or 1.0
        self.h = math.atan2(cr, cb)

    def of(self, r, g, b):
        Y, cb, cr = ycc(r, g, b)
        C = math.hypot(cb, cr)
        dh = abs((math.atan2(cr, cb) - self.h + math.pi) % (2 * math.pi) - math.pi) * 180 / math.pi if C > 1e-6 else 180.0
        t = (cb * self.c[0] + cr * self.c[1]) / (self.C * self.C)          # share of the background's chroma
        return Y, C, dh, t


def spill(r, g, b):
    """The magenta cast of a colour: how far r and b both stand above g."""
    return min(r, b) - g


def key(img, bg=None, chroma_r=0.38, shade_r=0.09, pocket=0.12, band=3):
    """Key a picture painted on a plain magenta-family background (full size, before any reduction). Returns a new Img.
    Background-like = chroma (Cb, Cr) within chroma_r x |background chroma| of the background's chroma and a luma not far from it
    (the background and its blended fringe), or a darkened background: the colour is s x background (0.2 <= s < 0.9) to within
    shade_r x |background| in RGB (a shadow painted on the magenta). Hue alone is not enough: Retro Diffusion's pink backgrounds
    share a hue with brown hens and red roofs."""
    W, H = img.w, img.h
    src = img.buf
    if bg is None: bg = border_bg(img)
    ch = Chroma(bg)
    N = W * H
    bn2 = sum(c * c for c in bg) or 1
    bn = bn2 ** 0.5
    like = bytearray(N)          # background-like (the background, its fringe, a shadow on it)
    near = bytearray(N)          # almost exactly the background colour (a pocket)
    dark = [0.0] * N             # shadow strength (1 - s) for a darkened background
    for i in range(N):
        r, g, b, a = src[i * 4:i * 4 + 4]
        if a < 128: like[i] = near[i] = 1; continue
        Y, cb, cr = ycc(r, g, b)
        dc = math.hypot(cb - ch.c[0], cr - ch.c[1]) / ch.C
        if dc <= chroma_r and abs(Y - ch.Y) <= 70: like[i] = 1
        sc = (r * bg[0] + g * bg[1] + b * bg[2]) / bn2
        dh = abs((math.atan2(cr, cb) - ch.h + math.pi) % (2 * math.pi) - math.pi) * 180 / math.pi
        if 0.2 <= sc < 0.9 and dh <= 18 and math.sqrt((r - sc * bg[0]) ** 2 + (g - sc * bg[1]) ** 2 + (b - sc * bg[2]) ** 2) <= shade_r * bn:
            like[i] = 1
            dark[i] = 1.0 - sc
        if abs(r - bg[0]) + abs(g - bg[1]) + abs(b - bg[2]) <= pocket * 765: near[i] = 1
    bgm = bytearray(N)
    st = [i for i in list(range(W)) + [(H - 1) * W + x for x in range(W)] + [y * W for y in range(H)] + [y * W + W - 1 for y in range(H)]
          if like[i]]
    for i in st: bgm[i] = 1
    while st:
        i = st.pop()
        x, y = i % W, i // W
        for X, Y in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= X < W and 0 <= Y < H:
                j = Y * W + X
                if like[j] and not bgm[j]: bgm[j] = 1; st.append(j)
    for i in range(N):
        if near[i]: bgm[i] = 1
    out = Img(W, H)
    O = out.buf
    for i in range(N):
        if bgm[i]:
            d = dark[i]
            if src[i * 4 + 3] >= 128 and d > 0.12:                         # a shadow painted on the magenta: black, by darkness
                O[i * 4 + 3] = max(1, min(254, int(d * 255)))
            continue
        O[i * 4:i * 4 + 3] = src[i * 4:i * 4 + 3]
        O[i * 4 + 3] = 255
    despill(out, bgm, band, ch)
    return out


def despill(img, outside, band, ch=None):
    """Take the magenta cast out of the kept pixels within `band` px of `outside` (bytearray, 1 = background)."""
    W, H, B = img.w, img.h, img.buf
    N = W * H
    dist = [99] * N
    q = [i for i in range(N) if outside[i]]
    for i in q: dist[i] = 0
    k = 0
    while k < len(q):
        i = q[k]; k += 1
        if dist[i] >= band: continue
        x, y = i % W, i // W
        for X, Y in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= X < W and 0 <= Y < H:
                j = Y * W + X
                if dist[j] > dist[i] + 1: dist[j] = dist[i] + 1; q.append(j)
    ch = ch or Chroma(MAGENTA)
    heavy = []
    for i in range(N):
        if not (0 < dist[i] <= band) or B[i * 4 + 3] < 255: continue
        r, g, b = B[i * 4:i * 4 + 3]
        s = spill(r, g, b)
        if s <= 0: continue
        Y, C, dh, t = ch.of(r, g, b)
        if dh <= 40 and t >= 0.35: heavy.append(i)                         # mostly cast: take a clean neighbour's colour
        B[i * 4] = r - s; B[i * 4 + 2] = b - s                            # r and b no higher than g
    hs = set(heavy)
    for i in heavy:
        x, y = i % W, i // W
        best = None
        for rad in (1, 2, 3):
            for Y in range(y - rad, y + rad + 1):
                for X in range(x - rad, x + rad + 1):
                    if 0 <= X < W and 0 <= Y < H:
                        j = Y * W + X
                        if B[j * 4 + 3] == 255 and dist[j] > dist[i] and j not in hs:
                            best = j; break
                if best is not None: break
            if best is not None: break
        if best is not None: B[i * 4:i * 4 + 3] = B[best * 4:best * 4 + 3]


def finish(img, shadow_min=40):
    """Hard alpha: the piece 255; a shadow strength >= shadow_min becomes black at SHADOW_A; the rest 0."""
    B = img.buf
    for i in range(img.w * img.h):
        a = B[i * 4 + 3]
        if a == 255: continue
        if a >= shadow_min: B[i * 4:i * 4 + 4] = bytes((0, 0, 0, SHADOW_A))
        else: B[i * 4:i * 4 + 4] = b'\0\0\0\0'
    return img


def _magick_reduce(img, w, h):
    """Box-reduce an RGBA picture to exactly w x h (alpha-weighted, ImageMagick)."""
    d = tempfile.mkdtemp()
    a, b = os.path.join(d, 'a.png'), os.path.join(d, 'b.png')
    save(img, a)
    subprocess.run(['magick', a, '-filter', 'Box', '-resize', f'{w}x{h}!', b], check=True)
    out = load(b)
    os.remove(a); os.remove(b); os.rmdir(d)
    return out


def pixelate(keyed, w, h, outline=(40, 32, 24), palette=None, fit=True):
    """A keyed painting reduced ONCE to w x h (fit=True: trimmed and fitted inside w x h keeping its aspect, as restyle.pixelate did).
    The piece and its shadow are reduced apart: the piece gets 1-bit alpha at 50% coverage, the shadow (where no piece is) one level.
    palette: a picture whose colours the piece is remapped to (none: keep the reduced colours). outline: the 1 px edge colour or None."""
    t = trim(keyed)
    if fit:
        s = min(w / t.w, h / t.h)
        w, h = max(1, round(t.w * s)), max(1, round(t.h * s))
    piece, shade = Img(t.w, t.h), Img(t.w, t.h)
    for i in range(t.w * t.h):
        a = t.buf[i * 4 + 3]
        if a == 255: piece.buf[i * 4:i * 4 + 4] = t.buf[i * 4:i * 4 + 4]
        if a > 0: shade.buf[i * 4 + 3] = a if a < 255 else 0
    P, S = _magick_reduce(piece, w, h), _magick_reduce(shade, w, h)
    out = Img(w, h)
    for i in range(w * h):
        if P.buf[i * 4 + 3] >= 128: out.buf[i * 4:i * 4 + 3] = P.buf[i * 4:i * 4 + 3]; out.buf[i * 4 + 3] = 255
        elif S.buf[i * 4 + 3] >= 48: out.buf[i * 4 + 3] = SHADOW_A
    if palette:
        d = tempfile.mkdtemp(); a = os.path.join(d, 'a.png')
        save(out, a)
        subprocess.run(['magick', a, '(', '+clone', '-alpha', 'extract', ')', '(', '-clone', '0', '-alpha', 'off', '+dither', '-remap',
                        palette, ')', '-delete', '0', '+swap', '-compose', 'CopyOpacity', '-composite', a], check=True)
        out = load(a); os.remove(a); os.rmdir(d)
    if outline:
        B = out.buf
        solid = lambda x, y: 0 <= x < w and 0 <= y < h and B[(y * w + x) * 4 + 3] == 255
        edge = [i for i in range(w * h) if B[i * 4 + 3] == 255 and not all(
            solid(X, Y) for X, Y in ((i % w + 1, i // w), (i % w - 1, i // w), (i % w, i // w + 1), (i % w, i // w - 1)))]
        for i in edge: B[i * 4:i * 4 + 3] = bytes(outline)
    for i in range(w * h):                    # shadows are black, whatever the remap did
        if 0 < out.buf[i * 4 + 3] < 255: out.buf[i * 4:i * 4 + 3] = b'\0\0\0'
    return out


def repair(img, band=2, min_spill=14, pockets=False, specks=False, shadow_y=95):
    """An already cut piece (1-bit alpha, the original gone): pixels with a magenta cast reached from the transparent outside through
    other such pixels are the old key's leftovers. Dark ones (a shadow painted on magenta) become black shadow; light or strongly cast
    ones within `band` px of the outside are cleared or take a clean neighbour's colour; the rest are despilled. Paint inside the piece
    (purple flowers) is not reached and is kept."""
    W, H, B = img.w, img.h, img.buf
    N = W * H
    ch = Chroma(MAGENTA)
    cast = bytearray(N)
    for i in range(N):
        if B[i * 4 + 3] < 128: continue
        r, g, b = B[i * 4:i * 4 + 3]
        s = spill(r, g, b)
        if s >= min_spill and s >= 0.18 * max(r, b): cast[i] = 1
    out = bytearray(N)
    for i in range(N): out[i] = B[i * 4 + 3] < 128
    if pockets:            # pieces with holes the old cut never reached (between spokes): strongly cast pixels anywhere start a flood too
        for i in range(N):
            if cast[i] and ch.of(*B[i * 4:i * 4 + 3])[3] >= 0.4: out[i] = 1
    reach = bytearray(N)
    st = [i for i in range(N) if out[i]]
    while st:
        i = st.pop()
        x, y = i % W, i // W
        for X, Y in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= X < W and 0 <= Y < H:
                j = Y * W + X
                if cast[j] and not reach[j]: reach[j] = 1; st.append(j)
    gone = bytearray(N)
    for i in range(N):
        if not reach[i]: continue
        r, g, b = B[i * 4:i * 4 + 3]
        Y = ycc(r, g, b)[0]
        if Y < shadow_y:                              # a dark purple: a shadow drawn on the magenta
            B[i * 4:i * 4 + 4] = bytes((0, 0, 0, SHADOW_A)); gone[i] = 1
        elif ch.of(r, g, b)[3] >= 0.45:              # mostly magenta: background left over
            B[i * 4:i * 4 + 4] = b'\0\0\0\0'; gone[i] = 1
    bg = bytearray(N)
    for i in range(N): bg[i] = 1 if (B[i * 4 + 3] < 255) else 0
    despill(img, bg, band, ch)
    if specks:             # lone magenta pixels inside a piece (one per tree picture): the colour of a clean neighbour
        for i in range(N):
            if not cast[i] or B[i * 4 + 3] < 255 or ch.of(*B[i * 4:i * 4 + 3])[3] < 0.4: continue
            x, y = i % W, i // W
            nb = [j for j in (i - 1, i + 1, i - W, i + W) if 0 <= j < N and abs(j % W - x) <= 1 and B[j * 4 + 3] == 255 and not cast[j]]
            if nb: B[i * 4:i * 4 + 3] = B[nb[0] * 4:nb[0] * 4 + 3]
    # a cast pixel deeper inside (reached through the fringe) keeps its place but loses the cast
    for i in range(N):
        if reach[i] and not gone[i] and B[i * 4 + 3] == 255:
            r, g, b = B[i * 4:i * 4 + 3]
            s = spill(r, g, b)
            if s > 0: B[i * 4] = r - s; B[i * 4 + 2] = b - s
    return img


def purple_count(img):
    """Kept pixels with a visible magenta cast touching the outside: the check this keyer must bring to 0 (trees, buildings)."""
    W, H, B = img.w, img.h, img.buf
    n = 0
    for i in range(W * H):
        if B[i * 4 + 3] < 255: continue
        r, g, b = B[i * 4:i * 4 + 3]
        if spill(r, g, b) < 14 or spill(r, g, b) < 0.18 * max(r, b): continue
        x, y = i % W, i // W
        if any(not (0 <= X < W and 0 <= Y < H) or B[(Y * W + X) * 4 + 3] < 255
               for X, Y in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1), (x + 2, y), (x - 2, y), (x, y + 2), (x, y - 2))):
            n += 1
    return n


if __name__ == '__main__':
    cmd, a, b = sys.argv[1:4]
    im = load(a)
    if cmd == 'key':
        k = key(im)
        if len(sys.argv) > 5: k = pixelate(k, int(sys.argv[4]), int(sys.argv[5]))
        else: k = finish(k)
        save(k, b)
    elif cmd == 'repair':
        save(repair(im), b)
    print(b, purple_count(load(b)))
