#!/usr/bin/env python3
"""Card V2GR's data: the Gear page on the shared parts (board/designs/gear-v2 and board/designs/inline-all "Gear", approved 29 Nov):
Rowan at 2x in the middle of twelve places in Exiled Kingdoms' 4 x 4 frame (the author: "12 same grid as exiled kingdoms"), the bag's
things that fit the place under the cursor on the right, the strip below; no keys line.

Run from game-v2/ (or a copy) BEFORE queuing: python3 <this> . It adds layouts.gear and texts.gear. Inside the save the places keep the
items' own slot names (weapon = Right hand, shield = Left hand, hands = Gloves, wrists = Bracers, waist = Belt, feet = Boots), so old
saves load and core/bag.js wear() needs no change; the second ring is worn under `ring2`. layouts.json and texts.json keep their own
indent (read from the file). Idempotent."""
import json, os, sys

root = sys.argv[1] if len(sys.argv) > 1 else '.'
lp, tp = os.path.join(root, 'data', 'layouts.json'), os.path.join(root, 'data', 'texts.json')
L, T = json.load(open(lp)), json.load(open(tp))
def indent_of(p):
    second = open(p).read().split("\n")[1]
    return len(second) - len(second.lstrip(" ")) or 2

L['gear'] = {
  "note": "the Gear page (pages/gear.js, card V2GR; board/designs/gear-v2, board/designs/inline-all 'Gear', approved 29 Nov): the inline frame, Rowan at 2x in the middle of twelve places (Exiled Kingdoms' 4 x 4 frame, at = [column, row]), what in the bag fits the place under the cursor on the right, his AC / Hit / Dmg under it; the strip names the place and what is in it. `worn` is the key in state.hero.worn (the items' own slot names), `fits` the slot an item must have",
  "ground": "#d0d8c0", "panel": [4, 4, 312, 170], "strip": [4, 178, 312, 58], "title": [12, 12],
  "doll": [12, 24, 134, 140], "doll_fill": "#ece6d0",
  "cols": [16, 49, 82, 115], "rows": [28, 62, 96, 130], "slot": 26, "icon_d": 5, "ring": 2,
  "rowan": [34, 44], "rowan_scale": 2,
  "places": [
    {"id": "head", "worn": "head", "fits": "head", "at": [0, 0]},
    {"id": "armor", "worn": "armor", "fits": "armor", "at": [1, 0]},
    {"id": "gloves", "worn": "hands", "fits": "hands", "at": [2, 0]},
    {"id": "neck", "worn": "neck", "fits": "neck", "at": [3, 0]},
    {"id": "left_hand", "worn": "shield", "fits": "shield", "at": [0, 1]},
    {"id": "right_hand", "worn": "weapon", "fits": "weapon", "at": [3, 1]},
    {"id": "ring1", "worn": "ring", "fits": "ring", "at": [0, 2]},
    {"id": "ring2", "worn": "ring2", "fits": "ring", "at": [3, 2]},
    {"id": "cloak", "worn": "cloak", "fits": "cloak", "at": [0, 3]},
    {"id": "bracers", "worn": "wrists", "fits": "wrists", "at": [1, 3]},
    {"id": "boots", "worn": "feet", "fits": "feet", "at": [2, 3]},
    {"id": "belt", "worn": "waist", "fits": "waist", "at": [3, 3]}
  ],
  "fits_title": [158, 30], "grid": [158, 44], "grid_cols": 4, "grid_rows": 2, "pitch": 32,
  "more_up": [290, 44], "more_down": [290, 76],
  "stats": [[158, 120], [158, 134]],
  "lines": [[12, 186], [12, 200]],
  "cursor_ink": "#e0b030", "slot_fill": "#f0f0dc", "slot_edge": "#203020", "empty_fill": "#e4ead8", "empty_edge": "#789070",
  "choices": {"note": "the box of choices, as the item screen's (layouts.itemscreen.choices): anchored at its bottom right corner", "right": 306, "bottom": 166, "pad_x": 6, "pad_top": 6, "pad_bottom": 4, "row": 14}
}
T['gear'] = {
  "note": "the Gear page (pages/gear.js, card V2GR): no keys line (A selects, B goes back)",
  "title": "GEAR",
  "places": {"head": "Head", "armor": "Armour", "gloves": "Gloves", "neck": "Neck", "left_hand": "Left hand", "right_hand": "Right hand",
             "ring1": "Ring", "ring2": "Ring", "cloak": "Cloak", "bracers": "Bracers", "boots": "Boots", "belt": "Belt"},
  "place": "{place}  {name}",
  "fit_none": "Nothing in the bag fits it.", "fit_one": "1 thing in the bag fits it.", "fit_many": "{n} things in the bag fit it.",
  "fits": "Fits the {place}",
  "stats": ["AC {ac}  Hit {hit}", "Dmg {dmg}"],
  "for_worn": "{name} (for the {was})",
  "dmg": "Dmg {now}, was {was}.", "ac": "AC {now}, was {was}.",
  "look": "Look", "change": "Change", "off": "Take off", "wear": "Wear", "wield": "Wield"
}
for p, d in ((lp, L), (tp, T)):
    ind = indent_of(p)
    with open(p, 'w') as f:
        json.dump(d, f, indent=ind, ensure_ascii=False)
        f.write('\n')
print('layouts.gear and texts.gear set')
