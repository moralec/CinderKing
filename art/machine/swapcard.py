#!/usr/bin/env python3
"""swapcard.py <run dir> <round> <step> [--card CK-89] [--title "..."] : write a light, copy-only sprint card that puts a map machine
run's picture into the game (author, 25 Nov: integrate the map, then polish as I play). Reads <run>/paint-fragment.json (which files go
where) and <run>/maps-rows.json (the grid the picture was built on). Writes ~/Work/localAI/bench/coding-semi/plans/<round lower>-<map>-map/
(00-OVERVIEW.md, chunk-<step>.md, chunks.json, sprint.json, assets/, tests/lib.mjs + tests/chunk-<step>.mjs). It never edits
sprints.json or writes a READY marker: the game agent validates red/green and queues it.
The test: the files are the run's (same bytes), the picture is the map's size (16 px a tile), the game draws it under the people,
and the map's grid in the game is still the one the picture was built on (a picture swap must not need a grid change)."""
import hashlib, json, os, shutil, subprocess, sys
a = sys.argv[1:]; run, rnd, step = a[0], a[1], int(a[2])
opt = {a[i][2:]: a[i + 1] for i in range(3, len(a) - 1, 2) if a[i].startswith('--')}
CS = os.path.expanduser('~/Work/localAI/bench/coding-semi')
frag = json.load(open(os.path.join(run, 'paint-fragment.json'))); rows = json.load(open(os.path.join(run, 'maps-rows.json')))
mkey = rows['map']; folder = f"{rnd.lower()}-{mkey}-map"; P = os.path.join(CS, 'plans', folder)
if os.path.exists(P): sys.exit(f'{P} exists: pick a new round name')
os.makedirs(os.path.join(P, 'tests')); os.makedirs(os.path.join(P, 'assets'))
copies, sums = [], {}
for src, dst in frag['copy'].items():
    name = os.path.basename(dst); shutil.copy(os.path.join(run, src), os.path.join(P, 'assets', name))
    copies.append((f'plans/{folder}/assets/{name}', dst)); sums[dst] = hashlib.sha256(open(os.path.join(P, 'assets', name), 'rb').read()).hexdigest()
W, H = len(rows['rows'][0]), len(rows['rows'])
card = opt.get('card', 'CK-89'); title = opt.get('title', f"the {mkey} map's new picture from the map machine")
shutil.copy(os.path.join(CS, 'plans', 'ck87b-prologue', 'tests', 'lib.mjs'), os.path.join(P, 'tests', 'lib.mjs'))
cp = '\n'.join(f'cp {s} {d}' for s, d in copies)
open(os.path.join(P, f'chunk-{step}.md'), 'w').write(f"""# Step {step} (map): {title}

**What the player gets.** The {mkey} map drawn from its new picture (made by the map machine, approved by the author). Walls, doors,
water and people do not move: only the picture under them and the roofs and tree tops above Rowan change.

**Files.** Copies only: {', '.join(d for _, d in copies)}. No code and no data file changes (`data/paint.json` already names these files).

**Do.** Copy, do not open or redraw, and change nothing else:

```
{cp}
```

**Contract.** The files are the copies (same bytes); the picture is {W * 16} x {H * 16} ({W} x {H} tiles of 16 px); in the game the
{mkey} map is drawn from it, and its grid is unchanged.

**Acceptance test.** `node plans/{folder}/tests/chunk-{step}.mjs` (about 3 min); then the suite's `engine.drawn`, `ui.doors` and a short
regression.
""")
open(os.path.join(P, 'tests', f'chunk-{step}.mjs'), 'w').write(f"""// step {step} (map): {title} (copy-only map swap, written by art/machine/swapcard.py)
import {{ run }} from './lib.mjs';
const SUMS = {json.dumps(sums)};
const ROWS = {json.dumps(rows['rows'])};
run({step}, {{ must: ['engine.drawn'], also: ['ui.doors', 'ui.title.new'] }}, async (t) => {{
  await t.play(); await t.ev('window.__game.actions.setEncounters(false)');
  for (const [f, want] of Object.entries(SUMS)) {{
    const got = await t.ev(`fetch('${{f}}').then(r => r.arrayBuffer()).then(b => crypto.subtle.digest('SHA-256', b)).then(h => Array.from(new Uint8Array(h)).map(x => x.toString(16).padStart(2, '0')).join(''))`);
    t.must(got === want, `${{f}} is not the map machine's picture (its bytes differ)`);
  }}
  const size = await t.ev(`new Promise(res => {{ const i = new Image(); i.onload = () => res([i.width, i.height]); i.src = '{list(sums)[0]}'; }})`);
  t.must(size[0] === {W * 16} && size[1] === {H * 16}, `the picture is ${{size[0]}} x ${{size[1]}}, not {W * 16} x {H * 16}`);
  const grid = await t.ev(`(MAPS['{mkey}'] && MAPS['{mkey}'].rows) || null`);
  t.must(grid && JSON.stringify(grid) === JSON.stringify(ROWS), 'the {mkey} map\\'s grid in the game is not the one the picture was built on: a picture swap must not need a grid change');
  await t.ev(`window.__game.actions.travel('{mkey}', 2, 2)`).catch(() => null); await t.ev('T.idle(3000)');
  const drawn = await t.ev(`G.scene && G.scene.children.list.some(o => o.texture && /paint|town|{mkey}/.test(o.texture.key) && o.type === 'Image')`);
  t.must(drawn, 'the {mkey} map is not drawn from its picture in the game');
}});
""")
open(os.path.join(P, 'chunks.json'), 'w').write('[\n ' + json.dumps({"id": f"chunk-{step}", "file": f"chunk-{step}.md", "feature": "map", "integration": False,
    "title": f"{title}: copies of {', '.join(d for _, d in copies)}, no code", "touches": [d for _, d in copies], "test": f"node plans/{folder}/tests/chunk-{step}.mjs"}) + '\n]\n')
json.dump({"round": rnd, "theme": f"{mkey}-map", "steps": [step]}, open(os.path.join(P, 'sprint.json'), 'w'))
open(os.path.join(P, '00-OVERVIEW.md'), 'w').write(f"""# Card run {rnd} ({mkey} map): a new picture for the {mkey} map

A copy-only map swap written by `art/machine/swapcard.py` from the map machine run `{run}`. **One card** ({card} on the board),
**light** (no gate chunk), from the build of the run before.

| step | what the player gets | kind of step |
|---|---|---|
| {step} | {title} | **copies** |

## How a step is measured

**Done = the step's test exits 0**, `node plans/{folder}/tests/chunk-{step}.mjs` in the game folder (about 3 min). Never edit a test or
the suite.

## Rules

- The rules of `plans/r4-fix4a/00-OVERVIEW.md` hold. **Touch only the files your step names.**
""")
print(P)
