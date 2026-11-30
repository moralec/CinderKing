#!/usr/bin/env python3
"""paint_whole.py: the whole of Brindlemere (64 x 44 tiles) painted in ONE call, the section test's recipe (paint_section.py v3) at
the model's highest resolution. A TEST for the author's eyes (27 Nov: "One picture potentially in 4K could be used for the entire
map, no?"): nothing goes into game-v2.

IMAGE 1 = the current map as the player sees it (ground + over), padded by one mirrored tile column each side to 66 x 44 (exactly
3:2, Gemini's closest aspect to 64:44), shown at 4x; IMAGE 2 = the v3 section as painted (the approved-looking outdoor test);
IMAGES 3-4 = the approved painted rooms (Kettle p04, Rowan p03, at 4x); IMAGE 5 = the box cover. One Gemini 3.1 Flash Image call
via OpenRouter with image_config image_size (4K), then the pad is cropped off and paint_room.reduce reduces once to 1024 x 704.

    python3 board/designs/painted-map-test/whole-map/paint_whole.py <run> [--size 4K] [--reduce-only]
"""
import argparse, base64, json, os, subprocess, sys, time, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..'))
sys.path.insert(0, os.path.join(ROOT, 'art', 'machine'))
import paint_room  # noqa: E402
from restyle import KEYS  # noqa: E402

MAPS = os.path.join(ROOT, 'game-v2', 'assets', 'maps')
V3 = os.path.join(ROOT, 'board/designs/painted-map-test/runs/v3/painted.png')
ROOMS = [os.path.join(ROOT, 'art/machine/out/brass-kettle/p04/result.png'), os.path.join(ROOT, 'art/machine/out/rowan-house/p03/result.png')]
COVER = os.path.join(ROOT, 'story/art/cinder-king-cover.png')
T, W, H, PAD = 16, 64, 44, 1

PROMPT = (
    "Five reference images. IMAGE 1 is the plan: the whole village of Brindlemere, seen from above, for a top-down pixel-art RPG; it "
    "is 66 cells wide and 44 cells tall (one cell = one 16 px ground tile; the hero is about two cells tall). Its layout is approved "
    "and must not change. Repaint IMAGE 1 as ONE finished picture of the same place: a quiet English Cotswold village in late summer. "
    "What is in it, all where IMAGE 1 has it: a ring of round trees closing the village in on every side; a thatched barn with hay "
    "bales at the top left; two wheat fields inside dry-stone walls along the top; a grey stone chapel with a small bell tower and "
    "an arched door at the top middle; honey-coloured stone cottages with thatched or slate roofs, each with its own door, windows "
    "and chimneys; a large three-storey stone inn with dormer windows, a cart and barrels at its door; a shop with a red awning and "
    "crates of goods; a little roofed stone well; the duck pond with reed clumps, and the stream running out of it straight down to "
    "the bottom edge; a stone watermill with its wooden waterwheel on the stream; a small walled garden; a ruined roofless stone "
    "building at the bottom right; a wooden gate in a stone wall with a signpost at the right; wooden signposts; the dirt roads "
    "joining them all and leaving the picture at the left, top, bottom and right. Keep from IMAGE 1 exactly, in position: every "
    "building's outline, roof, walls, door and windows where they are and the same size, and every building's style exactly as it "
    "is: Cotswold honey stone and golden thatch (and the slate roofs where IMAGE 1 has slate), never half-timbered, never with "
    "black-and-white beams; the roads on exactly the same course and the same width; the pond's shape and shoreline (every bend and "
    "inlet in the same place) and the stream; the reed clumps, trees, fences, walls, wells and benches where they are; the edges of "
    "the picture cut things exactly where IMAGE 1 cuts them. Only the painting changes: richer grass with soft variation and small "
    "flowers, the roads as packed earth with a soft natural edge, the water with a reedy, muddy bank, thatch and stone with depth "
    "and light. The water reflects only sky and a little of the reeds at its edge: no reflection of any building, tree or bench in "
    "the pond. IMAGE 2 is a section of this same village already painted in the target style (approved): match its look exactly. "
    "IMAGES 3 and 4 are two rooms from the same game, painted whole and approved: paint in their style: the same warm palette, the "
    "same light from the upper left, the same painterly 16-bit pixel-art look with clean dark outlines, the same 3/4 top-down view "
    "(fronts of buildings toward the viewer, roofs seen from above, like Pokemon FireRed towns, but medieval English). IMAGE 5 is "
    "the game's box cover: take its colour and mood for the outdoors (golden light, deep greens, warm stone), not its view or "
    "composition. Do not copy anything from IMAGES 2-5. STRICT RULES: every building square to the grid with its front face toward "
    "the viewer, never rotated, never isometric or at an angle. Nothing hanging: no washing lines, no clothes, no cloth or fabric "
    "hung up anywhere. No people, no animals (leave out the ducks, the cow, the sheep and the cat), no text, no letters, no grid "
    "lines. The picture is the village only, filling the frame edge to edge, no border, no margin. Paint it a little brighter and "
    "more storybook, closer to IMAGE 5's colours, with a few wildflowers along the roads and the pond bank, but the same layout.")
# added after w1 (w1 kept the sheep in the little walled garden, turned the stream's mouth into a waterfall, and rounded the pond):
EXTRA = {
    'w1': '',
    'w2': (" Also: the little walled garden right of the middle cottage is empty, no sheep in it or anywhere. The stream is flat, calm "
           "water at the pond's level all the way down, no waterfall, no rapids, no white water. Be strict about the pond: keep "
           "IMAGE 1's angular, stepped shoreline with every corner where it is, the wide south-west lobe reaching down to the trees "
           "beside the reed clump, only softened by a few pixels of muddy bank."),
}


def call(prompt, refs, model, aspect, size, out):
    """paint_room.call plus image_config.image_size (the model's resolution option)."""
    key = json.load(open(KEYS))['OPENROUTER_API_KEY']
    b64 = lambda f: 'data:image/png;base64,' + base64.b64encode(open(f, 'rb').read()).decode()
    content = [{'type': 'text', 'text': prompt}] + [{'type': 'image_url', 'image_url': {'url': b64(r)}} for r in refs]
    body = json.dumps({'model': model, 'modalities': ['image', 'text'], 'messages': [{'role': 'user', 'content': content}],
                       'image_config': {'aspect_ratio': aspect, 'image_size': size}, 'usage': {'include': True}}).encode()
    req = urllib.request.Request('https://openrouter.ai/api/v1/chat/completions', data=body,
                                 headers={'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json'})
    t = time.time()
    rec = {'ts': time.strftime('%Y-%m-%dT%H:%M:%S'), 'what': 'paint_whole', 'model': model, 'aspect': aspect, 'image_size': size,
           'refs': refs, 'cost_usd': 0.0}
    try:
        d = json.load(urllib.request.urlopen(req, timeout=600))
    except Exception as e:
        rec['error'] = str(e)[:300]; return False, rec
    rec['cost_usd'] = float(d.get('usage', {}).get('cost') or 0)
    rec['usage'] = d.get('usage')
    rec['secs'] = round(time.time() - t, 1)
    imgs = (d.get('choices') or [{}])[0].get('message', {}).get('images') or []
    if not imgs:
        rec['error'] = 'no image in the reply'; return False, rec
    open(out, 'wb').write(base64.b64decode(imgs[0]['image_url']['url'].split(',', 1)[1]))
    rec['file'] = out
    return True, rec


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('run')
    ap.add_argument('--size', default='4K')
    ap.add_argument('--model', default='google/gemini-3.1-flash-image')
    ap.add_argument('--reduce-only', action='store_true')
    a = ap.parse_args()
    out = os.path.join(HERE, 'runs', a.run); os.makedirs(out, exist_ok=True)
    cur, padded, plan4, painted, cropped, result = (os.path.join(out, f) for f in (
        'current.png', 'plan-66x44.png', 'plan-4x.png', 'painted.png', 'painted-cropped.png', 'result.png'))
    if not a.reduce_only:
        subprocess.run(['magick', os.path.join(MAPS, 'brindlemere.png'), os.path.join(MAPS, 'brindlemere-over.png'), '-composite', cur],
                       check=True)
        p = PAD * T  # one mirrored tile column each side: 64 -> 66 tiles = 3:2
        subprocess.run(['magick',
                        '(', cur, '-crop', f'{p}x{H * T}+0+0', '+repage', '-flop', ')', cur,
                        '(', cur, '-crop', f'{p}x{H * T}+{W * T - p}+0', '+repage', '-flop', ')',
                        '+append', padded], check=True)
        subprocess.run(['magick', padded, '-filter', 'point', '-resize', '400%', plan4], check=True)
        refs = [plan4, V3]
        for i, r in enumerate(ROOMS):
            q = os.path.join(out, f'anchor{i + 1}-4x.png')
            subprocess.run(['magick', r, '-filter', 'point', '-resize', '400%', q], check=True); refs.append(q)
        cov = os.path.join(out, 'cover-1024.png')
        subprocess.run(['magick', COVER, '-resize', '1024x1024', cov], check=True); refs.append(cov)
        prompt = PROMPT + EXTRA.get(a.run, '')
        open(os.path.join(out, 'prompt.txt'), 'w').write(prompt + '\n')
        ok, rec = call(prompt, refs, a.model, '3:2', a.size, painted)
        with open(os.path.join(out, 'cost.jsonl'), 'a') as f: f.write(json.dumps(rec) + '\n')
        print(json.dumps({k: rec.get(k) for k in ('cost_usd', 'secs', 'error', 'usage')}))
        if not ok: sys.exit(1)
        json.dump({'map': 'brindlemere', 'pad_tiles_each_side': PAD, 'model': a.model, 'image_size': a.size, 'aspect': '3:2',
                   'refs': refs}, open(os.path.join(out, 'run.json'), 'w'), indent=1)
    # crop the pad off (proportionally: the returned frame is 66 x 44 cells), then the rooms' one reduction
    pw, ph = map(int, subprocess.check_output(['magick', 'identify', '-format', '%w %h', painted]).split())
    x0, x1 = round(pw * PAD / (W + 2 * PAD)), round(pw * (W + PAD) / (W + 2 * PAD))
    subprocess.run(['magick', painted, '-crop', f'{x1 - x0}x{ph}+{x0}+0', '+repage', cropped], check=True)
    paint_room.reduce(cropped, W, H, result)
    print(pw, ph, '->', x1 - x0, ph, '->', result)


if __name__ == '__main__':
    main()
