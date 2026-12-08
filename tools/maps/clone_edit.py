#!/usr/bin/env python3
"""clone_edit.py: hand edits to a painted map (the author's "change manually", 5 Dec): each `clone` entry covers a box of the
reduced picture with the same-sized box `dx, dy` pixels away (grass over grass, road over road), so the palette stays the map's.

    python3 tools/maps/clone_edit.py <result.png> <edits.json> <out.png>
"""
import json, sys
from PIL import Image
src, edits, out = sys.argv[1:4]
im = Image.open(src); e = json.load(open(edits))
for c in e['clone']:
    x0, y0, x1, y1 = c['box']; dx, dy = c['dx'], c['dy']
    im.paste(im.crop((x0 + dx, y0 + dy, x1 + dx, y1 + dy)), (x0, y0))
im.save(out); print(out)
