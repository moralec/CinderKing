# Card V2ST: the narrow strip (steps 966-968)

Card C6b of the action battle (addendum A, `docs/designs/action-battle/addendum-strip.md`, approved 7 Dec, "This is approved";
record `docs/design-records/action-battle.md`). Queue after V2AM.

**Why.** The author played the arena in three shapes and chose a narrow strip at 2x with both HP panels on top, and foes animated
and turning to face Rowan. The rules (`core/arena.js`) do not change. This card lets the data say where the room is on the screen
and how big it is drawn, adds the two panels, and draws a foe's one-way frames mirrored when Rowan is on its other side. Every new
field is optional; left out, the arena draws exactly as V2AS made it (step 960's checks still pass). CinderKing's own strip data
comes later, on the Claude side (G1).

**What it copies.** Phaser's `setFlipX` for the mirror; the existing `pages/parts.js` `panel` and `label` for the panels. No code from
Solarus or Tuxemon.

| step | files | what |
|---|---|---|
| 966 | `gfx/draw.js` | `opts.flip` on `sprite` and `image`; a handle's `flip(on)`; `drawn()` lists `flip: true` for a mirrored part only |
| 967 | `core/content.js` | `layouts.json arena` `at`, `zoom` (1-4), `picture_at`, `panels`, and `moves.<id>.frames.faces` checked when given |
| 968 | `systems/arena.js` | the room at `at` and `zoom` (sprites, slash, tint grow with it; text offsets stay screen pixels), the picture at `picture_at`, the HP panels (Rowan's numbers kept up to date), the foe mirrored to face Rowan |

**The tests:** `tests/step-966.mjs` runs `gfx/draw.js` on a stand-in Phaser scene that records `setFlipX`. `tests/step-967.mjs` loads
the engine's sample game with each field good and bad. `tests/step-968.mjs` uses V2AM's stage (`_stage.mjs`, `mk.mjs`, `fakes.mjs`,
with `flip` added to the fake draw; `assets/game/` is V2AM's). It sets the strip from the addendum (`at [0, 164]`, `zoom 2`,
`picture_at [0, 30]`, a 160 x 32 room), then checks where things are drawn, the panels and their order, the slash, the die, Rowan's
HP numbers after a hurt, and the mirror in three cases.

**Fail, then pass** (7 Dec, scratch copy of `engine/` as committed after V2AM; the reference diffs rebuild the three files exactly):

| test | before | +966 | +967 | +968 |
|---|---|---|---|---|
| step 966 | FAIL | pass | pass | pass |
| step 967 | FAIL | FAIL | pass | pass |
| step 968 | FAIL | FAIL | FAIL | pass |

**Older tests** (laid out as `sprints/v2pipe.sh` does: every landed card's tests minus the superseded ones, and the review tests):
before 258 pass, 12 fail (9 old plus this card's three); after, 261 pass, 9 fail. The 9 are the same ones the pipeline listed after
V2AM: steps 898, 927, 691, 699, 701, 868, 947, 763 and r15.
