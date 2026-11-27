"""pix.py: RGBA pictures in plain Python, PNG in and out through ImageMagick (`magick`); there is no PIL on this machine.

Reads: any PNG path given to load(). Writes: any PNG path given to save().
Pixel art is never resampled here except by shrink(), which keeps one source pixel out of every k x k block (nearest neighbour,
whole factors only), as the map machine's rule says (DESIGN.md stage 3, R4).
"""
import subprocess


class Img:
    """A w x h RGBA picture, 4 bytes a pixel, row by row."""

    def __init__(self, w, h, buf=None):
        self.w, self.h = w, h
        self.buf = buf if buf is not None else bytearray(w * h * 4)

    def px(self, x, y):
        i = (y * self.w + x) * 4
        return tuple(self.buf[i:i + 4])

    def alpha(self, x, y):
        return self.buf[(y * self.w + x) * 4 + 3]

    def crop(self, x0, y0, w, h):
        o = Img(w, h)
        for y in range(h):
            s = ((y0 + y) * self.w + x0) * 4
            o.buf[y * w * 4:(y + 1) * w * 4] = self.buf[s:s + w * 4]
        return o

    def copy(self):
        return Img(self.w, self.h, bytearray(self.buf))


def load(path):
    w, h = map(int, subprocess.run(['magick', 'identify', '-format', '%w %h', path + '[0]'], capture_output=True, text=True,
                                   check=True).stdout.split())
    raw = subprocess.run(['magick', path + '[0]', '-depth', '8', 'rgba:-'], capture_output=True, check=True).stdout
    return Img(w, h, bytearray(raw))


def save(img, path, extra=()):
    subprocess.run(['magick', '-size', f'{img.w}x{img.h}', '-depth', '8', 'rgba:-', *extra, path], input=bytes(img.buf), check=True)


def opaque_box(img, thr=1):
    """(x0, y0, x1, y1) of the pixels with alpha >= thr, inclusive; None when the picture is empty."""
    xs0, ys0, xs1, ys1 = img.w, img.h, -1, -1
    for y in range(img.h):
        row = img.buf[y * img.w * 4:(y + 1) * img.w * 4]
        for x in range(img.w):
            if row[x * 4 + 3] >= thr:
                if x < xs0: xs0 = x
                if x > xs1: xs1 = x
                if y < ys0: ys0 = y
                ys1 = y
    return None if xs1 < 0 else (xs0, ys0, xs1, ys1)


def trim(img):
    b = opaque_box(img)
    if b is None: return img
    return img.crop(b[0], b[1], b[2] - b[0] + 1, b[3] - b[1] + 1)


def shrink(img, k):
    """Whole-factor nearest-neighbour shrink: the centre pixel of each k x k block (k = 1 returns a copy)."""
    if k <= 1: return img.copy()
    w, h = img.w // k, img.h // k
    o = Img(w, h)
    c = k // 2
    for y in range(h):
        for x in range(w):
            s = ((y * k + c) * img.w + x * k + c) * 4
            o.buf[(y * w + x) * 4:(y * w + x) * 4 + 4] = img.buf[s:s + 4]
    return o


def blit(dst, src, x0, y0, mask=None):
    """Draw src onto dst at (x0, y0), alpha-blending edge pixels (one source pixel onto one map pixel, no resampling).
    mask (bytearray dst.w*dst.h) gets 1 where src is more than half opaque."""
    for y in range(src.h):
        Y = y0 + y
        if not 0 <= Y < dst.h: continue
        for x in range(src.w):
            X = x0 + x
            if not 0 <= X < dst.w: continue
            s = (y * src.w + x) * 4
            a = src.buf[s + 3]
            if a == 0: continue
            d = (Y * dst.w + X) * 4
            if a == 255:
                dst.buf[d:d + 3] = src.buf[s:s + 3]
            else:
                for c in range(3):
                    dst.buf[d + c] = (src.buf[s + c] * a + dst.buf[d + c] * (255 - a)) // 255
            dst.buf[d + 3] = max(dst.buf[d + 3], a)
            if mask is not None and a > 127: mask[Y * dst.w + X] = 1
