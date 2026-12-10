#!/usr/bin/env python3
"""nbpeople.py: people and small items with Nano Banana (Gemini 3.1 Flash Image) through OpenRouter, the 9 Dec recipe that made Tobin's
and Hale's faces and walk sheets (the author: "This is super. Aproved"), kept as a script this time (10 Dec, the stand-in art).

  python3 art/characters/nbpeople.py faces <id> "<who and look>" <out dir>
      one row of three moods (calm, happy, worried) with Rowan's, Orwyn's and Pella's calm faces as style references;
      writes <id>-raw.png and <id>-{calm,happy,worried}.png (64 x 64, magenta out).
  python3 art/characters/nbpeople.py sheet <id> "<who and look>" <face png> <out dir>
      a 4 x 4 walk sheet (rows up, right, down, left; 4 frames) with Hale's sheet as the layout, Orwyn's as the style and the new
      face as the character; writes <id>-sheet-raw.png, <id>-sheet192.png and <id>.png (the game's strip, by art/library/tools/cut48.py).
  python3 art/characters/nbpeople.py items "<name: what>|<name: what>|..." <out dir>
      up to four 16 x 16 items in a 2 x 2 grid in the keepsakes' style; writes items-raw.png and <name>.png each.

Each call is one picture (~$0.07), appended to <out dir>/cost.jsonl. Reads ~/Work/localAI/keys.json (never printed).
"""
import json, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, os.path.join(REPO, 'art', 'machine'))
from paint_room import call  # noqa: E402

A = os.path.join(REPO, 'cinderking', 'assets')
MODEL = 'google/gemini-3.1-flash-image'
STYLE = ("16-bit SNES/GBA pixel art, clean dark outline, limited palette, the exact style of the reference images")


def mag(*a):
    subprocess.run(['magick', *a], check=True)


def up(src, out, scale):
    mag(src, '-filter', 'point', '-resize', f'{scale * 100}%', out)
    return out


def log(out_dir, rec):
    with open(os.path.join(out_dir, 'cost.jsonl'), 'a') as f:
        f.write(json.dumps(rec) + '\n')
    print(json.dumps({k: rec.get(k) for k in ('cost_usd', 'secs', 'error')}))


def key_magenta(src, out, fuzz='12%'):
    mag(src, '-alpha', 'set', '-fuzz', fuzz, '-transparent', '#ff00ff', out)


def faces(pid, who, out_dir):
    os.makedirs(out_dir, exist_ok=True)
    refs = [up(os.path.join(A, 'portraits', f'{n}-calm.png'), os.path.join(out_dir, f'ref-{n}.png'), 8)
            for n in ('rowan', 'orwyn', 'pella-thrushcombe')]
    prompt = ("Three pixel-art RPG dialogue portraits of the same character side by side in one row, each a head-and-shoulders "
              "close-up facing the viewer, the face filling its third of the picture: left calm, middle happy (a warm smile), right "
              f"worried. The character: {who}. Draw in {STYLE}: the references are other characters of the same game (a young man, an "
              "old man, a young woman); match their pixel size, outline, shading and colour treatment, but this is a different person. "
              "Background: flat solid pure magenta (#FF00FF), no text, no borders, no frames.")
    raw = os.path.join(out_dir, f'{pid}-raw.png')
    ok, rec = call(prompt, refs, MODEL, '21:9', raw)
    rec['what'] = f'nbpeople faces {pid}'; log(out_dir, rec)
    if not ok:
        sys.exit(1)
    W, H = [int(v) for v in subprocess.run(['magick', 'identify', '-format', '%w %h', raw], capture_output=True, text=True).stdout.split()]
    third = W // 3
    side = min(third, H)
    for i, mood in enumerate(('calm', 'happy', 'worried')):
        x = i * third + (third - side) // 2
        tmp = os.path.join(out_dir, f'_{mood}.png')
        mag(raw, '-crop', f'{side - 8}x{side - 8}+{x + 4}+{H - side + 8}', '+repage', tmp)
        clean(tmp, os.path.join(out_dir, f'{pid}-{mood}.png'), '64x64')
        os.remove(tmp)


def sheet(pid, who, face, out_dir):
    os.makedirs(out_dir, exist_ok=True)
    layout = up(os.path.join(HERE, 'sheets-ch1', 'characters', 'hale3-nb-sheet.png'), os.path.join(out_dir, 'ref-layout.png'), 5)
    style = up(os.path.join(A, 'people', 'orwyn.png'), os.path.join(out_dir, 'ref-orwyn.png'), 4)
    face_ref = up(face, os.path.join(out_dir, f'ref-{pid}-face.png'), 8)
    prompt = ("A character walking sprite sheet for a top-down 16-bit pixel-art RPG (three-quarter top-down view). Layout exactly like "
              "the first reference image: a strict 4 x 4 grid, every cell the same size; row 1 walking away (seen from the back), row 2 "
              "walking right, row 3 walking towards the viewer, row 4 walking left; in each row frame 2 is standing and frames 1 and 3 are "
              "the strides, frame 4 standing again. The character the same size in every cell, feet on the same ground line, full body, "
              f"never cut off. The character: {who}. The third reference is this character's face: keep the same face, hair and clothes. "
              f"Draw in {STYLE}: the second reference is another character of the same game, match its pixel size, proportions and "
              "outline. Background: flat solid pure magenta (#FF00FF) everywhere, no grid lines, no shadows, no text.")
    raw = os.path.join(out_dir, f'{pid}-sheet-raw.png')
    ok, rec = call(prompt, [layout, style, face_ref], MODEL, '1:1', raw)
    rec['what'] = f'nbpeople sheet {pid}'; log(out_dir, rec)
    if not ok:
        sys.exit(1)
    cut_sheet(pid, out_dir)


def clean(src, out, size, cells=0):
    """Magenta out at full size (wide fuzz), the layout's grid lines cleared when `cells` is given, then ONE box reduction to `size`,
    alpha made hard (50%) and any pink left at the edges cleared (red and blue high, green low)."""
    W, H = [int(v) for v in subprocess.run(['magick', 'identify', '-format', '%w %h', src], capture_output=True, text=True).stdout.split()]
    draw = []
    for k in range(1, cells):
        x, y = k * W // cells, k * H // cells
        draw += ['-draw', f'rectangle {x - 4},0 {x + 4},{H}', '-draw', f'rectangle 0,{y - 4} {W},{y + 4}']
    mag(src, '-alpha', 'set', '-fuzz', '30%', '-transparent', '#ff00ff', '-fill', 'none', *draw,
        '-filter', 'box', '-resize', size + '!', '-channel', 'A', '-threshold', '50%', '+channel',
        '-channel', 'RGBA', '-fx', '(r>0.7 && b>0.6 && g<0.4) ? 0 : u', out)


def cut_sheet(pid, out_dir):
    """The 4 x 4 raw sheet -> 192 x 192 -> the game's strip. Gemini drew the "walking right" row facing left as well (10 Dec), so the
    right frames are the left row mirrored."""
    raw = os.path.join(out_dir, f'{pid}-sheet-raw.png')
    s192 = os.path.join(out_dir, f'{pid}-sheet192.png')
    clean(raw, s192, '192x192', cells=4)
    fixed = os.path.join(out_dir, f'{pid}-sheet192-fixed.png')
    mag(s192, '(', s192, '-crop', '192x48+0+144', '+repage', '-flop', ')', '-geometry', '+0+48', '-composite', fixed)
    subprocess.run([sys.executable, os.path.join(REPO, 'art', 'library', 'tools', 'cut48.py'), fixed, os.path.join(out_dir, f'{pid}.png')], check=True)


def items(spec, out_dir):
    os.makedirs(out_dir, exist_ok=True)
    pairs = [p.split(':', 1) for p in spec.split('|')]
    refs = [up(os.path.join(A, 'keepsakes', f'{n}.png'), os.path.join(out_dir, f'ref-{n}.png'), 16)
            for n in ('corn-dolly', 'thornreach-penny', 'candle-stub') if os.path.exists(os.path.join(A, 'keepsakes', f'{n}.png'))]
    where = ['top left', 'top right', 'bottom left', 'bottom right']
    what = ' '.join(f'{where[i]}: {w.strip()}.' for i, (_, w) in enumerate(pairs))
    prompt = ("Four small item icons for a 16-bit pixel-art RPG inventory, in a 2 x 2 grid, each centred in its quarter with space "
              f"around it, each drawn as a 16 x 16 pixel icon shown large. {what} Draw in {STYLE}: the references are other items of the "
              "same game, match their pixel size, outline and shading. Background: flat solid pure magenta (#FF00FF), no text, no grid lines.")
    raw = os.path.join(out_dir, 'items-raw.png')
    ok, rec = call(prompt, refs, MODEL, '1:1', raw)
    rec['what'] = 'nbpeople items'; log(out_dir, rec)
    if not ok:
        sys.exit(1)
    cut_items([n.strip() for n, _ in pairs], out_dir)


def cut_items(names, out_dir):
    raw = os.path.join(out_dir, 'items-raw.png')
    W = int(subprocess.run(['magick', 'identify', '-format', '%w', raw], capture_output=True, text=True).stdout)
    q = W // 2
    for i, name in enumerate(names):
        x, y = (i % 2) * q, (i // 2) * q
        tmp = os.path.join(out_dir, '_i.png')
        # the item trimmed to its own box, then padded square on magenta (a little room round it) before the one reduction
        mag(raw, '-crop', f'{q - 16}x{q - 16}+{x + 8}+{y + 8}', '+repage', '-fuzz', '20%', '-trim', '+repage', tmp)
        w, h = [int(v) for v in subprocess.run(['magick', 'identify', '-format', '%w %h', tmp], capture_output=True, text=True).stdout.split()]
        side = int(max(w, h) * 1.12)
        mag(tmp, '-background', '#ff00ff', '-gravity', 'center', '-extent', f'{side}x{side}', tmp)
        clean(tmp, os.path.join(out_dir, f'{name}.png'), '16x16')
        os.remove(tmp)


if __name__ == '__main__':
    a = sys.argv[1:]
    if a[:1] == ['faces'] and len(a) == 4:
        faces(a[1], a[2], a[3])
    elif a[:1] == ['sheet'] and len(a) == 5:
        sheet(a[1], a[2], a[3], a[4])
    elif a[:1] == ['cut'] and len(a) == 3:      # cut a sheet again from its raw (no call)
        cut_sheet(a[1], a[2])
    elif a[:1] == ['cut-items'] and len(a) == 3:   # cut the items again from items-raw.png (no call)
        cut_items(a[1].split(','), a[2])
    elif a[:1] == ['items'] and len(a) == 3:
        items(a[1], a[2])
    else:
        print(__doc__); sys.exit(2)
