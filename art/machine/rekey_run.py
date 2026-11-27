#!/usr/bin/env python3
"""rekey_run.py: re-cut every generated piece a room run places with the shared keyer (keyer.py), in place in that run's pieces/fit,
so the next `run.py build` of the run uses them (author, 27 Nov: purple fringes, partly erased pieces, "super pixelated" elements).

For each piece the run places (pieces/chosen.json records with a `raw`): the picture as Retro Diffusion returned it (pieces/new/<kind>/
orig/<file>, searched in every run of the same place when this run lacks it) is keyed (keyer.key); without it, the old cut (`raw`,
corner flood at fuzz 12%) is repaired (keyer.repair). Then it is reduced ONCE with a box filter to fit the size the old fit had (the old
fit dropped pixels: nearest-neighbour shrink by k), with no outline (Retro Diffusion draws its own). k = 1 pieces stay at 1:1.
The old fit is kept as pieces/fit-old/<file>. Writes pieces/rekey.json (what was done to each piece).

    python3 art/machine/rekey_run.py <run dir> [--keep-dark id,id]
--keep-dark: pieces whose dark purple is paint, not a shadow on the magenta (the clay pot in Rowan's house: its body is a dark
maroon): repaired without turning dark cast pixels into shadow (they are despilled instead).
"""
import glob, json, os, shutil, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from keyer import key, pixelate, repair, finish, purple_count  # noqa: E402
from pix import load, save, trim                                 # noqa: E402


def main(run, keep_dark=()):
    run = os.path.abspath(run)
    place = os.path.dirname(run)
    chosen = json.load(open(os.path.join(run, 'pieces', 'chosen.json')))
    used = {o['piece'] for o in json.load(open(os.path.join(run, 'placed.json')))}
    os.makedirs(os.path.join(run, 'pieces', 'fit-old'), exist_ok=True)
    log, done = {}, set()
    for rec in chosen.values():
        if rec.get('id') not in used or not rec.get('raw') or rec['src'] in done: continue
        done.add(rec['src'])
        fit = os.path.join(run, rec['src'])
        old = os.path.join(run, 'pieces', 'fit-old', os.path.basename(fit))
        if not os.path.exists(old): shutil.copyfile(fit, old)
        w, h = (lambda im: (im.w, im.h))(load(old))
        raw = os.path.join(run, rec['raw'])
        # the original as returned: this run's, else any run's (of any place) whose old cut is this very file
        orig = [p for p in [os.path.join(os.path.dirname(raw), 'orig', os.path.basename(raw))] if os.path.exists(p)]
        if not orig:
            body = open(raw, 'rb').read()
            for p in sorted(glob.glob(os.path.join(os.path.dirname(place), '*', '*', os.path.dirname(rec['raw']), 'orig', os.path.basename(raw)))):
                twin = os.path.join(os.path.dirname(os.path.dirname(p)), os.path.basename(raw))
                if os.path.exists(twin) and open(twin, 'rb').read() == body: orig = [p]; break
        k = None
        if orig:              # the original must be the old cut's picture: keyed, it trims to the old cut's size (within 4 px)
            rw = load(raw)
            k = trim(key(load(orig[0])))
            if abs(k.w - rw.w) > 4 or abs(k.h - rw.h) > 4: k = None
            else: how = 'keyed from ' + os.path.relpath(orig[0], os.path.dirname(place))
        if k is None:
            dark = rec['id'] in keep_dark
            k, how = trim(repair(load(raw), shadow_y=0 if dark else 95)), 'repaired from the old cut ' + rec['raw'] + (' (dark kept as paint)' if dark else '')
        if (k.w, k.h) == (w, h) or (rec.get('k', 1) == 1 and k.w <= w + 2 and k.h <= h + 2):
            im = finish(k) if (k.w, k.h) == (w, h) else pixelate(k, w, h, outline=None)
        else:
            im = pixelate(k, w, h, outline=None)
            how += f', box-reduced once from {k.w}x{k.h} to fit {w}x{h} (was nearest shrink x{rec.get("k")})'
        save(im, fit)
        log[rec['src']] = {'id': rec['id'], 'how': how, 'size': [im.w, im.h], 'old_size': [w, h], 'purple_edge_px': purple_count(im)}
        print(os.path.basename(fit), f'{w}x{h} -> {im.w}x{im.h}', 'purple', purple_count(im), '|', how)
    json.dump(log, open(os.path.join(run, 'pieces', 'rekey.json'), 'w'), indent=1)


if __name__ == '__main__':
    kd = sys.argv[sys.argv.index('--keep-dark') + 1].split(',') if '--keep-dark' in sys.argv else ()
    main(sys.argv[1], kd)
