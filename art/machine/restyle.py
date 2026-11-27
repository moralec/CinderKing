#!/usr/bin/env python3
"""restyle.py: repaint a generated piece in the style of a reference picture of the same set (Gemini image editing via OpenRouter), then
bring it back to pixel art at the piece's game size in the region's palette (DESIGN.md stage 3b).

Author, 26 Nov: "use these as reference images in Gemini with the wall as a secondary" (Highmarrow r14: the Retro Diffusion houses
repainted to match the wall), then "Let's wire that reference approach to the map making machine". Retro Diffusion keeps what it is good
at (a square, front-facing building with its doors and windows, the right footprint); Gemini takes the colour, stone and painting style
from one picture of the set, so new pieces belong with the set's walls and landmarks. One call per piece, always from the Retro
Diffusion original (never an edit of an edit); pixelated once, with the region's palette.

Region file key (read by pieces.py):
  "restyle": {"ref": "machine:regions/refs/<x>.png", "ref_what": "a section of the town wall", "style": "<what to take from it>",
              "palette": "machine:regions/refs/<x>-palette.png", "outline": [r, g, b] or null, "kinds": "buildings" | [kind, ...],
              "model": "google/gemini-3.1-flash-image", "price": 0.07}
The OpenRouter key is read from ~/Work/localAI/keys.json (never printed). Writes only the paths it is given.

CLI (a single piece, for trying a reference by hand):
  python3 art/machine/restyle.py <region> <raw.png> "<what it is>" <out.png> <w> <h>
"""
import base64, json, os, subprocess, sys, time, urllib.request

from pix import load, save

MACHINE = os.path.dirname(os.path.abspath(__file__))
KEYS = os.path.expanduser('~/Work/localAI/keys.json')
RATIOS = ['1:1', '3:2', '2:3', '4:3', '3:4', '5:4', '4:5', '16:9', '9:16', '21:9']


def path_of(p):
    return os.path.join(MACHINE, p[8:]) if p.startswith('machine:') else p


def applies(cfg, kind, building):
    if not cfg: return False
    k = cfg.get('kinds', 'buildings')
    return building if k == 'buildings' else kind in k


def ratio(w, h):
    return min(RATIOS, key=lambda r: abs(int(r.split(':')[0]) / int(r.split(':')[1]) - w / h))


def prompt_for(cfg, what):
    return ("Two reference images. IMAGE 1 is the thing to draw: " + what + ", for a top-down pixel-art RPG. Keep from image 1 exactly: "
            "the shape and outline, the number of parts (houses, gables, chimneys, towers), where every door and window is, and the view: "
            "the front facing the viewer straight on, square, no angle, no perspective, no rotation. IMAGE 2 is " + cfg.get('ref_what', 'a piece')
            + " from the same game: repaint image 1 in the style of image 2: " + cfg['style'] + ", the same lighting, the same painterly "
            "pixel-art look with clean dark outlines, so both clearly belong to one set. Do not draw anything from image 2 itself. The thing "
            "alone and complete, centred, filling most of the picture, on a flat solid pure magenta (#FF00FF) background. No ground, no "
            "grass, no shadow on the ground, no text.")


def paint(cfg, raw_png, what, out_png):
    """One Gemini call. Returns (ok, record for cost.jsonl). out_png is the painted picture as returned (large, magenta background)."""
    key = json.load(open(KEYS))['OPENROUTER_API_KEY']
    b64 = lambda f: 'data:image/png;base64,' + base64.b64encode(open(f, 'rb').read()).decode()
    im = load(raw_png)
    prompt = prompt_for(cfg, what)
    model = cfg.get('model', 'google/gemini-3.1-flash-image')
    body = json.dumps({'model': model, 'modalities': ['image', 'text'],
                       'messages': [{'role': 'user', 'content': [{'type': 'text', 'text': prompt},
                                                                 {'type': 'image_url', 'image_url': {'url': b64(raw_png)}},
                                                                 {'type': 'image_url', 'image_url': {'url': b64(path_of(cfg['ref']))}}]}],
                       'image_config': {'aspect_ratio': ratio(im.w, im.h)}, 'usage': {'include': True}}).encode()
    req = urllib.request.Request('https://openrouter.ai/api/v1/chat/completions', data=body,
                                 headers={'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json'})
    t = time.time()
    rec = {'ts': time.strftime('%Y-%m-%dT%H:%M:%S'), 'what': f'restyle {os.path.basename(raw_png)}', 'model': model,
           'refs': [raw_png, cfg['ref']], 'prompt': prompt, 'cost_usd': 0.0}
    try:
        d = json.load(urllib.request.urlopen(req, timeout=300))
    except Exception as e:
        rec['error'] = str(e)[:160]
        return False, rec
    rec['cost_usd'] = float(d.get('usage', {}).get('cost') or cfg.get('price', 0.07))
    rec['secs'] = round(time.time() - t, 1)
    imgs = (d.get('choices') or [{}])[0].get('message', {}).get('images') or []
    if not imgs:
        rec['error'] = 'no image in the reply'
        return False, rec
    os.makedirs(os.path.dirname(out_png) or '.', exist_ok=True)
    open(out_png, 'wb').write(base64.b64decode(imgs[0]['image_url']['url'].split(',', 1)[1]))
    rec['file'] = out_png
    return True, rec


def pixelate(cfg, painted_png, w, h, out_png, cut='corners', palette=None):
    """Key the magenta with the shared keyer (keyer.py, 27 Nov: the old `-fuzz 18-22%` cut left pink rims and purple shadows and ate
    near-magenta paint), trim, box-reduce ONCE to fit w x h, remap to the palette (default: the region's), 1-bit alpha with one black
    shadow level, 1 px outline. `cut` is kept for callers: the keyer clears enclosed pockets of background (between legs, wheels and
    stall posts) for both values."""
    import keyer
    pal = palette or cfg.get('palette')
    im = keyer.pixelate(keyer.key(load(painted_png)), w, h, outline=tuple(cfg['outline']) if cfg.get('outline', [40, 36, 40]) else None,
                        palette=path_of(pal) if pal else None)
    save(im, out_png)
    return im

if __name__ == '__main__':
    from catalogue import region
    reg, raw, what, out, w, h = sys.argv[1:7]
    cfg = region(reg)['restyle']
    painted = os.path.splitext(out)[0] + '-painted.png'
    ok, rec = paint(cfg, raw, what, painted)
    print(json.dumps({k: rec.get(k) for k in ('file', 'cost_usd', 'secs', 'error')}))
    if ok: im = pixelate(cfg, painted, int(w), int(h), out); print(out, im.w, im.h)
