#!/usr/bin/env python3
"""draw_plan.py: draw an outdoor map's block plan beside its square of the approved world painting, for the author's GATE
(story/MAP-RECIPE.md step 6; first used for Thornwood, 5 Dec).

    python3 tools/maps/draw_plan.py art/machine/areas/<id>-plan.json <out.png>

The plan is paint_area.py's (size, ground, blocks of {cells, col, outline, what}) plus `labels` [[x, y, text], ...] and
`world_cell` [column, row] on the 6 x 6 world (game/data/world.json). The world painting is
board/designs/world-roads/ref/world36-4K.png (git-ignored; card CK-129). Needs Pillow:
uv run --no-project --with pillow python tools/maps/draw_plan.py ...
"""
import json, os, sys
from PIL import Image, ImageDraw, ImageFont
Image.MAX_IMAGE_PIXELS = None
REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
FONT = '/usr/share/fonts/Adwaita/AdwaitaMono-Bold.ttf'
T = 16


def main(plan_path, out):
    spec = json.load(open(plan_path)); W, H = spec['size']
    im = Image.new('RGB', (W * T, H * T), spec['ground']); d = ImageDraw.Draw(im)
    for b in spec['blocks']:
        x0, y0, x1, y1 = b['cells']
        d.rectangle([x0 * T, y0 * T, (x1 + 1) * T - 1, (y1 + 1) * T - 1], fill=b['col'],
                    outline='#000000' if b.get('outline', True) else None, width=2)
    f = ImageFont.truetype(FONT, 14)
    for x, y, t in spec.get('labels', []):
        bb = d.textbbox((x * T, y * T), t, font=f)
        d.rectangle([bb[0] - 2, bb[1] - 1, bb[2] + 2, bb[3] + 1], fill=(255, 250, 235)); d.text((x * T, y * T), t, fill=(20, 15, 10), font=f)
    name = os.path.basename(plan_path).replace('-plan.json', '')
    fb = ImageFont.truetype(FONT, 20)
    world = os.path.join(REPO, 'board/designs/world-roads/ref/world36-4K.png')
    cells = [im]
    if spec.get('world_cell') and os.path.exists(world):
        w = Image.open(world).convert('RGB'); cw, ch = w.width / 6, w.height / 6; cx, cy = spec['world_cell']
        cells.append(w.crop((int(cx * cw), int(cy * ch), int((cx + 1) * cw), int((cy + 1) * ch))).resize((W * T, H * T)))
    o = Image.new('RGB', (W * T * len(cells) + 16 * (len(cells) - 1), H * T + 44), (24, 20, 16)); dd = ImageDraw.Draw(o)
    for i, (c, t) in enumerate(zip(cells, [f'{name} plan, {W} x {H}', 'The approved world painting (stretched)'])):
        dd.text((i * (W * T + 16) + 6, 12), t, fill=(240, 230, 210), font=fb); o.paste(c, (i * (W * T + 16), 44))
    o.resize((o.width * 3 // 4, o.height * 3 // 4)).save(out); print(out)


if __name__ == '__main__':
    main(*sys.argv[1:3])
