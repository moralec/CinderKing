# Storm light: a strike lights the room, brightest from the window

* **Author:** Carlos Morales (decisions); Claude (design)
* **Date:** 2026-12-08 (revised the same day after the review, docs/designs/storm-light/review.md)
* **Status:** in review (docs/design-records/storm-light.md)
* **Changes:** the storm overlays' flash loop (`gfx/fx.js` overlay; `main.js` createFx extras). The tint, the rain drops, the
  overlay's choice by the pack's `lights`, and `fx.flash(ms, areas, alpha)` itself (the arena's warning calls it,
  systems/arena.js:219) do not change.

## What the author asked for

After playing on the handheld (7 Dec evening; story/PLAY-NOTES-2026-12-07.md, row 22):

* "Thunder should light the entire room (and more one area direct to the window!)"

On the mock-up (https://claude.ai/artifact/9VUngEEtUP5KvRh3TRJskq, the "Thunder lights the room" screen): "Visually both look
great." The new thunder claps were liked by ear ("I like the new thunder"); the middle one is already the game's `thunder`
(cinderking/assets/sfx/thunder.ogg, made by tools/sfx/make_sfx_storm.py).

Today, in Rowan's room, only the window's glass (the flash's `box`, 15 x 12 px at the room's `window` spot) turns white for
90 ms. Outdoors and over the storm-night painting (the vista), the whole screen turns white for 90 ms, once. This supersedes the
30 Nov rule for rooms ("flashes at the window only", sprints/cards/v2-window-flash, step 907): the author now wants the whole room
lit, the window most.

## The changes

1. **Strikes.** An overlay's `flash` may list `strikes`: the kinds of lightning it draws from, each with a `weight` and an
   optional `id`. Each time the flash comes round (`every`, ms, as today), one strike is picked by weight with the looks dice
   (`engine.looks`, main.js:272; never the world's dice). CinderKing gives three distances:

   | id | weight | room | window | beam | flicker (ms) | sound | delay_ms |
   |---|---|---|---|---|---|---|---|
   | near | 1 | 0.42 | 1.0 | 0.55 | 0-70, 120-200 | `thunder-near` | 50 |
   | middle | 2 | 0.30 | 0.95 | 0.42 | 0-60, 140-210 | `thunder` | 700 |
   | far | 2 | 0.16 | 0.8 | 0.25 | 0-110 | `thunder-far` | 1600 |

2. **Where the light falls.** A flash `at` a spot (a room's `window`) lights **the map's area on the screen** (the room's
   picture, not the black around a small room): `extras.mapArea()`. A flash with no `at` lights **the whole screen**, as today
   (outdoors the map fills the screen anyway; over the vista the painting does). No `mapArea` extra, or no current map: the whole
   screen. The light's colour is the flash's `light` (left out: `#ffffff`).
3. **One level for everything.** A strike has one level k(t), t in ms from the strike: 1 inside each `flicker` span, 0 between
   spans, and after the last span falling linearly from 1 to 0 over the flash's `fade` ms (left out: 0). The room light's alpha
   is `room · k`, the window's `window · k`, the beam's and the glow's from `beam · k`. All are in the `light` colour.
4. **The window, its glow and its beam** (only for a flash `at` a spot; a room with no such spot gets the room light only):
   * the spot's `box` (as today, px from the spot cell's corner) at `window · k`;
   * a **glow**: `glow.px` 1-px frames around the box, frame j (1..px) at `glow.alpha · k · (1 - j / (px + 1))`;
   * a **beam** falling straight down from the box's bottom edge (windows are in a top wall; a room with another window needs its
     own overlay): row i (0 .. `beam.length` - 1) is 1 px tall at y = box bottom + i, from x = box left - `beam.left` · i / length
     to box right + `beam.right` · i / length, alpha `beam · k · (1 - i / length)`; rows are cut to the map's area.
   The beam is rows of rects like the battle shadows (systems/battle.js:200-206), so no picture is needed.
5. **Drawn once a strike.** At the strike every rect (room light, window, glow frames, beam rows) is made once, on the `light`
   layer; each frame only their alpha changes (and their place, asked again each frame from `mapArea()` and the spot, since the
   camera can move); at the end they are destroyed. They draw over the rain drops: a flash washes the rain out, as a real one does.
6. **The strike ends with its overlay.** Each frame the strike checks the overlay id; when it changes (a new map, a script's
   travel, the morning) every rect is destroyed at once and the strike ends.
7. **The thunder comes after the light.** The strike's `sound` plays `delay_ms` after the strike starts, on the engine's clock, on
   its own (it does not hold the loop). A pending thunder is **dropped** when the overlay is set to none or to one with no `flash`
   (the morning, a lit room); it is **kept** when the next overlay also has a flash (walking out of the house into the storm, or
   the same overlay applied again after a talk: walk.refresh re-applies the overlay after every script).
8. **The next wait** starts when the light ends (spans and fade), as today's starts when the flash ends.

**Old data.** A `flash` with no `strikes` runs exactly today's code path (one white flash of `ms` at `alpha`, the sound at its
first frame, no fade, the next wait when it ends), so the landed tests step-693 (v2-m4-a) and step-907 (v2-window-flash) stay green
unchanged. A flash with both `strikes` and the old `ms`, `alpha` or `sound` is refused by the check.

## Data (CinderKing, overlays.json)

```json
"storm-indoor": { "tint": "#28324a", "alpha": 0.25, "loop": "rain",
  "flash": { "every": [4000, 8000], "at": "window", "box": [9, 1, 15, 12], "light": "#dce8ff", "fade": 260,
    "glow": { "px": 6, "alpha": 0.5 }, "beam": { "length": 120, "left": 30, "right": 22 },
    "strikes": [
      { "id": "near",   "weight": 1, "room": 0.42, "window": 1.0,  "beam": 0.55, "flicker": [[0, 70], [120, 200]], "sound": "thunder-near", "delay_ms": 50 },
      { "id": "middle", "weight": 2, "room": 0.30, "window": 0.95, "beam": 0.42, "flicker": [[0, 60], [140, 210]], "sound": "thunder",      "delay_ms": 700 },
      { "id": "far",    "weight": 2, "room": 0.16, "window": 0.8,  "beam": 0.25, "flicker": [[0, 110]],            "sound": "thunder-far",  "delay_ms": 1600 } ] } }
```

`storm` (Brindlemere outdoors) and `storm-vista` (the storm-night painting) get the same `light`, `fade` and `strikes` with no
`at`, `box`, `glow` or `beam` (the whole screen lights; `window` and `beam` strengths unused). All times are ms.

## Checks

A new `checkOverlays(overlays, audio)` in core/content.js (none exists today; content.js:120 loads the file as is). For each
overlay with a `flash`: `every` two numbers, first <= second; `at` a string with `box` four whole numbers; old fields (`ms` > 0,
`alpha` 0-1, `sound` in audio.json) or `strikes`, never both; `light` `#rrggbb`; `fade` >= 0; `glow` {px whole 1-16, alpha 0-1};
`beam` {length whole > 0, left/right >= 0}; each strike: `weight` > 0, `room`/`window`/`beam` 0-1, `flicker` a non-empty list of
[start, end] with 0 <= start < end and each start after the last end, `sound` in audio.json, `delay_ms` >= 0, `id` a string if
given. A file with no overlays (the sample game's `{"overlays": 1}`) passes.

## Where

| Where | Change |
|---|---|
| `gfx/fx.js` | in the flash loop, beside today's path: pick a strike, make its rects once, k(t) per frame, places per frame, end with the overlay id, the delayed sound with the keep/drop rule, the next wait after the light |
| `main.js` | `extras.mapArea()`: the current map's area on the screen (`map.toScreen` of its corners, cut to the screen), or null with no map |
| `core/content.js` | `checkOverlays` (above) |
| `hook.js` | `window.__game.fx = { lastStrike: {index, id, at} }` (`at` = clock.now() at the strike), so a test can wait for a strike without guessing the dice |
| `overlays.json`, `audio.json`, `assets/sfx` | the data; `thunder-near`, `thunder-far` added (tools/sfx/make_sfx_storm.py --all) **before** the card's data, so the sounds exist when the check asks |

One card. Its tests: a strike lights the map's area (not the screen) in a small room and the whole screen with no `at`; k(t)
(on in spans, off between, the fade); the beam's first and last rows; the rects end at once when the overlay changes; the thunder
plays after `delay_ms`, is kept across an overlay with a flash and dropped by one without; the old path unchanged (693, 907 run).

On the handheld the beam is up to 120 small rects plus 6 glow frames per strike, made once and freed at the end; checked at 60 fps
on the RG40XXV in the card's device run.

## Alternatives

* **A painted light picture per room.** Rejected for now: every room with a window would need one; rows from data give the same
  shape at no art cost, and a picture can still be added later.
* **One strike kind, brighter.** Rejected: the far, dim flickers with late rumbles make the storm feel large; the author liked the
  three distances in the mock-up.
* **Light the whole screen indoors too.** Rejected: around a small room the black border would turn pale; only the room should
  light.
