# Inspection: brindlemere-painted (27 Nov)

`python3 -I tools/maps/inspect_map.py art/machine/out/brindlemere/p01-painted/result.png art/machine/out/brindlemere/p01-painted/over.png --name brindlemere-painted`
(sections in `sections/brindlemere-painted/`; all 16 quads looked at).

| # | What | Finding |
|---|---|---|
| 1 | magenta / purple | none (a whole painting: nothing keyed) |
| 2 | pieces cut off or erased | none; the three patches (sheep, waterfall, bench) meet their surroundings without a step |
| 3 | pixels bigger than the world's | none (one box reduction from 4K) |
| 4 | floating / misaligned | none |
| 5 | seams | none |
| 6 | items or doors under the over layer | none; no over pixel on any door, out cell or story spot; reeds taken out of the over layer |
| 7 | hanging clothes | none; Orwyn's wall has a fishing net and rod (cell 17, rows 18..19), as on the current map: left for the author |
| - | open cells inside buildings | none: every building's whole picture is solid but its door (mark_area.py) |

Nothing to fix through the machine. The door->person lane is a room rule only. Details: board/designs/painted-map-test/ready/README.md.
