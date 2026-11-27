# Art library

Every art piece made for the game, filed so it can be reused in other areas (author, 25 Nov: "any element we create goes into a library").

- `index.json`: one entry per piece: id, kind, file, size (game pixels), made_by, prompt, seed, cost_usd, date, license, tags, areas, status (test | new | approved <date> | used in <card>), `cat_kind` (its key in sizes.json, or null for covers and tilesets), `region` (e.g. `cotswolds`; null for characters and covers), and for buildings `door_dx` (the door's column, px from the trimmed piece's left edge) once the map machine has found it.
- `sizes.json`: the size catalogue, one entry per kind of object: `w`, `h` (the footprint the picture must fit inside, in 16 px tiles), `base_h` (bottom rows solid on the walk grid), `over_rows` (rows above the base drawn over Rowan), `door: "front-centre"` for buildings, `check_base` (base rows must be 90% opaque). The anchor of an object is the bottom-left tile of its base. Read by the map machine (`art/machine/`).
- Folders by kind: buildings/, trees/, props/, tiles/ (Retro Diffusion tilesets: 16 px tiles, grass to X transitions), water/, characters/, covers/.
- `library.png`: the contact sheet (`python3 tools/sheet.py` rebuilds it).
- `tools/rdgen.py <kind> <id> <style> <w> <h> "<prompt>" [seed=.. cutbg=true cat_kind=.. region=.. tags=a,b areas=x] [--out DIR]`: one Retro Diffusion piece straight into the library and the index (`--cost`: free price check). With `--out DIR` the piece and its entry go to DIR (DIR/<kind>/<id>.png, DIR/index-fragment.json) instead: the map machine generates into its run folders, and pieces join the library only through `python3 art/machine/run.py adopt <run>` after the author's OK. The key lives in agent/keys.json (private, never committed).

Notes: rd_plus__topdown_asset takes 64 px and up; small props are made at 64 and trimmed. Prefer `cutbg=true` (a magenta background cut from the corners inward) over `remove_bg=true`, which can erase parts of a piece: it ate the front wall of Maren's cottage (25 Nov). Pieces are at game scale: put them on the 16 px grid, never rescale.
