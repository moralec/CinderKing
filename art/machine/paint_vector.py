"""paint_vector.py: paint a hand-drawn building (author, 27 Nov: "manually do the vectors for the buildings. The church, etc" and "write a
prompt for each"). A building is vectors/<id>.svg (its layout at game scale: 1 unit = 1 px, the door at its standard size) plus
vectors/<id>.json (what: its own prompt; ref: a picture that sets the style, usually cut from the area's painting; style; size; door box).
Gemini repaints the drawing in the style of the reference keeping the layout (restyle.paint), then it is pixelated at its size.
    python3 paint_vector.py <id> <out dir>
"""
import json, os, subprocess, sys
from restyle import paint, pixelate
HERE = os.path.dirname(os.path.abspath(__file__)); V = os.path.join(HERE, 'vectors')
vid, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
spec = json.load(open(os.path.join(V, vid + '.json'))); w, h = spec['size']
block = os.path.join(out, vid + '-block.png'); big = os.path.join(out, vid + '-4x.png')
subprocess.run(['magick', '-background', '#ff00ff', os.path.join(V, vid + '.svg'), '-flatten', block], check=True)
subprocess.run(['magick', block, '-filter', 'point', '-resize', '400%', big], check=True)
cfg = {'ref': os.path.join(V, spec['ref']), 'ref_what': spec['ref_what'], 'style': spec['style'], 'model': 'google/gemini-3.1-flash-image',
       'price': 0.07, 'palette': None, 'outline': [40, 32, 24]}
ok, rec = paint(cfg, big, spec['what'], os.path.join(out, vid + '-painted.png'))
print(json.dumps({k: rec.get(k) for k in ('cost_usd', 'secs', 'error')}))
if ok: pixelate(cfg, os.path.join(out, vid + '-painted.png'), w, h, os.path.join(out, vid + '.png'), cut='all'); print(os.path.join(out, vid + '.png'))
