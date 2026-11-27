#!/usr/bin/env python3
"""charsheet.py: a character's poses in ONE Gemini picture (2K, landscape), laid out as a fixed grid of rows (one row per facing or
action) and columns (frames), then cut cell by cell, scaled once for the whole sheet to the sizing rule (Rowan = 37 px tall), aligned on
the feet, put on one shared palette and written as game frames (48 x 48, feet at y 44, centred) with a preview GIF per row.

Author, 26 Nov: "redesign the main character with this Gemini approach ... lots of animation as he is what you see all the time. So
walking poses etc. Even some slight movement when he is standing for a while ... a generation engine that also creates in a single image
a lot of poses that we can wire into animations".

  python3 art/characters/charsheet.py <spec.json> <out_dir>          (generate once, then cut)
  python3 art/characters/charsheet.py --cut <spec.json> <out_dir>    (cut again only)
spec.json: {"who": "...", "look": "...", "refs": [png, ...], "refs_what": "...", "style": "...",
            "rows": [{"name": "walk-down", "frames": 8, "what": "..."}], "cols": 8, "height_px": 37, "frame": 48, "feet_y": 44,
            "colors": 32, "aspect_ratio": "16:9", "image_size": "2K", "model": "google/gemini-3.1-flash-image"}
The OpenRouter key is read from ~/Work/localAI/keys.json (never printed). Writes only inside out_dir.
"""
import base64, json, os, subprocess, sys, time, urllib.request

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'machine'))
from pix import load, save, Img

KEYS = os.path.expanduser('~/Work/localAI/keys.json')


def prompt_for(S):
    rows = ' '.join(f'Row {i + 1}: {r["what"]} ({r.get("frames", S["cols"])} frames).' for i, r in enumerate(S['rows']))
    return ("A character sprite sheet for a top-down 16-bit pixel-art RPG (three-quarter top-down view, like the classic SNES and GBA "
            "RPGs). The character: " + S['who'] + ". " + S['look'] + ". The reference images are " + S['refs_what'] + "; keep exactly the "
            "same character, face, hair, clothes and colours in every frame, and draw in this style: " + S['style'] + ". Layout: a strict "
            f"grid of {len(S['rows'])} rows and {S['cols']} columns, every cell the same size, the character the same size in every cell, "
            "standing on the same ground line at the bottom of each cell, centred, full body from head to feet, never cut off. Each row is "
            "one animation, read left to right, frames evenly spaced in time so the row loops smoothly. " + rows + " Small differences "
            "between neighbouring frames (only what moves changes), clean dark outline, no motion blur. Background: flat solid pure magenta "
            "(#FF00FF) everywhere, no grid lines, no shadows on the ground, no text, no labels, no numbers.")


def generate(S, out):
    key = json.load(open(KEYS))['OPENROUTER_API_KEY']
    b64 = lambda f: 'data:image/png;base64,' + base64.b64encode(open(os.path.expanduser(f), 'rb').read()).decode()
    prompt = prompt_for(S)
    model = S.get('model', 'google/gemini-3.1-flash-image')
    content = [{'type': 'text', 'text': prompt}] + [{'type': 'image_url', 'image_url': {'url': b64(r)}} for r in S['refs']]
    body = json.dumps({'model': model, 'modalities': ['image', 'text'], 'messages': [{'role': 'user', 'content': content}],
                       'image_config': {'aspect_ratio': S.get('aspect_ratio', '16:9'), 'image_size': S.get('image_size', '2K')},
                       'usage': {'include': True}}).encode()
    req = urllib.request.Request('https://openrouter.ai/api/v1/chat/completions', data=body,
                                 headers={'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json'})
    t = time.time()
    d = json.load(urllib.request.urlopen(req, timeout=400))
    imgs = d['choices'][0]['message'].get('images') or []
    rec = {'ts': time.strftime('%Y-%m-%dT%H:%M:%S'), 'what': 'character sheet', 'model': model, 'refs': S['refs'], 'prompt': prompt,
           'cost_usd': float(d.get('usage', {}).get('cost') or 0), 'secs': round(time.time() - t, 1), 'ok': bool(imgs)}
    open(os.path.join(out, 'cost.jsonl'), 'a').write(json.dumps(rec) + '\n')
    if not imgs: sys.exit('no image in the reply')
    open(os.path.join(out, 'sheet.png'), 'wb').write(base64.b64decode(imgs[0]['image_url']['url'].split(',', 1)[1]))
    return rec


def bbox(im):
    xs, ys = [], []
    for y in range(im.h):
        for x in range(im.w):
            if im.buf[(y * im.w + x) * 4 + 3] > 127: xs.append(x); ys.append(y)
    return (min(xs), min(ys), max(xs), max(ys)) if xs else None


def mode_reduce(im, k):
    """Each target pixel = the most common opaque colour of its source block (transparent when under half the block is opaque)."""
    import collections
    W, H, B = im.w, im.h, im.buf
    w, h = max(1, round(W * k)), max(1, round(H * k))
    o = Img(w, h)
    for ty in range(h):
        y0 = int(ty * H / h); y1 = max(y0 + 1, int((ty + 1) * H / h))
        for tx in range(w):
            x0 = int(tx * W / w); x1 = max(x0 + 1, int((tx + 1) * W / w))
            cnt = collections.Counter(); n = 0
            for y in range(y0, y1):
                row = y * W
                for x in range(x0, x1):
                    i = (row + x) * 4; n += 1
                    if B[i + 3] > 127: cnt[bytes(B[i:i + 3])] += 1
            if sum(cnt.values()) * 2 > n:
                j = (ty * w + tx) * 4; o.buf[j:j + 3] = cnt.most_common(1)[0][0]; o.buf[j + 3] = 255
    return o


def cut(S, out):
    """Cells by the grid; in each cell the largest body of non-magenta pixels; one scale for the whole sheet (the median frame height
    -> height_px); feet on feet_y, centred on the body's lower half; one palette for all frames; 1 px outline."""
    src = os.path.join(out, 'sheet-rgba.png')
    subprocess.run(['magick', os.path.join(out, 'sheet.png'), '-alpha', 'set', '-fuzz', '22%', '-transparent', '#FF00FF', src], check=True)
    # Gemini sometimes paints the cells another flat colour (lavender, white) inside magenta grid lines: a colour covering over a
    # fifth of the sheet is background too
    hist = subprocess.run(['magick', src, '-alpha', 'off', '-colors', '16', '-format', '%c', 'histogram:info:-'], capture_output=True, text=True).stdout
    tot, best = 0, None
    for line in hist.splitlines():
        try:
            n = int(line.split(':')[0]); hexc = line.split('#')[1][:6]
        except (ValueError, IndexError):
            continue
        tot += n
        if best is None or n > best[0]: best = (n, hexc)
    if best and best[0] > 0.2 * tot:
        r_, g_, b_ = (int(best[1][i:i + 2], 16) for i in (0, 2, 4))
        if r_ + g_ + b_ > 450:      # light flat cells only, never a dark figure colour
            subprocess.run(['magick', src, '-fuzz', '9%', '-transparent', '#' + best[1], src], check=True)
            print('cell background', '#' + best[1], 'cleared')
    im = load(src)
    R, C = len(S['rows']), S['cols']
    W, H, B = im.w, im.h, im.buf
    # grid lines Gemini sometimes draws anyway: whole columns / rows that are mostly dark become background
    dark = lambda i: B[i + 3] and ((B[i] < 60 and B[i + 1] < 60 and B[i + 2] < 60)      # black lines
                                   or (B[i] > 70 and B[i + 2] > 70 and B[i + 1] < 0.6 * min(B[i], B[i + 2])))   # purple / pink lines
    for x in range(W):
        if sum(dark((y * W + x) * 4) for y in range(H)) > 0.6 * H:
            for y in range(H): B[(y * W + x) * 4 + 3] = 0
    for y in range(H):
        if sum(dark((y * W + x) * 4) for x in range(W)) > 0.6 * W:
            for x in range(W): B[(y * W + x) * 4 + 3] = 0
    for i in range(0, W * H * 4, 4):
        if B[i + 3] and B[i] > 150 and B[i + 2] > 150 and B[i + 1] < 0.45 * min(B[i], B[i + 2]): B[i + 3] = 0
    occ = lambda x, y: B[(y * W + x) * 4 + 3] > 127
    rowhas = [any(occ(x, y) for x in range(0, W, 2)) for y in range(H)]
    bands, y = [], 0
    while y < H:                                   # rows of the sheet = bands of lines with something drawn, split by empty lines
        if rowhas[y]:
            y0 = y
            while y < H and rowhas[y]: y += 1
            if y - y0 > H / (R * 4): bands.append((y0, y))
        y += 1
    cells = {}
    for r, (y0, y1) in enumerate(bands):
        colhas = [any(occ(x, yy) for yy in range(y0, y1, 2)) for x in range(W)]
        x, c = 0, 0
        while x < W:
            if colhas[x]:
                x0 = x
                while x < W and (colhas[x] or any(colhas[x:x + 4])): x += 1
                if x - x0 > W / (C * 6):
                    cell = im.crop(x0, y0, x - x0, y1 - y0)
                    b = bbox(cell)
                    if b: cells[(r, c)] = (cell, b); c += 1
            x += 1
    print('rows found', len(bands), 'frames per row', [sum(1 for k in cells if k[0] == r) for r in range(len(bands))])
    if S.get('assign'):      # after looking at the sheet: {"name": [band, first, last]} (Gemini picks its own counts; the agent maps them)
        new, rows = {}, []
        for i, (name, spec) in enumerate(S['assign'].items()):
            if isinstance(spec[0], list):          # [[band, col], ...] picked across rows
                picks = [tuple(x) for x in spec]
            else:
                band, cols = (spec[0], spec[1]) if isinstance(spec[1], list) else (spec[0], list(range(spec[1], spec[2] + 1)))
                picks = [(band, c) for c in cols]
            src = next((r for r in S['rows'] if r['name'] == name), {'name': name})
            rows.append(src)
            for j, bc in enumerate(picks):
                if bc in cells: new[(i, j)] = cells[bc]
        cells, S = new, dict(S, rows=rows)
        R = len(rows)
    hs = sorted(v[1][3] - v[1][1] + 1 for v in cells.values() if v)
    k = S.get('height_px', 37) / hs[len(hs) // 2]
    F, FY = S.get('frame', 48), S.get('feet_y', 44)
    os.makedirs(os.path.join(out, 'tmp'), exist_ok=True); os.makedirs(os.path.join(out, 'frames'), exist_ok=True)
    smalls = []
    for (r, c), (cell, (bx0, by0, bx1, by1)) in sorted((k, v) for k, v in cells.items() if v):
        body = cell.crop(bx0, by0, bx1 - bx0 + 1, by1 - by0 + 1)
        lower = body.crop(0, body.h // 2, body.w, body.h - body.h // 2)
        lb = bbox(lower) or (0, 0, body.w - 1, 0)
        cx = (lb[0] + lb[2]) / 2                                   # the legs' centre, not the arms' (a swinging arm shifts the box)
        p = os.path.join(out, 'tmp', f'{r}-{c}.png'); save(body, p)
        smalls.append(((r, c), p, round(cx * k)))
    # the reduction (author, 26 Nov: "the pixeleted resolution is a bit poor" -> "Lets try 1"): colours fixed FIRST on the full-size
    # bodies, then each game pixel takes the MOST COMMON colour of its block (an average mixes neighbouring colours into mud), the
    # outline last. S["reduce"] = "box" keeps the old averaging.
    pal = os.path.join(out, 'palette.png')
    subprocess.run(['magick'] + [p for _, p, _ in smalls] + ['-background', 'none', '+append', '-alpha', 'off', '+dither', '-colors',
                    str(S.get('colors', 24)), '-unique-colors', pal], check=True)
    remap = lambda a, b: subprocess.run(['magick', a, '(', '+clone', '-alpha', 'extract', ')', '(', '-clone', '0', '-alpha', 'off', '+dither', '-remap',
                                         pal, ')', '-delete', '0', '+swap', '-compose', 'CopyOpacity', '-composite', b], check=True)
    for (r, c), p, cx in smalls:
        q = p.replace('.png', '-q.png')
        if S.get('reduce') == 'box':
            body = load(p); w, h = max(1, round(body.w * k)), max(1, round(body.h * k)); s2 = p.replace('.png', '-s.png')
            subprocess.run(['magick', p, '-filter', 'Box', '-resize', f'{w}x{h}!', '-channel', 'A', '-threshold', '50%', '+channel', s2], check=True)
            remap(s2, q)
        else:
            full = p.replace('.png', '-pal.png'); remap(p, full)
            save(mode_reduce(load(full), k), q)
        sm = load(q)
        fr = Img(F, F)
        ox, oy = F // 2 - cx, FY + 1 - sm.h
        for y in range(sm.h):
            for x in range(sm.w):
                i = (y * sm.w + x) * 4
                if sm.buf[i + 3] > 127 and 0 <= ox + x < F and 0 <= oy + y < F:
                    j = ((oy + y) * F + ox + x) * 4
                    fr.buf[j:j + 3] = sm.buf[i:i + 3]; fr.buf[j + 3] = 255
        B = fr.buf
        solid = lambda x, y: 0 <= x < F and 0 <= y < F and B[(y * F + x) * 4 + 3]
        edge = [(x, y) for y in range(F) for x in range(F) if solid(x, y) and not all(solid(a, b) for a, b in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))]
        for x, y in edge: B[(y * F + x) * 4:(y * F + x) * 4 + 3] = bytes((40, 36, 40))
        save(fr, os.path.join(out, 'frames', f'{S["rows"][r]["name"]}-{c}.png'))
    # mirrored rows: {"name": "right", "mirror": "left"} is the left row flipped (no generation needed)
    for row in S.get('mirrors', []):
        n = 0
        while os.path.exists(os.path.join(out, 'frames', f'{row["mirror"]}-{n}.png')):
            subprocess.run(['magick', os.path.join(out, 'frames', f'{row["mirror"]}-{n}.png'), '-flop', os.path.join(out, 'frames', f'{row["name"]}-{n}.png')], check=True)
            cells[(len(S['rows']) + S['mirrors'].index(row), n)] = None; n += 1
    S = dict(S, rows=S['rows'] + [dict(r, frames=99) for r in S.get('mirrors', [])])
    # previews: each row as a strip and a GIF (4x), and all rows as one contact sheet
    rows = []
    for r, row in enumerate(S['rows']):
        fs = [os.path.join(out, 'frames', f'{row["name"]}-{c}.png') for c in range(max(C, 16)) if (r, c) in cells]
        if not fs: continue
        strip = os.path.join(out, 'tmp', f'strip-{r}.png')
        subprocess.run(['magick'] + fs + ['-background', 'none', '+append', strip], check=True); rows.append(strip)
        subprocess.run(['magick', '-dispose', 'background', '-delay', str(row.get('delay', 12))] + fs + ['-filter', 'point', '-resize', '400%',
                        '-loop', '0', os.path.join(out, f'{row["name"]}.gif')], check=True)
    subprocess.run(['magick'] + rows + ['-background', '#7a9a5a', '-gravity', 'west', '-append', '-alpha', 'remove', '-filter', 'point',
                    '-resize', '400%', os.path.join(out, 'frames.png')], check=True)
    json.dump({'scale': k, 'cells': len(cells), 'median_h': hs[len(hs) // 2]}, open(os.path.join(out, 'cut.json'), 'w'), indent=1)
    return len(cells), k


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if a != '--cut']
    S = json.load(open(args[0])); out = args[1]; os.makedirs(out, exist_ok=True)
    if '--cut' not in sys.argv and not os.path.exists(os.path.join(out, 'sheet.png')):
        r = generate(S, out); print('sheet', r['cost_usd'], r['secs'])
    n, k = cut(S, out); print(n, 'frames, scale', round(k, 4), '->', os.path.join(out, 'frames.png'))
