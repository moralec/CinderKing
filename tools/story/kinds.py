"""Thing kinds (design compiler-any-game, "Kinds"): a named set of values for a thing, in <root>/story/kinds.json.

    {"kinds": 1, "list": {"chest": {"who": "$hero", "mood": "calm", "sprite": "containers:box", "solid": true, "is": "container"}}}

A placed thing names its kind (the line `kind:` of an entry of a containers draft) and takes the kind's values; a value the
entry gives itself wins. `who`: "$hero" becomes the game's hero id when the pack is compiled.

`is` names a behaviour piece (design behaviour-pieces, D2), which the compiler expands into a plain script (pieces.py):
"container" opens the loot screen. It replaced `"loot": true`, which is refused with its new form. `sprite_used` is the
thing's picture once used (an opened chest), copied onto the thing.
"""
import json
import os
import re

FILE = os.path.join("story", "kinds.json")
HERO = "$hero"
# a kind's fields and the type of each
FIELDS = {"who": str, "mood": str, "once": bool, "sprite": str, "sprite_used": str, "solid": bool, "is": str}
# the behaviour pieces a kind may be (`is`), each one a function of pieces.py
CONTAINER = "container"
PIECES = (CONTAINER,)
# a field a kind had once, and how it is written now
OLD = {"loot": '"is": "container"'}


def moved(field):
    """The message for a field that has a new form (OLD)."""
    return f"`{field}` is now written {OLD[field]} (design behaviour-pieces, D2)"


class KindError(Exception):
    pass


def load(root):
    """The kinds of the game sources at *root*: {name: {field: value}}; {} when the game has no kinds file. A file that is not
    in the shape above raises KindError with one line for each problem."""
    path = os.path.join(root, FILE)
    try:
        with open(path, encoding="utf-8") as f:
            d = json.load(f)
    except FileNotFoundError:
        return {}
    except ValueError as e:
        raise KindError(f"{FILE}: not JSON ({e})")
    errs = validate(d)
    if errs:
        raise KindError("\n".join(errs))
    return {name: dict(k) for name, k in d["list"].items()}


def validate(d):
    """Problems of a kinds file, one line each (empty list = fine)."""
    if not isinstance(d, dict) or d.get("kinds") != 1 or not isinstance(d.get("list"), dict):
        return [f"{FILE}: expected {{\"kinds\": 1, \"list\": {{<kind>: ...}}}}"]
    errs = [f"{FILE}: unknown key \"{k}\" (allowed: kinds, list, note)" for k in d if k not in ("kinds", "list", "note")]
    for name, k in d["list"].items():
        P = f"{FILE}: {name}"
        if not re.fullmatch(r"[a-z0-9][a-z0-9-]*", name):
            errs.append(f"{P}: a kind's name is letters, digits and -")
        if not isinstance(k, dict):
            errs.append(f"{P}: expected an object")
            continue
        for f, v in k.items():
            if f in OLD:
                errs.append(f"{P}: {moved(f)}")
            elif f not in FIELDS:
                errs.append(f"{P}: unknown field \"{f}\" (a kind has {', '.join(FIELDS)})")
            elif not isinstance(v, FIELDS[f]) or (FIELDS[f] is str and not v):
                errs.append(f"{P}.{f}: expected {'true or false' if FIELDS[f] is bool else 'a text'}")
            elif f == "is" and v not in PIECES:
                errs.append(f"{P}.is: no piece \"{v}\" (the pieces: {', '.join(PIECES)})")
        if k.get("once") and k.get("is"):
            errs.append(f"{P}: a kind is `once` (said once, then used) or `is` a piece (\"{CONTAINER}\": it opens the loot "
                        f"screen), not both")
        if (k.get("once") or k.get("is")) and not k.get("who"):
            errs.append(f"{P}: a kind with `once` or `is` needs `who` (\"{HERO}\", or a person id): who says the entry's line")
    return errs


def values(kinds, name, own, hero):
    """The values of a thing of the kind *name*: the kind's, with the entry's own values (*own*: {field: value}) winning, and
    "$hero" in `who` replaced by the game's hero id. KeyError(name) when the game has no such kind."""
    if name not in kinds:
        raise KeyError(name)
    out = dict(kinds[name])
    out.update({f: v for f, v in own.items() if f in FIELDS})
    out.setdefault("mood", "calm")
    if out.get("who") == HERO:
        out["who"] = hero
    return out


def own_value(field, text):
    """An entry's own value as its draft line writes it (`once: yes`, `sprite: containers:box`): the typed value, or
    ValueError."""
    if field in OLD:
        raise ValueError(moved(field))
    if FIELDS[field] is bool:
        t = text.strip().lower()
        if t in ("yes", "true"):
            return True
        if t in ("no", "false"):
            return False
        raise ValueError(f"`{field}:` is yes or no, not \"{text.strip()}\"")
    if not text.strip():
        raise ValueError(f"`{field}:` is empty")
    if field == "is" and text.strip() not in PIECES:
        raise ValueError(f"`is:` names no piece \"{text.strip()}\" (the pieces: {', '.join(PIECES)})")
    return text.strip()
