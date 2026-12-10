#!/usr/bin/env python3
"""paint_room.py: paint a whole room as ONE picture (author, 27 Nov, showing the first room runs: "Do you think it would be easier to
paint the rooms? like this?" then "I would suggest yes. Why complicate").

A room is rooms/<id>.json: its size in 16 px cells, the walls, the one door, and blocks (each piece of furniture: its cells
[x0, y0, x1, y1] inclusive, a flat colour for the plan, solid or not, its own words). The recipe:

  1. the block plan is drawn at 4x (64 px a cell): wall band on top (row 0 the wall's top, row 1 its face), side and bottom walls one
     cell thick with the doorway gap, the floor, one flat box per piece;
  2. Gemini (OpenRouter, the restyle stage's model and key) repaints the plan as one finished room, with the room's earlier machine run
     (r01, the contact sheet the author liked) as the style picture;
  3. the painting is box-reduced ONCE to exactly w*16 x h*16 (keyer.pixelate: no magenta to key in a full room, so the keyer only does
     the single reduction) and quantized to the room's own 128 colours (see reduce(): the shared r01 palette was tried and dropped).
The walk grid, counters, spots and over layer are marked afterwards from the painting (mark_room.py), never assumed from the plan.

    python3 art/machine/paint_room.py <id> <out dir> [--model google/gemini-3.1-flash-image] [--extra "words"]
Writes into <out dir>: plan.png (1x), plan-4x.png, painted.png (as returned), result.png (the room at game size), prompt.txt,
cost.jsonl (appended), run.json. Reads ~/Work/localAI/keys.json for the OpenRouter key (never printed); writes nothing else.
"""
import argparse, base64, json, os, subprocess, sys, time, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from pix import load, save  # noqa: E402
import keyer  # noqa: E402
from restyle import KEYS, ratio, path_of  # noqa: E402

T, Z = 16, 4
NAMES = {'#e6e0c8': 'cream', '#3c64a0': 'blue', '#8c2830': 'dark red', '#90c8e0': 'light blue', '#808080': 'grey',
         '#c06020': 'orange', '#d8a040': 'yellow-brown', '#e0c070': 'pale yellow', '#5a8040': 'green', '#40a060': 'bright green',
         '#b8a070': 'beige', '#9050a0': 'purple', '#a06030': 'rust brown', '#4a2c18': 'dark brown', '#202020': 'black',
         '#b07840': 'tan', '#40a0a0': 'teal', '#c03030': 'red', '#f0d040': 'bright yellow', '#c08850': 'light brown',
         '#d8c060': 'straw yellow'}
ANCHORS = ['out/rowan-house/r01/result.png', 'out/brass-kettle/r01/result.png', 'out/fenn-store/r01/result.png']


MUTE = 0.0   # --mute k: plan boxes are k of the way to the floor colour (a leaked box colour then reads as floor, not a patch)


def mix(a, b, k):
    a, b = [int(a[i:i + 2], 16) for i in (1, 3, 5)], [int(b[i:i + 2], 16) for i in (1, 3, 5)]
    return '#' + ''.join(f'{round(x + (y - x) * k):02x}' for x, y in zip(a, b))


def where(c, w, h):
    x0, y0, x1, y1 = c
    cx, cy = (x0 + x1 + 1) / 2 / w, (y0 + y1 + 1) / 2 / h
    col = 'left' if cx < 0.36 else 'right' if cx > 0.64 else 'centre'
    row = 'top' if cy < 0.36 else 'bottom' if cy > 0.64 else 'middle'
    return f'{row} {col}'


def plan(spec, out1, out4):
    w, h = spec['size']; wl = spec['walls']
    W, H = w * T * Z, h * T * Z
    cell = lambda x0, y0, x1, y1: f'{x0 * T * Z},{y0 * T * Z} {(x1 + 1) * T * Z - 1},{(y1 + 1) * T * Z - 1}'
    d = ['-fill', wl['floor'], '-draw', f'rectangle 0,0 {W - 1},{H - 1}',
         '-fill', wl['top'], '-draw', 'rectangle ' + cell(0, 0, w - 1, 0),
         '-fill', wl['face'], '-draw', 'rectangle ' + cell(1, 1, w - 2, 1),
         '-fill', wl['side'], '-draw', 'rectangle ' + cell(0, 0, 0, h - 1), '-draw', 'rectangle ' + cell(w - 1, 0, w - 1, h - 1),
         '-draw', 'rectangle ' + cell(0, h - 1, w - 1, h - 1)]
    if spec.get('door'):
        x, y = spec['door']['at']
        d += ['-fill', '#2a1a10', '-draw', 'rectangle ' + cell(x, y, x, y)]
    for o in spec.get('openings', []):   # a passage through a wall: the floor runs on (the Catacombs' halls, 5 Dec)
        a, b2 = o['at']
        box = {'top': (a, 0, b2, 1), 'bottom': (a, h - 1, b2, h - 1), 'left': (0, a, 0, b2), 'right': (w - 1, a, w - 1, b2)}[o['side']]
        d += ['-fill', wl['floor'], '-draw', 'rectangle ' + cell(*box)]
    for b in spec['blocks']:
        col = mix(b['col'], wl['face'] if b.get('wall') else wl['floor'], MUTE) if MUTE else b['col']
        d += ['-fill', col, '-stroke', '#000000', '-strokewidth', '6', '-draw', 'rectangle ' + cell(*b['cells']), '-stroke', 'none']
    subprocess.run(['magick', '-size', f'{W}x{H}', 'xc:black'] + d + [out4], check=True)
    subprocess.run(['magick', out4, '-filter', 'point', '-resize', f'{w * T}x{h * T}!', out1], check=True)


def prompt_for(spec):
    w, h = spec['size']
    parts = []
    for b in spec['blocks']:
        x0, y0, x1, y1 = b['cells']
        name = 'outlined box' if MUTE else NAMES.get(b['col'], b['col']) + ' box'
        parts.append(f"the {name} at the {where(b['cells'], w, h)} (columns {x0}-{x1}, rows {y0}-{y1}, {x1 - x0 + 1} x {y1 - y0 + 1} cells): {b['what']}")
    door = (f"The dark gap in the bottom wall is the room's only doorway, an open door leading out; keep it exactly there and that width. "
            if spec.get('door') else "The bottom wall is solid (an underground room with no outside door). ")
    if spec.get('openings'):
        sides = {'top': 'the top (back) wall, a passage leading away north', 'bottom': 'the bottom wall, a passage leading south',
                 'left': 'the left wall, a passage leading west', 'right': 'the right wall, a passage leading east'}
        door = ("Where the floor runs through a gap in a wall, that gap is an open stone archway with no door, a passage on to the next "
                "hall: keep each exactly where it is and that width, and keep every other stretch of wall solid. The gaps: "
                + '; '.join(f"{sides[o['side']]} ({'columns' if o['side'] in ('top', 'bottom') else 'rows'} {o['at'][0]}-{o['at'][1]})"
                            for o in spec['openings']) + ". ")
    return ("Two reference images. IMAGE 1 is the block plan of one room, seen from above, for a top-down pixel-art RPG; it is "
            f"{w} cells wide and {h} cells tall (one cell = one 16 px floor tile; the hero is about two cells tall). Every outlined box "
            "is one piece of furniture. Repaint IMAGE 1 as ONE finished picture of the whole room: " + spec['room'] + ". "
            "Keep from IMAGE 1 exactly: the room's outline and walls (the band along the top is the back wall: its top edge, then the "
            "wall's face; the side walls and the bottom wall are seen from above as thick wall tops), and every box's place and size: each "
            "piece fills its own box, no bigger and no smaller, and nothing is added on the open floor, which stays clear and walkable. "
            + door + "The pieces: " + '; '.join(parts) + ". IMAGE 2 is a room from the same game: paint in its style: the same warm "
            "palette, the same light, the same painterly 16-bit pixel-art look with clean dark outlines, the same 3/4 top-down view (like "
            "Pokemon FireRed interiors, but medieval European), so they clearly belong to one game. Do not copy IMAGE 2's furniture or "
            "layout. STRICT RULES: every piece square to the grid with its front face toward the viewer, straight edges, never rotated, "
            "never isometric or at an angle. Nothing hanging that looks like clothes or a body: no cloaks, coats, robes or fabric on "
            "pegs, no washing. No people, no animals, no text, no letters, no labels, no grid lines. The picture is the room only, "
            "filling the frame edge to edge, no border, no margin." + (' ' + spec['extra'] if spec.get('extra') else ''))


def call(prompt, refs, model, aspect, out, size=None):
    key = json.load(open(KEYS))['OPENROUTER_API_KEY']
    b64 = lambda f: 'data:image/png;base64,' + base64.b64encode(open(f, 'rb').read()).decode()
    content = [{'type': 'text', 'text': prompt}] + [{'type': 'image_url', 'image_url': {'url': b64(r)}} for r in refs]
    body = json.dumps({'model': model, 'modalities': ['image', 'text'], 'messages': [{'role': 'user', 'content': content}],
                       'image_config': dict({'aspect_ratio': aspect}, **({'image_size': size} if size else {})), 'usage': {'include': True}}).encode()
    req = urllib.request.Request('https://openrouter.ai/api/v1/chat/completions', data=body,
                                 headers={'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json'})
    t = time.time()
    rec = {'ts': time.strftime('%Y-%m-%dT%H:%M:%S'), 'what': 'paint_room ' + os.path.basename(os.path.dirname(out) or '.'),
           'model': model, 'refs': refs, 'cost_usd': 0.0}
    try:
        d = json.load(urllib.request.urlopen(req, timeout=300))
    except Exception as e:
        rec['error'] = str(e)[:160]; return False, rec
    rec['cost_usd'] = float(d.get('usage', {}).get('cost') or 0.07)
    rec['secs'] = round(time.time() - t, 1)
    imgs = (d.get('choices') or [{}])[0].get('message', {}).get('images') or []
    if not imgs:
        rec['error'] = 'no image in the reply'; return False, rec
    open(out, 'wb').write(base64.b64decode(imgs[0]['image_url']['url'].split(',', 1)[1]))
    rec['file'] = out
    return True, rec


def palette(out_png):
    """The shared room palette: the colours of the three r01 rooms (the contact sheet), reduced together to 96."""
    if not os.path.exists(out_png):
        subprocess.run(['magick'] + [os.path.join(HERE, a) for a in ANCHORS] + ['+append', '+dither', '-colors', '96', '-unique-colors',
                                                                                   out_png], check=True)
    return out_png


COLOURS = 128


def reduce(painted, w, h, out, pal=None):
    """Box-reduce ONCE to the game size (keyer.pixelate, every pixel opaque, no outline), then quantize to the room's own COLOURS
    colours (no dither). The shared r01 palette (`palette()`) was tried first, 27 Nov: remapping to it turned the book spines, the
    apples and the cellar's greys brown (the r01 rooms are almost all browns), so each room keeps its own colours; the rooms match
    through the one style picture, not a palette."""
    im = load(painted)
    for i in range(im.w * im.h): im.buf[i * 4 + 3] = 255
    save(keyer.pixelate(im, w * T, h * T, outline=None, palette=None, fit=False), out)
    subprocess.run(['magick', out, '+dither', '-colors', str(COLOURS), out], check=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('id'); ap.add_argument('out')
    ap.add_argument('--model', default='google/gemini-3.1-flash-image')
    ap.add_argument('--extra', default='')
    ap.add_argument('--mute', type=float, default=0.0, help='plan boxes this far toward the floor colour (0..1)')
    ap.add_argument('--reduce-only', action='store_true', help='re-reduce an existing painted.png (no call)')
    a = ap.parse_args()
    spec = json.load(open(os.path.join(HERE, 'rooms', a.id + '.json')))
    if a.extra: spec['extra'] = a.extra
    global MUTE
    MUTE = a.mute
    w, h = spec['size']
    os.makedirs(a.out, exist_ok=True)
    p1, p4, painted, result = (os.path.join(a.out, f) for f in ('plan.png', 'plan-4x.png', 'painted.png', 'result.png'))
    pal = None
    if not a.reduce_only:
        plan(spec, p1, p4)
        anchor4 = os.path.join(a.out, 'anchor-4x.png')
        subprocess.run(['magick', path_of(spec['anchor']), '-filter', 'point', '-resize', '400%', anchor4], check=True)
        prompt = prompt_for(spec)
        open(os.path.join(a.out, 'prompt.txt'), 'w').write(prompt + '\n')
        ok, rec = call(prompt, [p4, anchor4], a.model, ratio(w, h), painted)
        rec['prompt_file'] = os.path.join(a.out, 'prompt.txt')
        with open(os.path.join(a.out, 'cost.jsonl'), 'a') as f: f.write(json.dumps(rec) + '\n')
        print(json.dumps({k: rec.get(k) for k in ('cost_usd', 'secs', 'error')}))
        if not ok: sys.exit(1)
        json.dump({'area': a.id, 'map': a.id, 'room': os.path.join(HERE, 'rooms', a.id + '.json'), 'size': [w, h], 'model': a.model,
                   'anchor': spec['anchor'], 'painted_whole': True, 'mute': a.mute, 'extra': a.extra, 'created': time.strftime('%Y-%m-%dT%H:%M:%S')},
                  open(os.path.join(a.out, 'run.json'), 'w'), indent=1)
    reduce(painted, w, h, result, pal)
    print(result)


if __name__ == '__main__':
    main()
