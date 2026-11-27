#!/usr/bin/env python3
"""pixsize.py: how many map pixels one drawn pixel of a placed piece covers (its effective pixel size), for every piece a run places
(author, 27 Nov: "some of the elements that are super pixelated"). The world is painted at 1 px = 1 game px (the 1.5x world scale was
approved by drawing the pieces bigger, never by zooming them: board CK-162), so every placed piece should measure 1.0.

Two measures on the picture as placed (the map machine places pieces 1:1, so the picture's own pixel size is the effective size):
  block  the largest whole k (2..4) for which at least 80% of the piece's fully opaque k x k blocks (best grid offset) are one colour:
         the mark of a nearest-neighbour enlargement by k (props.py's `-filter point -resize 200%`). 1 when none is.
  run    the mean length of runs of one colour along rows and columns inside the piece, divided by the same mean on the run's
         buildings (pieces painted once and reduced once at their size, the reference for 1.0). A blocky piece that is not a whole
         multiple (1.5x) shows here.
The effective size reported is `block` when > 1, else `run` rounded to 0.1 when it is 1.4 or more (else 1.0).

    python3 pixsize.py <run dir> [<run dir> ...]        prints one line a placed piece, worst first; --json writes pixsize.json in each run
"""
import json, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pix import load  # noqa: E402


def block_k(im):
    W, H, B = im.w, im.h, im.buf
    best = 1
    for k in (2, 3, 4):
        top = 0.0
        for oy in range(k):
            for ox in range(k):
                n = same = 0
                for by in range(oy, H - k + 1, k):
                    for bx in range(ox, W - k + 1, k):
                        px = [bytes(B[((by + j) * W + bx + i) * 4:((by + j) * W + bx + i) * 4 + 4]) for j in range(k) for i in range(k)]
                        if any(p[3] < 255 for p in px): continue
                        n += 1
                        same += all(p == px[0] for p in px)
                if n >= 6: top = max(top, same / n)
        if top >= 0.8: best = k
    return best


def mean_run(im):
    W, H, B = im.w, im.h, im.buf
    runs = []
    for horiz in (True, False):
        outer, inner = (H, W) if horiz else (W, H)
        for a in range(outer):
            cur, length = None, 0
            for b in range(inner):
                x, y = (b, a) if horiz else (a, b)
                i = (y * W + x) * 4
                p = bytes(B[i:i + 4]) if B[i + 3] == 255 else None
                if p is not None and p == cur: length += 1; continue
                if cur is not None and length: runs.append(length)
                cur, length = p, 1 if p is not None else 0
            # the run that touches the piece's edge is cut short: dropped
    return sum(runs) / len(runs) if runs else 0.0


def measure(path):
    im = load(path)
    return {'w': im.w, 'h': im.h, 'block': block_k(im), 'run': round(mean_run(im), 3)}


def placed_pieces(run):
    """[(object name, kind, picture path)] for every placed object of a run."""
    placed = json.load(open(os.path.join(run, 'placed.json')))
    plan = json.load(open(os.path.join(run, 'plan.json')))
    chosen = json.load(open(os.path.join(run, 'pieces', 'chosen.json')))
    src_by_name = {o.get('name'): o.get('src') for o in plan.get('objects', [])}
    by_id = {}
    for v in chosen.values():
        by_id.setdefault(v.get('id'), v.get('src'))
    out = []
    for o in placed:
        src = src_by_name.get(o['name']) or chosen.get('obj:' + o['name'], {}).get('src') or by_id.get(o.get('piece'))
        if not src: continue
        if not os.path.isabs(src): src = os.path.join(run, src)
        out.append((o['name'], o['kind'], src))
    return out


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    for run in args:
        run = os.path.abspath(run)
        rows, cache = [], {}
        for name, kind, src in placed_pieces(run):
            if src not in cache: cache[src] = measure(src)
            rows.append(dict(name=name, kind=kind, src=src, **cache[src]))
        ref = [r['run'] for r in rows if r['kind'].startswith('bm-') and r['kind'][3:] not in ('oak', 'beech') and r['w'] >= 60] \
            or sorted(r['run'] for r in rows)[:max(1, len(rows) // 2)]
        ref = sorted(ref)[len(ref) // 2]
        for r in rows:
            r['run_ratio'] = round(r['run'] / ref, 2) if ref else 0
            r['size'] = float(r['block']) if r['block'] > 1 else (round(r['run_ratio'], 1) if r['run_ratio'] >= 1.4 else 1.0)
        rows.sort(key=lambda r: (-r['size'], -r['run_ratio']))
        print(f'== {os.path.relpath(run)} (reference mean run {ref:.2f})')
        seen = set()
        for r in rows:
            if r['src'] in seen: continue
            seen.add(r['src'])
            n = sum(1 for x in rows if x['src'] == r['src'])
            print(f"{r['size']:4.1f}  block {r['block']}  run x{r['run_ratio']:<5} {r['w']:3d}x{r['h']:<3d} {n:3d}x {r['kind']:<22} "
                  f"{os.path.relpath(r['src'], run) if r['src'].startswith(run) else r['src']}")
        if '--json' in sys.argv:
            json.dump({'reference_mean_run': ref, 'pieces': rows}, open(os.path.join(run, 'pixsize.json'), 'w'), indent=1)


if __name__ == '__main__':
    main()
