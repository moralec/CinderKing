# Review 1 of the map machine draft 1 (fresh-context reviewer, 25 Nov 2026)

1. Vision step has no defined way to run; a Python run.py cannot start a subagent. Fix: API with a key in agent/keys.json, cost logged.
2. Grid size from painting/16 gives 79x53 for the 1264x848 crypt painting, not 24x16. Fix: --grid or --size required; resample.
3. Library reuse near zero: index kinds are folders, no region, sizes off. Fix: cat_kind + region in index; expect generation first runs.
4. "Generate at exactly the catalogue size" impossible (RD >= 64 px; cutbg trims). Fix: fit inside footprint; whole-factor shrink; check <= footprint.
5. Catalogue size ambiguous (picture vs solid base vs roof line); anchor undefined. Fix: base_h, over_rows per kind; anchor bottom-left of base.
6. Doors not automatic (v16 needed dx=8 by hand). Fix: door centred in prompts; door_dx found once by vision, stored.
7. No one fills solid cells without objects (v16: 138 solid-bare). Fix: filler stage, threshold < 5%.
8. "No hole" check would miss the lost wall (open to the edge). Fix: base rows >= 90% opaque.
9. Fix loop may not converge (vision problems mostly placement). Fix: regenerate only checked piece problems; keep best; rest to report.
10. Fix loop fills the shared library with rejects (rdgen writes there). Fix: generate into run folder; library after approval.
11. Outputs don't match the game (paint.json holds {image, over}; MAPS grid decides walls). Fix: paint.json fragment + MAPS rows; map key.
12. Ground step underspecified (hand-measured layout, two types only, dungeon walls). Fix: tileset layout contract; Brindlemere first, crypt later; numbered grid for vision.
