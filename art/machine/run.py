#!/usr/bin/env python3
"""run.py: the map machine, a painting in and a crisp pixel map out (docs/designs/map-machine/DESIGN.md, approved 25 Nov 2026).

The game agent is the eyes (D5): the run pauses at `read` (the agent writes plan.json) and after `build` (the agent writes
check/problems.json); the scripts do the rest. Everything goes into art/machine/out/<area>/<run>/; the game, the shared library,
sprints.json and READY markers change only after the author (D4).

  python3 art/machine/run.py read <area> --painting P --map KEY (--grid G | --size WxH) [--style S] [--region R] [--budget 3]
      Makes a new run folder. Writes run.json, read/painting.png (the painting resampled to W*16 x H*16, for reading only),
      read/painting-grid.png (the same at 2x with a numbered tile grid), read/painting-cells.png (with --grid: the walk grid tinted
      over it) and read/ask.md (exactly what plan.json must contain). Then STOPS: the agent looks and writes <run>/plan.json.

  python3 art/machine/run.py build <run dir> [--budget B] [--pieces-from <other run dir>]
      (--pieces-from: reuse another run's generated pieces, copied in, nothing charged again)
      Rules on the plan, pieces (library first, else generated into the run with rdgen.py --out), ground, fill, assemble, script
      checks. Writes result.png, over.png, paint-fragment.json, maps-rows.json, side-by-side.png, grid-overlay.png, report.md/json,
      placed.json, check/side-by-side.png and check/ask.md. Then STOPS for the agent's look (check/problems.json).

  python3 art/machine/run.py fix <run dir> [--budget B]
      Reads check/problems.json. Regenerates only the pieces of objects that a script check also ties to a problem (door, inside
      footprint, base opaque), keeps the better version of each, rebuilds. At most 3 rounds per run, within the budget.

  python3 art/machine/run.py adopt <run dir> [--dry-run]
      After the author's OK only: copies the run's generated pieces (at game scale) into art/library/<folder>/ with status
      "approved <date>", cat_kind, region and door_dx, adds their index entries, stores door_dx on library buildings the run used,
      and rebuilds library.png.

Reads: the painting, the walk grid (e.g. the CK89 brindlemere.json), art/library (sizes.json, index.json, pieces, tiles),
art/machine/regions/<region>.json, agent/keys.json (through rdgen.py only; the key is never printed).
Budget: default $3 a run, counted from the cost Retro Diffusion returns (cost.jsonl in the run folder).
"""
import argparse, json, os, re, shutil, subprocess, sys, time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from catalogue import MACHINE, LIB, T, Grid, sizes as load_sizes, region as load_region, library, usable, is_building, load_grid

MAX_ROUNDS = 3


def new_run_dir(area):
    base = os.path.join(MACHINE, 'out', area)
    os.makedirs(base, exist_ok=True)
    n = 1
    while os.path.exists(os.path.join(base, f'r{n:02d}')): n += 1
    d = os.path.join(base, f'r{n:02d}')
    os.makedirs(os.path.join(d, 'read'))
    return d


# ---------------------------------------------------------------- read
def cmd_read(a):
    if not (a.grid or a.size): sys.exit('read: --grid or --size is required (the size is never guessed from the painting, R2)')
    rows = exits = None
    if a.grid:
        g = load_grid(a.grid)
        rows, exits = g['rows'], g.get('exits')
        W, H = len(rows[0]), len(rows)
        if a.size and tuple(map(int, a.size.lower().split('x'))) != (W, H): sys.exit(f'read: --size {a.size} but the grid is {W}x{H}')
    else:
        W, H = map(int, a.size.lower().split('x'))
    reg = load_region(a.region)
    run = new_run_dir(a.area)
    meta = {'area': a.area, 'map': a.map, 'painting': os.path.abspath(a.painting), 'grid': os.path.abspath(a.grid) if a.grid else None,
            'size': [W, H], 'region': a.region, 'style': a.style or reg.get('style'), 'budget': a.budget,
            'created': time.strftime('%Y-%m-%dT%H:%M:%S'), 'eyes': 'agent'}
    json.dump(meta, open(os.path.join(run, 'run.json'), 'w'), indent=1)
    rd = os.path.join(run, 'read')
    pw = os.path.join(rd, 'painting.png')
    subprocess.run(['magick', a.painting, '-resize', f'{W * T}x{H * T}!', pw], check=True)
    from build import grid_picture
    blank = Grid(rows or ['.' * W] * H, exits)
    grid_picture(pw, os.path.join(rd, 'painting-grid.png'), blank, tint=False)
    if rows: grid_picture(pw, os.path.join(rd, 'painting-cells.png'), blank, tint=True)
    open(os.path.join(rd, 'ask.md'), 'w').write(read_ask(meta, reg, run))
    print(run)
    print(f'STOP. The eyes (the game agent) look at {rd}/painting-grid.png' + (' and painting-cells.png' if rows else '') +
          f', follow {rd}/ask.md and write {run}/plan.json; then: python3 art/machine/run.py build {run}')


def read_ask(meta, reg, run):
    S = load_sizes()
    W, H = meta['size']
    regs = {meta['region'], reg.get('region'), *reg.get('library_regions', [])}
    lib = [e for e in library() if usable(e) and e.get('region') in regs and e.get('cat_kind') in S]
    from pix import load, trim
    by = {}
    for e in lib:
        im, sp = trim(load(os.path.join(LIB, e['file']))), S[e['cat_kind']]
        fw, fh = sp['w'] * T, sp['h'] * T
        ok = im.w <= fw and im.h <= fh and (im.w >= 0.6 * fw or im.h >= 0.6 * fh)
        by.setdefault(e['cat_kind'], []).append(e['id'] + ('' if ok else f' ({im.w}x{im.h}: does not fit 1:1)'))
    kinds = '\n'.join(f'| {k} | {v["w"]}x{v["h"]} | {v["base_h"]} | {v["over_rows"]} | {"front-centre" if is_building(v) else ""} | '
                      f'{", ".join(reg["stand_on"].get(k, reg["stand_on"]["default"]))} | {", ".join(by.get(k, [])) or "-"} | {v["examples"]} |'
                      for k, v in S.items())
    grid_part = (f"""The walk grid is given (`{meta['grid']}`): do NOT write `rows`. `read/painting-cells.png` shows it over the painting
(red solid, blue water, yellow tall grass, green doors). Objects with a base stand on solid (red) cells; every green door cell needs a
building whose front-centre (anchor x + w // 2) is on it, in the building's bottom row.""" if meta.get('grid') else
                 f"""There is no walk grid yet: write `rows`, {H} strings of {W} symbols each: `.` floor/ground, `G` tall grass (fights),
`T` solid (buildings, trees, walls, anything Rowan cannot walk through), `W` water, `D` a door (in a building's bottom row, at its
front-centre), and `exits` ({{"north": {{"x": .., "y": ..}}, ...}}, walkable cells on the map's edge). Roads are walkable floor.""")
    return f"""# What plan.json must contain ({meta['area']}, map "{meta['map']}", {W} x {H} tiles)

Run: {run}

Look at `read/painting-grid.png`: the painting resampled to {W * T} x {H * T} (16 px a tile), shown at 2x with a numbered grid
(columns 0..{W - 1} along the top and bottom, rows 0..{H - 1} down the sides; every 4th line is darker). The painting is only the
blueprint: what stands where, roads, water. Sizes come from the catalogue, never from the painting (D1).

{grid_part}

Write `{run}/plan.json`:

```json
{{
  "label": "eyes read by <who>, <date>",
  "roads": [{{"points": [[x, y], [x, y], ...], "width": 0.9}}],
  "road_cells": [[x, y]],
  "objects": [
    {{"kind": "cottage", "x": 29, "y": 9, "name": "maren", "look": "", "piece": ""}}
  ]
}}
```

- `roads`: polylines in tile units (0,0 is the map's top-left corner, so the centre of cell (x, y) is (x + 0.5, y + 0.5)); a walkable
  cell whose centre lies within `width` of a line becomes road (dirt). `road_cells` adds single cells. Roads never go on solid,
  water or tall grass cells.
- `objects`: everything that stands on the map. `kind` must be a catalogue key (table below). `x, y` is the **anchor: the bottom-left
  tile of the object's base** (its bottom row, leftmost column); the picture rises `h` rows from there and spans `w` columns.
  `name` (optional, unique) is how the check and the report name it. `look` (optional) are a few words for a new piece when this one
  must look particular (a sign, a colour); `piece` (optional) is a library id to use, or "new" to generate one.
- Leave the filler out: solid cells that no object covers get trees (near the edge) and shrubs by themselves (stage 5).
- Rules the build applies: no two bases overlap; each kind only on its cells (table); nothing on a door or an exit except a building
  on its own door; a building over a door cell is moved so its front-centre is on it. A break moves the object to the nearest legal
  anchor (up to 3 cells) or leaves it out; both go to report.md.

## The size catalogue (art/library/sizes.json) and the library's {meta['region']} pieces

| kind | w x h | base_h | over_rows | door | stands on | library pieces (used only if they fit 1:1 and fill 60% of w or h) | examples |
|---|---|---|---|---|---|---|---|
{kinds}

Then run: `python3 art/machine/run.py build {run}`
"""


# ---------------------------------------------------------------- build
def cmd_build(a):
    from build import Build
    run = os.path.abspath(a.run)
    if not os.path.exists(os.path.join(run, 'plan.json')): sys.exit(f'build: no plan.json in {run} (run `read` and write it first)')
    if getattr(a, 'pieces_from', None): seed_pieces(run, os.path.abspath(a.pieces_from))
    b = Build(run, a.budget)
    res = b.run_all()
    st_p = os.path.join(run, 'fix-state.json')
    if os.path.exists(st_p): note_report(run, json.load(open(st_p)))
    summary(run, res, b)
    print(f'STOP. The eyes look at {run}/check/side-by-side.png, follow check/ask.md and write check/problems.json; then: '
          f'python3 art/machine/run.py fix {run}')
    return b, res


def seed_pieces(run, src):
    """Reuse another run's generated pieces (not yet in the library): copy their files and 'gen:' records into this run's
    pieces/chosen.json, unless this run already has a piece for that kind and look. Nothing is charged again."""
    sc = json.load(open(os.path.join(src, 'pieces', 'chosen.json')))
    dp = os.path.join(run, 'pieces', 'chosen.json')
    os.makedirs(os.path.join(run, 'pieces', 'fit'), exist_ok=True)
    dc = json.load(open(dp)) if os.path.exists(dp) else {}
    n = 0
    for k, v in sc.items():
        if not k.startswith('gen:') or k in dc: continue
        v = dict(v, seeded_from=os.path.relpath(src, MACHINE))
        for f in ('src', 'raw'):
            if v.get(f):
                a, b = os.path.join(src, v[f]), os.path.join(run, v[f])
                os.makedirs(os.path.dirname(b), exist_ok=True)
                shutil.copyfile(a, b)
        dc[k] = v
        n += 1
    json.dump(dc, open(dp, 'w'), indent=1)
    print(f'seeded {n} generated pieces from {src}')


def summary(run, res, b):
    bs, d = res['bare_solid'], res['doors']
    print(f'bare solid {bs["cells"]}/{bs["of"]} ({bs["pct"]}%) | doors {d["pass"]}/{d["of"]} | solid over walkable '
          f'{res["solid_over_walkable"]["cells"]} | outside footprint {res["inside_footprint"]["fails"]} | base not opaque '
          f'{res["base_opaque"]["fails"]} | small props under 75% {res.get("small_fill", {}).get("fails", 0)} | boxed {res.get("boxed", {}).get("fails", 0)} | off the size rule {res.get("scale", {}).get("fails", 0)} | spent ${b.pieces.spent():.2f}')
    print(os.path.join(run, 'side-by-side.png'))


# ---------------------------------------------------------------- fix
def cmd_fix(a):
    from build import Build
    run = os.path.abspath(a.run)
    pp = os.path.join(run, 'check', 'problems.json')
    if not os.path.exists(pp): sys.exit(f'fix: no {pp} (the agent writes it after looking at check/side-by-side.png)')
    problems = json.load(open(pp))
    st_p = os.path.join(run, 'fix-state.json')
    st = json.load(open(st_p)) if os.path.exists(st_p) else {'rounds': 0, 'log': []}
    if st['rounds'] >= MAX_ROUNDS: sys.exit(f'fix: {MAX_ROUNDS} rounds done; the rest goes to the report (D3)')
    rep = json.load(open(os.path.join(run, 'report.json')))
    tied = rep['checks']['piece_failures']
    placed = {o['name']: o for o in json.load(open(os.path.join(run, 'placed.json')))}

    def blame(p):
        if p.get('object') in placed: return p['object']
        if p.get('cell'):
            x, y = p['cell']
            for o in placed.values():
                if not o['filler'] and o['px'] <= x * T + 8 < o['px'] + o['pw'] and o['py'] <= y * T + 8 < o['py'] + o['ph']: return o['name']
        return None

    targets, left = {}, []
    for p in problems:
        n = blame(p)
        if n and n in tied and p.get('kind', 'piece') == 'piece': targets[n] = tied[n]
        else: left.append(p)
    entry = {'round': st['rounds'] + (1 if targets else 0), 'problems': len(problems), 'regenerate': targets, 'to_report': left}
    if targets: st['rounds'] += 1        # a round counts only when it regenerates something
    if not targets:
        entry['result'] = 'nothing a script check ties to a piece; all problems go to the report'
        st['log'].append(entry)
        json.dump(st, open(st_p, 'w'), indent=1)
        note_report(run, st)
        print(entry['result'])
        return
    b0 = Build(run, a.budget)
    plan = b0.plan
    chosen_before = json.loads(json.dumps(b0.pieces.chosen))
    score0 = score(rep['checks'])
    # regenerate one new version per (kind, look) tied to a problem; objects on a library piece switch to a generated one
    for name in targets:
        o = placed[name]
        po = next((x for x in plan['objects'] if (x.get('name') or '') == name), None)
        kind, look = o['kind'], (po or {}).get('look', '')
        rec = b0.pieces.generated(kind, look, force=True)
        if rec is None: entry.setdefault('skipped', []).append(f'{name}: no new piece (budget)'); continue
        b0.pieces.chosen['obj:' + name] = rec
        b0.pieces.save()
    b1 = Build(run, a.budget)
    res = b1.run_all()
    score1 = score(res)
    if score1 > score0:       # worse: keep the best (the earlier choice), rebuild with it
        new_versions = {k: v for k, v in b1.pieces.chosen.items() if k.startswith('gen:')}
        chosen_before.setdefault('_rejected', []).extend(v['src'] for k, v in new_versions.items()
                                                         if k not in chosen_before or chosen_before[k]['src'] != v['src'])
        json.dump(chosen_before, open(os.path.join(run, 'pieces', 'chosen.json'), 'w'), indent=1)
        res = Build(run, a.budget).run_all()
        entry['result'] = f'new pieces scored worse ({score1} vs {score0} failing checks); kept the earlier ones'
    else:
        entry['result'] = f'failing checks {score0} -> {score1}'
    st['log'].append(entry)
    json.dump(st, open(st_p, 'w'), indent=1)
    note_report(run, st)
    summary(run, res, b1)
    print(entry['result'])


def score(res):
    return (sum(not d['ok'] for d in res['doors']['list']) + res['inside_footprint']['fails'] + res['base_opaque']['fails']
            + res.get('small_fill', {}).get('fails', 0)
            + res.get('boxed', {}).get('fails', 0)
            + res['solid_over_walkable']['cells'])


def note_report(run, st):
    p = os.path.join(run, 'report.md')
    s = open(p).read().split('\n## Fix rounds')[0]
    s += '\n## Fix rounds\n\n' + '\n'.join(
        f'- Round {e["round"]}: {e["problems"]} problems; regenerated for {", ".join(e["regenerate"]) or "nothing"}; {e["result"]}'
        + ''.join(f'\n  - to the report: {p.get("cell", "")} {p.get("object", "")} ({p.get("kind", "")}): {p.get("what", "")}'
                  for p in e['to_report']) for e in st['log']) + '\n'
    open(p, 'w').write(s)


# ---------------------------------------------------------------- adopt
def cmd_adopt(a):
    import fcntl
    run = os.path.abspath(a.run)
    meta = json.load(open(os.path.join(run, 'run.json')))
    chosen = json.load(open(os.path.join(run, 'pieces', 'chosen.json')))
    S = load_sizes()
    today = time.strftime('%Y-%m-%d')
    gen = {k: v for k, v in chosen.items() if k.startswith('gen:')}
    lib_doors = {v['id']: v['door_dx'] for k, v in chosen.items()
                 if k.startswith('obj:') and v.get('origin') == 'library' and v.get('door_dx') is not None}
    plan = []
    ids = {e['id'] for e in library()}
    for k, v in gen.items():
        kind = v['kind']
        folder = 'buildings' if is_building(S[kind]) else 'trees' if kind.startswith('tree') else 'props'
        base = re.sub(r'-\d+$', '', v['id'])          # the run's second try of "bush" is bush-2 there; the library names it afresh
        rel = f'{folder}/{base}.png'
        n = 1
        taken = lambda r: os.path.exists(os.path.join(LIB, r)) or any(r == q for _, q, _ in plan) or os.path.basename(r)[:-4] in ids
        while taken(rel): n += 1; rel = f'{folder}/{base}-{n}.png'
        plan.append((v, rel, folder))
    for v, rel, _ in plan: print(f'{"would copy" if a.dry_run else "copy"} {v["src"]} (run folder) -> art/library/{rel}')
    for i, dx in lib_doors.items(): print(f'{"would store" if a.dry_run else "store"} door_dx {dx} on library piece {i}')
    if a.dry_run: return
    idx = os.path.join(LIB, 'index.json')
    with open(idx + '.lock', 'w') as lk:
        fcntl.flock(lk, fcntl.LOCK_EX)
        lib = json.load(open(idx))
        for v, rel, folder in plan:
            src = v['src'] if os.path.isabs(v['src']) else os.path.join(run, v['src'])
            shutil.copyfile(src, os.path.join(LIB, rel))
            w, h = map(int, subprocess.run(['magick', 'identify', '-format', '%w %h', src], capture_output=True, text=True).stdout.split())
            lib.append({'id': os.path.basename(rel)[:-4], 'kind': folder, 'file': rel, 'w': w, 'h': h,  # w, h: the piece as drawn
                        'made_by': 'Retro Diffusion v2 (' + load_region(meta['region'])['generator']['prompt_style'] + '), map machine',
                        'prompt': v.get('prompt'), 'seed': v.get('seed'), 'cost_usd': v.get('cost'), 'date': today,
                        'license': "RD paid model, author's account", 'tags': [meta['region']], 'areas': [meta['area']],
                        'status': f'approved {today}', 'cat_kind': v['kind'], 'region': meta['region'],
                        'door_dx': v.get('door_dx'), 'door_by': v.get('door_by'),
                        'note': f'shrunk x{v["k"]} from the generated picture; from map machine run {os.path.relpath(run, MACHINE)}'})
        for e in lib:
            if e['id'] in lib_doors and e.get('door_dx') is None: e['door_dx'] = lib_doors[e['id']]
        tmp = idx + '.tmp'
        json.dump(lib, open(tmp, 'w'), indent=1)
        os.replace(tmp, idx)
    subprocess.run([sys.executable, os.path.join(LIB, 'tools', 'sheet.py')], check=True)


def main():
    ap = argparse.ArgumentParser(description='the map machine (art/machine/run.py; see the docstring)')
    sp = ap.add_subparsers(dest='cmd', required=True)
    r = sp.add_parser('read')
    r.add_argument('area'); r.add_argument('--painting', required=True); r.add_argument('--map', required=True)
    r.add_argument('--grid'); r.add_argument('--size'); r.add_argument('--style'); r.add_argument('--region', default='cotswolds')
    r.add_argument('--budget', type=float, default=3.0)
    for name in ('build', 'fix'):
        p = sp.add_parser(name); p.add_argument('run'); p.add_argument('--budget', type=float)
        if name == 'build': p.add_argument('--pieces-from', help='reuse the generated pieces of another run folder (no new cost)')
    p = sp.add_parser('adopt'); p.add_argument('run'); p.add_argument('--dry-run', action='store_true')
    a = ap.parse_args()
    {'read': cmd_read, 'build': cmd_build, 'fix': cmd_fix, 'adopt': cmd_adopt}[a.cmd](a)


if __name__ == '__main__':
    main()
