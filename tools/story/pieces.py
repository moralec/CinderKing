"""Behaviour pieces (design docs/designs/behaviour-pieces/DESIGN.md, D1): a named piece of the game's sources that the compiler
expands, at build time, into the plain script the engine already runs. The engine has no piece of its own for it, so every
check of the compiler (validate, the begins flags, the line list, the once-ids lint, the fit checks) still sees an ordinary
`says` entry.

What it copies: Tuxemon's behaviours, a short name that expands into plain conditions and actions (`talk.py`; the study,
tuxemon.md:288-297, 624-626), and Solarus's chest for the piece's fields (solarus.md:216-226, `EntityData.cpp:113-128`).

One piece so far, the container: a thing that opens the loot screen. Its compiled shape is

    {"when": ["not:used:<id>"],
     "do": [{"if": ["not:searched-<id>"], "do": [{"say": <look>, "who": <who>, "mood": <mood>}, {"set-flag": "searched-<id>"}]},
            {"open": "loot", "with": {"id": <id>, "title": <title>, "items": <items>}},
            {"if": ["used:<id>"], "do": <emptied>}]}

The look is said the first time only. The loot screen marks the thing used once it is emptied (pages/loot.js, card V2OP),
which ends the entry; `emptied` runs on the visit that empties it. The first block is left out when `look` is empty, the last
when `emptied` is empty.
"""

# the flag that remembers the look was said, and the condition that ends the entry, as the engine and the saves know them
SEARCHED = "searched-"
USED = "used:"
NOT = "not:"
LOOT_PAGE = "loot"


def searched_flag(tid):
    """The flag a container sets once its look is said: searched-<id> (the saves and story/flags.json know it by this name)."""
    return SEARCHED + tid


def container_entry(tid, look, who, mood, title, items, emptied):
    """The one `says` entry of a container (D1).

    tid: the thing's id; look: the lines said the first time (a list; empty: no look); who, mood: who says them and how (needed:
    no default is written here, each reader passes what it passes today); title: the loot screen's title; items: the item ids in
    it (a list); emptied: the commands run on the visit that empties it (a list; empty: none).

    Fresh lists and dicts each call, so a reader may append to what it gets (the keepsake tip does)."""
    seen = searched_flag(tid)
    do = []
    if look:
        do.append({"if": [NOT + seen], "do": [{"say": list(look), "who": who, "mood": mood}, {"set-flag": seen}]})
    do.append({"open": LOOT_PAGE, "with": {"id": tid, "title": title, "items": list(items)}})
    if emptied:
        do.append({"if": [USED + tid], "do": list(emptied)})
    return {"when": [NOT + USED + tid], "do": do}
