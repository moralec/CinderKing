"""light.py: the light layer of a map (opt-in per region: regions/<r>.json "light"; regions without it are unchanged).

Asked 25 Nov 2026 (author, after crypt-f1 r01): the floor and walls darker overall, warm pools of light round every torch (any kind
listed in light.sources: braziers, candles), soft falloff drawn as a few flat colour steps (concentric bands with dithered edges, no
blur, pixels stay crisp), the flames themselves bright. Called by build.py after compose(); reads nothing from disk.

Region block:
  "light": {
    "ambient": [r, g, b],            # multiplier for unlit pixels (e.g. [0.55, 0.6, 0.72]: darker and colder)
    "sources": {"torch": {"radius": 4.5, "colour": [255, 168, 80], "centre": "flame"}},   # radius in tiles
    "bands": [[0.35, 1.0], [0.6, 0.72], [0.82, 0.45], [1.0, 0.22]],    # [share of radius, strength], inside out
    "dither": 0.12,                  # band edges dithered over this share of the radius (4x4 Bayer: crisp, no blur)
    "gain": 0.75, "glow": 0.22, "replace": 0.6,   # lit = c * (ambient * (1 - L * replace) + L * gain * colour) + L * glow * colour
                                     # (replace: how much the warm light pushes out the cold ambient; pale stone stays amber, not pink)
    "flame": {"r_min": 200, "g_min": 90, "b_max": 140}   # piece pixels this warm stay at full brightness (the flames)
  }
Writes (through build.py): result.png baked with the light, result-unlit.png, light.png (RGBA: the light colour, alpha = the band
strength; transparent where no light falls) for the game to tint or switch at night.
"""
from pix import Img

BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]
T = 16


def _flame(c, f):
    return c[3] > 127 and c[0] >= f.get('r_min', 200) and c[1] >= f.get('g_min', 90) and c[2] <= f.get('b_max', 140) and c[0] > c[2] + 60


def sources(objs, cfg):
    """(x, y, radius px, colour, object) per light-giving object; the centre is the warm flame pixels' centroid, else the piece's
    top third."""
    out = []
    f = cfg.get('flame', {})
    for o in objs:
        sc = cfg.get('sources', {}).get(o['kind'])
        if not sc: continue
        im = o['im']
        pts = [(x, y) for y in range(im.h) for x in range(im.w) if _flame(im.px(x, y), f)]
        if pts and sc.get('centre', 'flame') == 'flame':
            cx = o['px'] + sum(p[0] for p in pts) / len(pts) + .5
            cy = o['py'] + sum(p[1] for p in pts) / len(pts) + .5
        else:
            cx, cy = o['px'] + im.w / 2, o['py'] + im.h / 3
        out.append((cx, cy, sc.get('radius', 4) * T, sc.get('colour', [255, 170, 80]), o, pts))
    return out


def level(d, r, bands, dither, bx, by):
    """The band strength at distance d from a source of radius r: quantised into flat steps; each edge is pushed by the Bayer
    threshold so the step dithers over `dither` * r instead of blurring."""
    t = d / r + (BAYER[by % 4][bx % 4] / 15 - 0.5) * dither
    for edge, s in bands:
        if t <= edge: return s
    return 0.0


def apply(out, ov, objs, cfg):
    """Light the composed map in place (out, and the over layer's opaque pixels the same way). Returns (light Img, report dict)."""
    PW, PH = out.w, out.h
    amb = cfg.get('ambient', [0.6, 0.6, 0.7])
    bands = cfg.get('bands', [[0.35, 1.0], [0.6, 0.72], [0.82, 0.45], [1.0, 0.22]])
    dither, gain, glow, rep = cfg.get('dither', 0.12), cfg.get('gain', 0.75), cfg.get('glow', 0.22), cfg.get('replace', 0.6)
    src = sources(objs, cfg)
    L = [0.0] * (PW * PH)
    C = [None] * (PW * PH)
    for cx, cy, r, col, o, _ in src:
        x0, x1 = max(0, int(cx - r) - 1), min(PW, int(cx + r) + 2)
        y0, y1 = max(0, int(cy - r) - 1), min(PH, int(cy + r) + 2)
        for Y in range(y0, y1):
            for X in range(x0, x1):
                d = ((X + .5 - cx) ** 2 + (Y + .5 - cy) ** 2) ** .5
                s = level(d, r, bands, dither, X, Y)
                i = Y * PW + X
                if s > L[i]: L[i], C[i] = s, col
    flames = set()
    for cx, cy, r, col, o, pts in src:
        flames |= {(o['px'] + x, o['py'] + y) for x, y in pts}
    light = Img(PW, PH)
    cache = {}

    def lit(c, i):
        s, col = L[i], C[i]
        key = (c, s, tuple(col) if col else None)
        if key not in cache:
            if s and col:
                cache[key] = bytes(min(255, round(c[k] * (amb[k] * (1 - s * rep) + s * gain * col[k] / 255) + s * glow * col[k])) for k in range(3))
            else:
                cache[key] = bytes(min(255, round(c[k] * amb[k])) for k in range(3))
        return cache[key]

    for i in range(PW * PH):
        X, Y = i % PW, i // PW
        if (X, Y) in flames: continue           # the flames keep their own bright colours
        out.buf[i * 4:i * 4 + 3] = lit(tuple(out.buf[i * 4:i * 4 + 3]), i)
        if ov.buf[i * 4 + 3]: ov.buf[i * 4:i * 4 + 3] = lit(tuple(ov.buf[i * 4:i * 4 + 3]), i)
        if L[i]:
            light.buf[i * 4:i * 4 + 3] = bytes(C[i])
            light.buf[i * 4 + 3] = round(L[i] * 255)
    return light, {'sources': [f'{o["name"]} ({o["kind"]}) at {cx:.0f},{cy:.0f} px, radius {r / T:g} tiles' for cx, cy, r, _, o, _ in src],
                   'ambient': amb, 'bands': bands}
