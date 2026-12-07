# Action battles, addendum A: the narrow strip

* **Author:** Carlos Morales (decisions); Claude (addendum)
* **Date:** 2026-12-07
* **Changes:** `design_draft.md` (approved 6 Dec), decision 6 ("Full arena, free movement in two directions") and the screen
  layout. The rules (pieces 1 to 4, rules 1 to 11, the B menu, the fixed steps, the tests) do not change.

## What the author chose

After playing the preview (https://claude.ai/artifact/S4vLSwcr7EpZt7LjgLcwfd, 7 Dec): "Narrow 2x. Both health bars on the top.
And we will need to animate the monsters just like we have movement when characters walk."

1. **The room is a narrow strip.** On screen it is 320 x 64 pixels; the world inside it is drawn at 2x, so the room is
   160 x 32 room pixels. Rowan starts on the left and the foe on the right. Free movement stays in both directions, so
   Rowan can still step up and down a little, but the fight is mostly left and right.
2. **The strip sits at the foot of the screen**, its floor from y 164 to 228. Above it the arena's picture shows a back
   wall; Rowan and the foe (96 pixels tall at 2x) stand in front of it.
3. **Both HP panels are on top:** Rowan's on the left (his name, HP as numbers, a bar), the foe's on the right (its name, a
   bar). AC is still not shown.
4. **Foes are animated** from frame lists (`battle.json moves.<id>.frames`: walk, tell, hurt), as the design already
   allows. A foe faces Rowan: one set of frames, drawn mirrored when it must face the other way, so each foe needs its
   frames drawn facing one way only.

## What this changes

| Where | Change | Who |
|---|---|---|
| `gfx/draw.js` | a sprite or image can be drawn mirrored (`opts.flip`); a handle's `flip(on)` | card |
| `systems/arena.js` | the room is drawn at `layouts.arena.at` (screen x, y of the room's top left) and `layouts.arena.zoom` (screen pixels per room pixel): positions, sprites, the slash and the tint scale with it; the picture is drawn once at `layouts.arena.picture_at`, its own size; the two HP panels with names and Rowan's HP numbers (`layouts.arena.panels`); a foe with frames is mirrored when it faces the other way from `frames.faces` | card |
| `core/content.js` | the three new layout fields are checked when present; `zoom` a whole number 1 to 4 | card |
| `battle.json` `arena.room` | `{w: 160, h: 32, wall: 4, hero: [10, 20], foe: [150, 20]}` | data (G1) |
| `battle.json` `moves.default.enter` | 0.6 s, so the spots stay far enough apart for rule 11 (below) | data (G1) |
| `battle.json` `moves.<id>.frames` | `faces: "left"` or `"right"`, the way the frames are drawn | data (C9) |
| `layouts.json` `arena` | `at [0, 164]`, `zoom 2`, `picture_at [0, 30]`, the panels at the top | data (G1) |
| arena pictures | 320 x 198 each: the back wall above, the floor strip below | art |

**Rule 11 in the strip.** The start spots must be farther apart than twice the longest reach plus Rowan's speed times the
longest `enter` (so a foe has entered before Rowan can reach it). In a 160-wide room the spots can be at most 140 apart;
with reach 34 and speed 90 that allows an `enter` under 0.8 s. The addendum sets 0.6 s (68 + 54 = 122, under 140). No rule
changes; the data check already tests this.

**The foes' art (C9)** grows from still pictures to frames: walk (2 frames), tell (1), hurt (1), facing one way, for the 16
Prologue and Chapter 1 foes. Its price is worked out and shown before anything is bought, as before (the design's figure was
about $4.50, at most $6, for single pictures; frames will cost more).

## Order

1. This addendum approved.
2. Card C6b (one card, steps numbered when written): the mirror in `gfx/draw.js`, the placement, zoom and panels in
   `systems/arena.js`, the layout checks in `core/content.js`. Fail-then-pass on a scratch copy, shown before it is queued.
3. G1: CinderKing's arena data and stand-in pictures in the strip; a device build with `"battle": "arena"` for the author.
4. C9: the foe frames, priced first.

## Alternatives

* **Zoom only the sprites, keep room pixels as screen pixels.** Rejected: at 2x the bodies would be large and the reach
  (34 screen pixels) shorter than a body, so blows would seem to land from inside each other.
* **Frames drawn for both directions.** Rejected: twice the art for every foe, for a look the engine can make by mirroring.
* **Only left and right, no up and down.** Not taken: it needs a change to the rules (core/arena.js); the strip's 32-pixel
  height already makes the fight mostly horizontal.
