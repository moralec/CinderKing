"""Re-encode map pictures losslessly, smaller (engine audit, 13 Dec; the author: "4+ let's fix all").

What changes: the colour hidden under fully see-through pixels is cleared, and a picture of 256 colours or fewer is written as a
palette PNG; then compressed as hard as zlib goes. What the game shows does not change: the visible pixels are compared, and a
file is only written when they match exactly and it comes out smaller. Thornwood's top layer went from 1,127 KB to 27 KB.

usage: uv run --with pillow python3 tools/maps/squeeze_png.py <png> [<png> ...] [--dry]
export_tmj.py runs it on the pictures it writes.
"""
import io
import os
import sys

from PIL import Image


def visible(im):
    """RGBA pixels with the colour of fully see-through ones set to 0, so hidden colour does not count."""
    a = im.convert('RGBA')
    return [(0, 0, 0, 0) if p[3] == 0 else p for p in a.get_flattened_data()]


def squeeze(path, dry=False):
    src = Image.open(path)
    px = visible(src)
    colours = sorted(set(px))
    buf = io.BytesIO()
    if len(colours) <= 256:
        idx = {c: i for i, c in enumerate(colours)}
        p = Image.new('P', src.size)
        p.putdata([idx[c] for c in px])
        p.putpalette([v for c in colours for v in c[:3]])
        p.save(buf, 'PNG', optimize=True, transparency=bytes(c[3] for c in colours))
    else:
        a = Image.new('RGBA', src.size)
        a.putdata(px)
        a.save(buf, 'PNG', optimize=True)
    data = buf.getvalue()
    same = visible(Image.open(io.BytesIO(data))) == px
    before = os.path.getsize(path)
    write = same and len(data) < before
    if write and not dry:
        with open(path, 'wb') as f:
            f.write(data)
    print(f'{path}: {before // 1024} KB -> {len(data) // 1024} KB, {len(colours) if len(colours) <= 256 else ">256"} colours, '
          f'{"written" if write and not dry else "same pixels" if same else "PIXELS DIFFER, kept"}')
    return write


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    if not args:
        sys.exit(__doc__)
    for a in args:
        squeeze(a, dry='--dry' in sys.argv)
