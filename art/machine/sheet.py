#!/usr/bin/env python3
"""sheet.py: a whole set of small pieces in ONE Gemini picture (2K, landscape), in the style of reference pictures of the set, then cut
apart into one picture per piece for picking (DESIGN.md stage 3c).

Author, 26 Nov: "generate little plots of crops and land ... Also random animals, carts, food stalls and market stands (mostly to fill
empty space). Same approach. In my experience a 2k standard landscape has the most area in Gemini so you can ask in a single generation
to create an entire set and pick what works."

  python3 art/machine/sheet.py <list.json> <out_dir>            (generate once, cut, contact sheet)
  python3 art/machine/sheet.py pick <out_dir> <picks.json> <region>   (the picked pieces at game size)
list.json: {"refs": ["machine:regions/refs/x.png", ...], "refs_what": "...", "style": "...", "items": ["a cabbage patch", ...],
            "aspect_ratio": "16:9", "image_size": "2K", "model": "google/gemini-3.1-flash-image"}
Writes out_dir/sheet.png (as returned), out_dir/cut/NN.png (each piece on transparent, as drawn), out_dir/contact.png (the pieces
numbered, for picking), out_dir/cut.json (box of each piece in the sheet), and a line in out_dir/cost.jsonl. The OpenRouter key is read
from ~/Work/localAI/keys.json (never printed). Pixelating a picked piece to its footprint is restyle.pixelate (same palette, outline).
"""
import base64, json, os, subprocess, sys, time, urllib.request

from pix import load, save, Img
from restyle import path_of, KEYS


def prompt_for(L):
    items = '; '.join(f'({i + 1}) {t}' for i, t in enumerate(L['items']))
    return ("A sprite sheet for a top-down 16-bit pixel-art RPG (three-quarter top-down view, every object square to the grid with its front "
            "facing the viewer, never rotated, never isometric). The reference images are " + L.get('refs_what', 'pieces of the same game')
            + ": draw every object in exactly their style: " + L['style'] + ", the same lighting from the upper left, the same painterly "
            "pixel-art look with clean dark outlines, so everything belongs to one set. Draw these objects, each ONE time, each complete and "
            "separate, spread in neat rows across the whole picture with clear empty space around every object (no object touching another): "
            + items + ". Keep their sizes true to each other (a hen much smaller than a cart, a crop plot wider than a stall). Humble, plain and "
            "old, made by town hands in the 1300s. Background: flat solid pure magenta (#FF00FF) everywhere between the objects. No ground "
            "under them, no grass, no shadows on the ground, no text, no labels, no numbers, no frames.")


def generate(L, out):
    key = json.load(open(KEYS))['OPENROUTER_API_KEY']
    b64 = lambda f: 'data:image/png;base64,' + base64.b64encode(open(f, 'rb').read()).decode()
    prompt = prompt_for(L)
    model = L.get('model', 'google/gemini-3.1-flash-image')
    content = [{'type': 'text', 'text': prompt}] + [{'type': 'image_url', 'image_url': {'url': b64(path_of(r))}} for r in L['refs']]
    body = json.dumps({'model': model, 'modalities': ['image', 'text'], 'messages': [{'role': 'user', 'content': content}],
                       'image_config': {'aspect_ratio': L.get('aspect_ratio', '16:9'), 'image_size': L.get('image_size', '2K')},
                       'usage': {'include': True}}).encode()
    req = urllib.request.Request('https://openrouter.ai/api/v1/chat/completions', data=body,
                                 headers={'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json'})
    t = time.time()
    d = json.load(urllib.request.urlopen(req, timeout=400))
    imgs = d['choices'][0]['message'].get('images') or []
    rec = {'ts': time.strftime('%Y-%m-%dT%H:%M:%S'), 'what': 'sheet', 'model': model, 'refs': L['refs'], 'prompt': prompt,
           'cost_usd': float(d.get('usage', {}).get('cost') or 0), 'secs': round(time.time() - t, 1), 'ok': bool(imgs)}
    open(os.path.join(out, 'cost.jsonl'), 'a').write(json.dumps(rec) + '\n')
    if not imgs: sys.exit('no image in the reply')
    open(os.path.join(out, 'sheet.png'), 'wb').write(base64.b64decode(imgs[0]['image_url']['url'].split(',', 1)[1]))
    return rec


def cut(out, min_px=24, merge=3):
    """Pieces = groups of non-magenta pixels; groups closer than `merge` px are one piece (a hen beside its coop stays separate only if
    Gemini left a gap). Magenta is cleared with a colour distance, not a flood, so pockets inside a piece clear too."""
    src = os.path.join(out, 'sheet.png')
    png = os.path.join(out, 'sheet-rgba.png')
    import keyer
    im = keyer.finish(keyer.key(load(src)))      # the shared keyer (27 Nov), in place of `-fuzz 22% -transparent #FF00FF`
    save(im, png)
    W, H, B = im.w, im.h, im.buf
    on = bytearray(1 if B[i * 4 + 3] > 0 else 0 for i in range(W * H))
    # grow by `merge` px (cheap box dilation on a 1/merge grid), label the grid, map pixels to labels
    gw, gh = -(-W // merge), -(-H // merge)
    grid = [0] * (gw * gh)
    for y in range(H):
        for x in range(W):
            if on[y * W + x]: grid[(y // merge) * gw + x // merge] = 1
    lab, n = [0] * (gw * gh), 0
    for s in range(gw * gh):
        if grid[s] and not lab[s]:
            n += 1; st = [s]; lab[s] = n
            while st:
                c = st.pop(); cx, cy = c % gw, c // gw
                for dx in (-1, 0, 1):
                    for dy in (-1, 0, 1):
                        x2, y2 = cx + dx, cy + dy
                        if 0 <= x2 < gw and 0 <= y2 < gh:
                            k = y2 * gw + x2
                            if grid[k] and not lab[k]: lab[k] = n; st.append(k)
    boxes = {}
    for y in range(H):
        for x in range(W):
            if on[y * W + x]:
                l = lab[(y // merge) * gw + x // merge]
                b = boxes.setdefault(l, [x, y, x, y])
                b[0], b[1], b[2], b[3] = min(b[0], x), min(b[1], y), max(b[2], x), max(b[3], y)
    pieces = sorted([b for b in boxes.values() if b[2] - b[0] >= min_px and b[3] - b[1] >= min_px], key=lambda b: (b[1] // 120, b[0]))
    os.makedirs(os.path.join(out, 'cut'), exist_ok=True)
    meta = []
    for i, (x0, y0, x1, y1) in enumerate(pieces, 1):
        p = os.path.join(out, 'cut', f'{i:02d}.png')
        save(im.crop(x0, y0, x1 - x0 + 1, y1 - y0 + 1), p)
        meta.append({'n': i, 'file': f'cut/{i:02d}.png', 'box': [x0, y0, x1, y1]})
    json.dump(meta, open(os.path.join(out, 'cut.json'), 'w'), indent=1)
    lab_args = sum([['-label', str(m['n']), os.path.join(out, m['file'])] for m in meta], [])
    subprocess.run(['magick', 'montage'] + lab_args + ['-background', '#8a8a8a', '-pointsize', '18', '-geometry', '160x160>+6+6', '-tile', '10x',
                    os.path.join(out, 'contact.png')], check=True)
    return meta


def palette(out, region_palette, n=40):
    """The sheet's own n colours (crops, animals, cloth) added to the region's palette, so greens and reds survive the remap."""
    own = os.path.join(out, 'sheet-colors.png')
    subprocess.run(['magick', os.path.join(out, 'sheet.png'), '-fuzz', '22%', '-fill', 'black', '-opaque', '#FF00FF', '+dither', '-colors',
                    str(n + 1), '-unique-colors', own], check=True)
    pal = os.path.join(out, 'palette.png')
    subprocess.run(['magick', region_palette, own, '+append', '+repage', pal], check=True)
    return pal


def pick(out, picks, region_name):
    """picks: {"<n>": "<catalogue kind>"}. Each picked piece is cropped from the sheet (magenta kept, so cut='all' clears it), shrunk
    to fit its kind's footprint and remapped to the region palette plus the sheet's colours. Writes out/pixel/NN.png, out/picked.json."""
    from catalogue import sizes, region, LIB
    import restyle
    SZ, cfg = sizes(), region(region_name)['restyle']
    meta = {m['n']: m for m in json.load(open(os.path.join(out, 'cut.json')))}
    pal = palette(out, restyle.path_of(cfg['palette']))
    os.makedirs(os.path.join(out, 'pixel'), exist_ok=True); os.makedirs(os.path.join(out, 'tmp'), exist_ok=True)
    res = {}
    for n, v in sorted(((int(a), b) for a, b in picks.items())):
        kind, want_h = (v, None) if isinstance(v, str) else (v['kind'], v.get('h'))
        x0, y0, x1, y1 = meta[n]['box']; pad = 6
        crop = os.path.join(out, 'tmp', f'{n:02d}.png')
        subprocess.run(['magick', os.path.join(out, 'sheet.png'), '-crop', f'{x1 - x0 + 1 + 2 * pad}x{y1 - y0 + 1 + 2 * pad}+{x0 - pad}+{y0 - pad}',
                        '+repage', crop], check=True)
        s = SZ[kind]
        # the sizing rule: the piece's height in Rowan's heights (picks may give {"kind": k, "h": 0.25}, else the middle of hero_h),
        # never wider or taller than the footprint
        hero = json.load(open(os.path.join(LIB, 'sizes.json'))).get('scale', {}).get('hero_px', 37)
        want = want_h if want_h else (sum(s['hero_h']) / 2 if s.get('hero_h') else None)
        th = min(s['h'] * 16, round(want * hero)) if want else s['h'] * 16
        im = restyle.pixelate(cfg, crop, s['w'] * 16, th, os.path.join(out, 'pixel', f'{n:02d}.png'), cut='all', palette=pal)
        res[n] = {'kind': kind, 'file': f'pixel/{n:02d}.png', 'size': [im.w, im.h]}
    json.dump(res, open(os.path.join(out, 'picked.json'), 'w'), indent=1)
    return res


if __name__ == '__main__':
    if sys.argv[1] == 'pick':          # sheet.py pick <out_dir> <picks.json> <region>
        r = pick(sys.argv[2], json.load(open(sys.argv[3])), sys.argv[4]); print(len(r), 'pieces picked')
        sys.exit(0)
    lst, out = sys.argv[1:3]
    os.makedirs(out, exist_ok=True)
    L = json.load(open(lst))
    if not os.path.exists(os.path.join(out, 'sheet.png')):
        r = generate(L, out); print('sheet', r['cost_usd'], r['secs'])
    m = cut(out); print(len(m), 'pieces; contact', os.path.join(out, 'contact.png'))
