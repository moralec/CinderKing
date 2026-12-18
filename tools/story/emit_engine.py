"""The engine emitter (engine v2 DESIGN 6.1; APPENDIX-A A4): a chapter's whole story pack, data/story/<chapter>.json.

    python3 tools/story/compile.py P --out tools/story/out [--maps <dir of .tmj>]

The compiler (compile.py) does every check on the sheet first: each string a quote of the approved script or declared new
(D2), every script line placed, conditions. Only a clean compile is emitted. This module then turns the compiler's model and
the sheet's things, events, locks and gives_quest into the pack, in A4's key order, so two compiles of one sheet are the same
bytes. What the game already has (the cast, the items, the monsters, the declared quests) is asked of sources.Sources.

A sheet's scenes say some of the engine's data in prose ("the first time the hero steps out of his house after opening the
chest"). The sheet's `staging` (the setup; design compiler-any-game, "The setup") says what the prose means for the engine:
spots, which commands a scene runs, the conditions a place holds under, the drafts a reader reads. The setup carries no
player words of its own (its pages are references into the sheet: {"ref": ...}), except the pack title (a quote, checked)
and a closed door's line (new text). A sheet with no `staging`, or with keys missing, gets the default of each (setup_of).
The sheet's `notes` are listed in the report.

After emitting, validate() checks the pack against A4 (keys, commands of the schema file, conditions, flags, spots of the
map exports, people, items, scenes) and quote_check() checks every player-facing string in it once more.
"""
import copy
import glob
import json
import os
import re

import conds
import fit
import pieces
from sheet import DELETE

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))

PACK_KEYS = ["pack", "chapter", "title", "from", "flags", "start", "places", "talks", "things", "scenes", "triggers",
             "quests", "journal", "gates", "locks", "doors", "lights", "sounds", "spoken", "patches", "encounters", "texts"]

# What the engine understands (the verbs of a script and their fields, the condition forms, the trigger kinds, the map object
# kinds, the pages) is written once, in the engine's schema file; load_schema() reads it. One path, found from this tool's place.
SCHEMA = os.path.join(ROOT, "engine", "core", "schema.json")
SCHEMA_PARTS = ("commands", "conditions", "triggers", "objects", "pages")
# the keepsakes table's Title column (counted from 0; the 12th, after the id): a container's loot screen title (behaviour-pieces D4)
KS_TITLE = 11


class Ref:
    """A reference to words in the sheet: pages of an event of a scene (optionally a slice), or a flag it sets."""
    def __init__(self, scene, event, field="pages", lo=None, hi=None, who=None):
        self.scene, self.event, self.field, self.lo, self.hi, self.who = scene, event, field, lo, hi, who

    def __repr__(self):
        return f"Ref(Scene {self.scene} {self.event}.{self.field}[{self.lo}:{self.hi}])"


class QuestOn:
    """The quest a scene's gives_quest turns on."""
    def __init__(self, scene):
        self.scene = scene


# --- the setup: what the sheet's prose means for the engine (the sheet's `staging`) --------------------------------------

SETUP_LISTS = ("start", "places", "triggers", "patches", "lights", "sounds")
SETUP_OBJECTS = ("maps", "gates", "spans", "events", "not_data", "scenes", "doors", "items")


def setup_of(sh):
    """The sheet's setup with the default of every missing key filled in: [] for the lists, {} for the objects; a draft key
    (signs, cellar, thoughts, ...) that is not there stays away, and its reader returns nothing; `title` is left to the
    emitter, which warns. {"ref": {...}} and {"quest-of": n} are read into Ref and QuestOn, and a "//" string, a note beside
    an entry, is skipped wherever it sits. A sheet with no `staging` gets all the defaults."""
    def read(v):
        if isinstance(v, dict):
            v = {k: x for k, x in v.items() if k != "//"}
            if set(v) == {"ref"} and isinstance(v["ref"], dict):
                r = v["ref"]
                return Ref(r.get("scene"), r.get("event"), r.get("field", "pages"), r.get("lo"), r.get("hi"), r.get("who"))
            if set(v) == {"quest-of"}:
                return QuestOn(v["quest-of"])
            return {k: read(x) for k, x in v.items()}
        if isinstance(v, list):
            return [read(x) for x in v]
        return v
    st = read(sh.get("staging") or {})
    for k in SETUP_LISTS:
        st.setdefault(k, [])
    for k in SETUP_OBJECTS:
        st.setdefault(k, {})
    return st


# --- inputs -------------------------------------------------------------------------------------------------------------

def load_json(path, default=None):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except FileNotFoundError:
        return default


def load_schema(path=None):
    """The engine's schema file: (schema, where it is). The compile stops when the file is missing or a part of it is."""
    path = path or SCHEMA
    d = load_json(path)
    if d is None:
        raise SystemExit(f"emit_engine: the schema file {path} does not exist: it says what the engine understands (commands, "
                         f"conditions, triggers, objects, pages), and the compiler reads it from this one path")
    lost = [k for k in SCHEMA_PARTS if k not in d]
    if d.get("schema") != 1 or lost or not isinstance(d.get("commands"), dict):
        raise SystemExit(f"emit_engine: the schema file {path} wants \"schema\": 1 and the parts {', '.join(SCHEMA_PARTS)}"
                         + (f" (missing: {', '.join(lost)})" if lost else ""))
    return d, os.path.relpath(path, ROOT) if os.path.abspath(path).startswith(os.path.abspath(ROOT) + os.sep) else path


def load_maps(content, extra_dirs=(), kinds=None):
    """{map id: {"spots", "doors", "exits", "blocks", "zones", "cells", "source"}} from the map exports: any .tmj in the given
    folders (--maps), then the game folder's own, <content>/data/maps/ (the installed one wins). A name missing from an
    installed map is an error; from any other export, a warning (a gap). "odd": the objects whose type is not one of *kinds*
    (the schema file's `objects`; None: not checked), as (name, type). "cells": {name: (x, y)}, the cell a thing at
    map#name stands on: a spot's own cell (the object's x and y divided by the map's tile size, rounded down, the engine's
    rule in core/tiled.js), a door's `out` cell."""
    maps = {}
    installed = os.path.join(content, "data", "maps")
    for folder in [*extra_dirs, installed]:
        own = os.path.abspath(folder) == os.path.abspath(installed)
        for p in sorted(glob.glob(os.path.join(folder, "*.tmj"))):
            t = load_json(p)
            mid = next((x["value"] for x in t.get("properties", []) if x["name"] == "id"), None)
            if not mid:
                continue
            m = {"spots": set(), "doors": set(), "exits": set(), "blocks": set(), "zones": set(), "cells": {}, "odd": [],
                 "source": os.path.relpath(p, content) if own else p, "tmj": True, "installed": own}
            tw, th = t.get("tilewidth") or 16, t.get("tileheight") or t.get("tilewidth") or 16
            for layer in t.get("layers", []):
                for o in layer.get("objects", []) if layer.get("type") == "objectgroup" else []:
                    key = {"spot": "spots", "door": "doors", "exit": "exits", "block": "blocks", "zone": "zones"}.get(o.get("type"))
                    if key:
                        m[key].add(o["name"])
                    elif kinds is not None and o.get("type") not in kinds:
                        m["odd"].append((o.get("name"), o.get("type")))
                    if key == "spots":
                        m["cells"][o["name"]] = (int(o.get("x", 0) // tw), int(o.get("y", 0) // th))
                    elif key == "doors":
                        out = re.match(r"^\s*(\d+)\s*,\s*(\d+)\s*$", str(next((q.get("value") for q in o.get("properties") or []
                                                                                   if q.get("name") == "out"), "")))
                        if out:
                            m["cells"].setdefault(o["name"], (int(out.group(1)), int(out.group(2))))
            maps[mid] = m
    return maps


# --- the emitter ------------------------------------------------------------------------------------------------------

class Emitter:
    def __init__(self, c, sh, chapter, src, maps, flags_registry, root=ROOT):
        self.c, self.sh, self.chapter, self.b = c, sh, chapter, src       # b: sources.Sources
        self.maps, self.flags_registry, self.root = maps, flags_registry, root
        self.st = setup_of(sh)
        self.hero = src.hero["id"]                       # the game's hero (data/cast.json): who says a thought
        if "thoughts" in self.st:
            self.st["thoughts"] = dict(self.st["thoughts"], who=self.hero)
        self.errors, self.warnings, self.gaps = [], [], []
        # the chapter's place in the game's `packs` (data/game.json): the first pack is written as ever; a later pack
        # differs in two keys, `from` and `start` (design compiler-any-game, D21 and D23)
        self.place = src.place_of(chapter)
        self.later = bool(self.place)
        if self.place is None:
            self.errors.append(unlisted(chapter, src))
        self.new = [(p, t) for p, t, _ in c.new]          # new texts the compiler listed
        if "title" not in self.st:
            # no title in the setup: the chapter id stands in, and the report says so (it is no quote, so it is listed as new)
            self.st["title"] = chapter
            self.warnings.append(f"the setup has no title: the pack's title is the chapter id \"{chapter}\" (write `staging.title`)")
            self.new.append(("title", chapter))
        elif isinstance(self.st["title"], dict) and "new" in self.st["title"]:
            self.st["title"] = self.st["title"]["new"]
            self.new.append(("title", self.st["title"]))
        self.fit = []                                    # the old fit model's verdicts (warnings, RD4)
        self.scenes_done = {}                            # scene -> [what it became]
        self.used_events = set()
        self.books = c.model.get("books")
        self.book_by_title = {b["title"]: b["id"] for b in (self.books or {}).get("list", [])}

    def became(self, scene, what):
        self.scenes_done.setdefault(scene, []).append(what)

    # words of the code-only sections (the compiler has already checked each one)
    def text(self, v, path):
        if isinstance(v, str):
            return v
        if isinstance(v, dict) and "new" in v:
            return v["new"]
        self.errors.append(f"{path}: {v!r} is not a text (a quote, or {{\"new\": \"...\"}})")
        return ""

    def narration(self, pages, path):
        """Object and narration pages: every page a {"text"} (no speaker)."""
        out = []
        for i, p in enumerate(pages or []):
            if isinstance(p, dict) and "text" in p:
                out.append({"text": self.text(p["text"], f"{path}[{i}]")})
            else:
                out.append({"text": self.text(p, f"{path}[{i}]")})
        return out

    def spoken(self, pages, path):
        out = []
        for i, p in enumerate(pages or []):
            out.append({"text": self.text(p["text"], f"{path}[{i}]")} if isinstance(p, dict) and "text" in p
                       else self.text(p, f"{path}[{i}]"))
        return out

    def scene_of(self, n):
        return next((s for s in self.sh["scenes"] if s["scene"] == n), None)

    def event(self, scene, name, path="the setup"):
        sc = self.scene_of(scene) or {}
        ev = next((e for e in sc.get("events") or [] if e.get("event") == name), None)
        if ev is None:
            self.errors.append(f"{path}: Scene {scene} has no event \"{name}\"")
        else:
            self.used_events.add((scene, name, id(ev)))
        return ev

    def resolve(self, v, path):
        """A value of the setup with its references into the sheet filled in."""
        if isinstance(v, Ref):
            ev = self.event(v.scene, v.event, path) or {}
            if v.field == "pages":
                pages = ev.get("pages") or []
                pages = pages[v.lo:v.hi] if v.lo is not None else pages
                return (self.spoken if ev.get("who") else self.narration)(pages, f"{path}<{v!r}>")
            return ev.get(v.field)
        if isinstance(v, QuestOn):
            gq = (self.scene_of(v.scene) or {}).get("gives_quest") or {}
            if len(gq) != 1:
                self.errors.append(f"{path}: Scene {v.scene} should give one quest, gives {sorted(gq)}")
                return None
            return next(iter(gq))
        if isinstance(v, dict):
            return {k: self.resolve(x, f"{path}.{k}") for k, x in v.items()}
        if isinstance(v, list):
            return [self.resolve(x, f"{path}[{i}]") for i, x in enumerate(v)]
        return v

    def at(self, prose, path):
        """'rowan's house: the chest at the foot of the bed' -> 'rowan-house#chest' (a spot or door of the export)."""
        if isinstance(prose, str) and re.match(r'^[a-z0-9-]+#[a-z0-9-]+$', prose):
            return prose
        m = re.match(r"^(.+?):\s*(?:the\s+)?(.+)$", str(prose))
        mid = self.st["maps"].get(m.group(1).strip().lower()) if m else None
        if not mid:
            self.errors.append(f"{path}: \"{prose}\" names no map the setup knows (`staging.maps`: a script's place name to a map id)")
            return None
        known = self.maps.get(mid, {})
        names = (known.get("spots", set()) | known.get("doors", set()))
        words = re.findall(r"[a-z]+", m.group(2).lower())
        spot = next((w for w in words if w in names), None)
        if spot is None:
            spot = words[0]
            self.gaps.append(f"{path}: \"{prose}\" -> {mid}#{spot}, a spot the map export does not have yet "
                             f"(add the spot to data/maps/{mid}.tmj)")
        return f"{mid}#{spot}"

    def span(self, when):
        """Scene objects on the storm night: storm-night -> [storm-night, not:morning]."""
        if isinstance(when, str) and when in self.st["spans"]:
            return [when, "not:" + self.st["spans"][when]]
        return when

    # --- sections -------------------------------------------------------------------------------------------------

    def emit(self):
        st, c, b = self.st, self.c, self.b
        lengths = b.quest_lengths()
        quests_meta = {}
        quest_ids = list(c.model["quests"])
        self.keepsake_rows()
        quest_ids += [q for q in (getattr(self, "_ks_quests", None) or {}) if q not in quest_ids]
        for sc in self.sh["scenes"]:
            for qid in (sc.get("gives_quest") or {}):
                if qid not in quest_ids:
                    quest_ids.append(qid)
        # the record of a quest is written by one pack: the one its declaration names (D16). Those this chapter names come
        # first, in the order it names them; then the pack's other declared quests (one a trigger turns on, say)
        quest_ids += [q for q, d in b.quests.items() if d.get("pack") == self.chapter and q not in quest_ids]
        for qid in quest_ids:
            bq = b.quest(qid)
            if bq is None:
                self.errors.append(f"quests.{qid}: the quest is not declared: add it to story/quests.json (name, kind, chapter, pack)")
                continue
            if bq.get("pack") != self.chapter:
                continue                  # another pack holds its record; this chapter gives it talks, things and journal lines only
            meta = {"name": (c.declared.get(qid) or {}).get("name"), "kind": bq.get("kind"), "chapter": bq.get("chapter"),
                    "giver": bq.get("giver")}
            for sc in self.sh["scenes"]:
                g = (sc.get("gives_quest") or {}).get(qid)
                if g and g.get("giver"):
                    meta["giver"] = g["giver"]
            if bq.get("from"):
                # its name and giver are the draft's (D24): approved words of a draft, listed with the other draft text
                kq = self.draft_quest(bq["from"], qid)
                meta.update(name=kq.get("name"), giver=kq.get("giver"))
                if kq.get("name"):
                    self.new.append((f"quests.{qid}.name", kq["name"]))
            quests_meta[qid] = meta

        talks, things, journal = {}, [], []
        triggers_early = []
        self.picks = []                 # (flags, maps) of the finds with several spots (self.finds)
        step_talks = {}
        # quest steps: talks for talk steps, objects for fetch steps
        for qid, qm in c.model["quests"].items():
            bq = dict(b.quest(qid) or {})
            bq["steps"] = bq.get("steps") or []
            steps = dict(qm["steps"])
            setf = dict((k, v) for k, v in qm["set"] if not _is_delete(v))
            fetch = [n for n in sorted(steps) if n < len(bq["steps"]) and bq["steps"][n].get("type") == "fetch"]
            # a defeat step needs no words in the sheet: its object is declared with the step (story/quests.json, `fight`)
            # its `pack` (Chapter 1, 5 Dec): the pack that writes the fight's object, when it is not the quest record's pack
            fights = {i for i, x in enumerate(bq["steps"]) if x.get("type") == "defeat" and x.get("fight")
                      and x["fight"].get("pack", bq.get("pack")) == self.chapter}
            for n in sorted(set(steps) | fights):
                fields = dict((k, v) for k, v in steps.get(n, []) if not _is_delete(v))
                bstep = bq["steps"][n] if n < len(bq["steps"]) else {}
                if "sets" in fields and bstep.get("type") != "talk":
                    self.errors.append(f"quests.{qid}.steps.{n}.sets: only a talk step sets a flag (this step is "
                                       f"{bstep.get('type')!r} in story/quests.json)")
                if bstep.get("type") == "talk":
                    who = bstep.get("npc")
                    last = n == len(bq["steps"]) - 1
                    do = []
                    if "gives" in fields:           # an empty list too: the last talk's reward with no item
                        g = {"give": list(fields["gives"] or [])}
                        xp = (bq.get("reward") or {}).get("xp") if last else None
                        gold = (bq.get("reward") or {}).get("gold") if last and bq.get("pays_gold") else None
                        if gold:
                            g["gold"] = gold
                        if xp:
                            g["xp"] = xp
                        if fields.get("received"):
                            g["line"] = fields["received"]
                        do.append(g)
                    # `sets`: the flag this talk sets, at the moment it happens (design sample-chapter-2, D4: Solarus's
                    # game:set_value in the event's script, Tuxemon's set_variable action); the talk that ends a chapter
                    # sets the flag the next pack `begins` on
                    if "sets" in fields:
                        f = fields["sets"]
                        if not isinstance(f, str) or not f:
                            self.errors.append(f"quests.{qid}.steps.{n}.sets: expected a flag name (a string of "
                                               f"story/flags.json), not {json.dumps(f)}")
                        elif f not in self.flags_registry:
                            self.errors.append(f"quests.{qid}.steps.{n}.sets: the flag \"{f}\" is not in story/flags.json")
                        else:
                            do.append({"set-flag": f})
                    do.append({"quest": qid, "to": "done" if last else "advance"})
                    for x in fields.get("variants") or []:      # said differently when x.when holds: asked first, same do
                        w = x["when"] if isinstance(x["when"], list) else [x["when"]]
                        step_talks.setdefault(who, []).append((qid, n, {"when": [f"stage:{qid}:{n}"] + w, "greet": list(x["pages"]),
                                                                      "do": json.loads(json.dumps(do))}))
                    t = {"when": f"stage:{qid}:{n}", "greet": list(fields.get("pages") or []), "do": do}
                    step_talks.setdefault(who, []).append((qid, n, t))
                    self.became(_scene_of_step(self.sh, qid, n), f"{who}'s talk at stage:{qid}:{n} ({do[-1]['to']})")
                elif bstep.get("type") == "fetch":
                    pass
                elif bstep.get("type") == "defeat":
                    th = self.defeat(qid, n, bstep, fields)
                    if th:
                        things.append(th)
                else:
                    self.errors.append(f"quests.{qid}.steps.{n}: story/quests.json says type {bstep.get('type')!r} for this "
                                       f"step; a sheet gives words to talk, fetch and defeat steps")
            if fetch:
                things += self.finds(qid, fetch, steps, setf, lengths, bq["steps"])
            for n in sorted(steps):
                for k, _ in steps[n]:
                    if k in ("name", "log"):
                        self.gaps.append(f"quests.{qid}.steps.{n}.{k}: a field with no place in the pack "
                                         f"(the engine's journal shows notes, not step logs): not written")
        # people
        for pid, ch in c.model["people"].items():
            lst = []
            for qid, n, t in sorted(step_talks.pop(pid, []), key=lambda x: (x[0], -x[1])):
                lst.append(t)
            plain_talk = []
            for e in ch["talk"] or []:
                t = self.talk(e, pid)
                (lst if e.get("when") else plain_talk).append(t)
            for e in ch["after"] or []:
                lst.append(self.lines(e["lines"], e["when"]))
            lst += plain_talk
            if ch["lines"]:
                lst.append(self.lines(ch["lines"], None))
            talks[pid] = lst
        for pid, rest in step_talks.items():
            talks[pid] = [t for _, _, t in sorted(rest, key=lambda x: (x[0], -x[1]))]
        for pid, lst in talks.items():
            self.shadow_check(f"talks.{pid}", lst)
        self.follow_ups_unused()

        # the sheet's own objects (Scene 4's chest, Scene 5's hearth, bookshelf, bed)
        for sc in self.sh["scenes"]:
            for tid, th in (sc.get("things") or {}).items():
                things.append(self.thing(sc["scene"], tid, th))
        # the setup's draft readers (the signs' words from their drafts file, and the rest)
        self.walkers = {"places": [], "talks": {}}
        things += self.cellar(triggers_early) + self.keepsakes() + self.shelves() + self.signs("library") + self.signs("shrine") + self.shrine_candles() + self.signs("looks") + self.signs("scenery") + self.containers() + self.signs()      # the signs stay last (card V2SG step 811)
        talks.update(self.walkers["talks"])          # the cellar's foes that walk (`- walks:`): a person each

        # events: triggers, scenes, journal lines, encounters (the staged triggers first, then the cellar's)
        triggers, scenes, encounters = [json.loads(json.dumps(t)) for t in st.get("triggers", [])], {}, []
        for t in st.get("triggers", []):
            self.became(0, f"the trigger {t['id']} ({t['on']} {t.get('map')} from {t.get('from')}, when {t.get('when')})")
        triggers += triggers_early
        for name, tmpl in st["scenes"].items():
            scenes[name] = self.resolve(tmpl, f"scenes.{name}")
        for sc in self.sh["scenes"]:
            sn = sc["scene"]
            for ei, ev in enumerate(sc.get("events") or []):
                kind, P = ev.get("event"), f"scenes[{sn}].events[{ei}]"
                if kind == "journal":
                    continue
                spec = st["events"].get(kind, {})
                need = {"storm": "trigger", "night": "scene", "wear-line": "trigger", "encounters": "map", "cover": "cover"}.get(kind)
                if need and (any(need not in x for x in spec) if isinstance(spec, list) else need not in spec):
                    self.errors.append(f"{P}: the setup has no `events.{kind}` (with `{need}`) for the sheet's event \"{kind}\"")
                    continue
                if kind == "storm":
                    triggers.append(dict(spec["trigger"]))
                    tg = spec["trigger"]
                    self.became(sn, f"the trigger {tg.get('id')} ({tg.get('on')} {tg.get('map')}"
                                    + (f" from {tg['from']}" if tg.get("from") else "") + f") runs scenes.{tg.get('run')}")
                elif kind == "scene":
                    host = "p5-storm" if ev.get("who") else "p6-night"
                    self.became(sn, f"the pages of scenes.{host} ({'said by ' + str(ev['who']) if ev.get('who') else 'no speaker'})")
                elif kind == "night":
                    self.became(sn, f"scenes.{spec['scene']} ({len(st['scenes'].get(spec['scene']) or [])} commands) sets {ev.get('set-flag')}")
                elif kind == "wear-line":
                    t = dict(spec["trigger"])
                    t["do"] = [{"hint": self.text(ev["text"], P + ".text")}]
                    triggers.append(t)
                    self.became(sn, f"the wear trigger {t['id']} with the hint \"{t['do'][0]['hint']}\"")
                elif kind == "encounters":
                    # one spec, or (Chapter 1, 5 Dec: the Catacombs' six wings) a list, each with its own `zone` and `rate`
                    for sp in (spec if isinstance(spec, list) else [spec]):
                        rate = sp.get("rate") or _rate(ev.get("rate"))
                        zone = sp.get("zone") or next(iter(sorted(self.maps.get(sp["map"], {}).get("zones", set()))), None)
                        if rate is None or not zone:
                            self.errors.append(f"{P}: encounters need a rate (\"one in a-b steps\") and the map's fields zone")
                            continue
                        if zone not in self.maps.get(sp["map"], {}).get("zones", set()):
                            self.errors.append(f"{P}: {sp['map']} has no zone \"{zone}\"")
                            continue
                        # fights while the hero wears a weapon, unless the setup says another condition (`when`; null: always)
                        enc = {"map": sp["map"], "zone": zone}
                        if sp.get("when", "armed"):
                            enc["when"] = sp.get("when", "armed")
                        enc.update(rate=rate, foes=list(sp["foes"]))
                        if sp.get("backdrop"):
                            enc["backdrop"] = sp["backdrop"]
                        encounters.append(enc)
                        self.became(sn, f"encounters: {sp['map']} zone {zone}, when {enc.get('when') or 'always'}, rate {rate}, foes {sp['foes']}")
                elif kind == "cover":
                    self.became(sn, f"the cover \"{spec['cover']}\" at the end of the hand-over talk")
                elif kind == "thought":
                    # the hero's words a setup scene says by reference (Hollis's tale, 11 Dec): placed there, nothing else to make
                    self.became(sn, "a thought said by a setup scene (its pages, by reference)")
                elif kind in st["not_data"]:
                    self.gaps.append(f"Scene {sn}, event {kind}: {st['not_data'][kind]}")
                else:
                    self.errors.append(f"{P}: the engine emitter does not know the event \"{kind}\"")

        # the cover after a hand-over: the giver's step-0 talk of the quest a scene gives
        for sc in self.sh["scenes"]:
            if any(e.get("event") == "cover" for e in sc.get("events") or []) and "cover" in (st["events"].get("cover") or {}):
                for qid, g in (sc.get("gives_quest") or {}).items():
                    tl = next((t for t in talks.get(g["giver"], []) if t.get("when") == f"stage:{qid}:0"), None)
                    if tl is None:
                        self.errors.append(f"scenes[{sc['scene']}].gives_quest.{qid}: {g['giver']} has no stage-0 talk to end with the cover")
                    elif not st["events"]["cover"].get("at"):
                        tl["do"].append({"cover": st["events"]["cover"]["cover"]})
                for qid, g in (sc.get("gives_quest") or {}).items():
                    self.became(sc["scene"], f"{qid} turned on in scenes.p6-night; {g['giver']} hands it over at stage 0")

        journal = self.journal(lengths)
        # a keepsake's quest (29 Nov, Pella's Knight): its journal lines, newest first ahead of the rest
        self.keepsake_rows()
        for qid, kq in (getattr(self, "_ks_quests", None) or {}).items():
            if kq.get("done"):
                journal.append({"when": f"done:{qid}", "quest": qid, "text": kq["done"]})
            if kq.get("journal"):
                journal.append({"when": f"stage:{qid}:1", "quest": qid, "text": kq["journal"]})
                self.new.append((f"journal.{qid}.1", kq["journal"]))
            # asking around (29 Nov, Pella's Knight): someone points to the owner, stage 2
            if kq.get("asked"):
                journal.append({"when": f"stage:{qid}:2", "quest": qid, "text": kq["asked"]})
                self.new.append((f"journal.{qid}.2", kq["asked"]))

        # gates, locks
        gates, staged = [], set()
        for g in c.model["gates"]:
            mid = g["zone"]
            gst = st["gates"].get(mid, {})
            for side, line in g["exits"].items():
                e = {"map": mid, "exit": side}
                # the road's end and its drawn gate belong to the first gate of an exit; a later one (the east road's honest
                # end after the Prologue) only speaks once the first is open (core/story.js gateFor: the first closed gate answers)
                first = (mid, side) not in staged
                staged.add((mid, side))
                if first and gst.get("to", {}).get(side):
                    e["to"] = gst["to"][side]
                if first and gst.get("block", {}).get(side):
                    e["block"] = gst["block"][side]
                e["until"] = g["until"]
                e["line"] = line
                # the roads' lines are Rowan's own thoughts: said as him, with his face (the setup's "thoughts" roads; card V2RV,
                # systems/walk.js passes a gate's who and mood); a later gate of the same exit (the honest end) stays narration
                th = st.get("thoughts") or {}
                if first and th.get("roads"):
                    e["who"], e["mood"] = th["who"], th["mood"]
                gates.append(e)
        cat = (st["events"].get("cover") or {}).get("at")
        if cat and "cover" not in st["events"]["cover"]:
            self.errors.append("staging.events.cover: it has `at` and no `cover` (the cover's id)")
            cat = None
        if cat:
            idx = [i for i, g in enumerate(gates) if g["map"] == cat["map"] and g["exit"] == cat["exit"]]
            if not idx:
                self.errors.append(f"cover.at: no gate on {cat['map']}#{cat['exit']}")
            else:
                gates[idx[0]]["until"] = cat["after"]
                if cat.get("enter"):
                    # (10/12 review note 8, the author: "the chapter 1 should start once you enter the new map, not before") the road
                    # just opens. The flag (the next chapter's `begins`) is set without a word as he nears the road's end (`near`, a
                    # spot of the map), as the gate set it; the cover itself is the next pack's: its first trigger on `enter` plays it
                    if not cat.get("near"):
                        self.errors.append("cover.at: `enter` needs `near`, the spot by the road's end where the chapter's flag is set")
                    triggers.append({"id": f"leaving-{cat['map']}-{cat['exit']}", "on": "reach", "map": cat["map"], "near": cat.get("near"),
                                     "within": 3, "when": [cat["after"], "not:" + cat["flag"]], "once": True,
                                     "do": [{"set-flag": cat["flag"]}]})
                    self.became(0, f"leaving {cat['map']} by the {cat['exit']} road sets {cat['flag']}; the cover \"{st['events']['cover']['cover']}\" is the next chapter's, on entering {cat['enter']}")
                else:
                    gates.insert(idx[0] + 1, {"map": cat["map"], "exit": cat["exit"], "until": cat["flag"],
                                              "do": [{"cover": st["events"]["cover"]["cover"]}, {"set-flag": cat["flag"]}]})
                    self.became(0, f"the cover \"{st['events']['cover']['cover']}\" on leaving {cat['map']} by the {cat['exit']} road, after {cat['after']}")
        if gates:
            self.became(0, f"gates: {', '.join(g['exit'] + ' until ' + g['until'] for g in gates)}")
        locks = []
        for sc in self.sh["scenes"]:
            for li, lk in enumerate(sc.get("locks") or []):
                P = f"scenes[{sc['scene']}].locks[{li}]"
                starts = [e["set-flag"] for e in sc.get("events") or [] if e.get("set-flag")]
                when = starts + ["not:" + lk["until"]] if lk.get("until") else starts
                locks.append({"door": self.at(lk["door"], P + ".door"), "when": when, "line": self.text(lk["line"], P + ".line")})
                self.became(sc["scene"], f"the lock on {locks[-1]['door']} while {when}")

        for pid, when, greet in self.voice()["reword"]:
            for t in talks.get(pid, []):
                if t.get("when") == when and greet:
                    t["greet"] = list(greet)
                    for i, x in enumerate(greet):
                        self.new.append((f"talks.{pid}.reword[{i}]", x))
        self.deeper(talks)
        self.observations(talks, things)
        start = self.thoughts(talks, things, scenes, st["start"])
        self.prompts(things)
        if self.later:
            # the engine runs the first pack's start only: a later pack's is written empty, and what would fill it stops the compile
            never = (f"chapter {self.chapter} is not the game's first pack, and the engine runs only the first pack's `start`: "
                     f"these lines would never run. Use a trigger instead, or the gate that sets the chapter's flag")
            if st["start"]:
                self.errors.append(f"staging.start: {len(st['start'])} command(s), but {never}")
            v = self.voice()
            for sec in ("intro", "tutorial"):
                if v[sec]:
                    self.errors.append(f"voice: {self.st['voice']['file']} has `## {sec}`, which goes into `start`, but {never}")
            start = []
        # what follows a story fight (Chapter 1, 5 Dec: the dead lie down after the Gravecaller): a setup trigger {"on": "won",
        # "fight": <the thing's id>} is not an engine trigger (core/story.js fires `win` after an encounter only, systems/walk.js);
        # its `do` runs at the end of that fight's `win` branch, after the quest moves on
        for t in [t for t in triggers if t.get("on") == "won"]:
            triggers.remove(t)
            hit = [c for th in things if th.get("id") == t.get("fight") for s in (th.get("says") or []) for c in (s.get("do") or [])
                   if isinstance(c, dict) and "battle" in c]
            if not hit:
                self.errors.append(f"triggers.{t.get('id')}: \"on\": \"won\" names the fight \"{t.get('fight')}\", and no thing of "
                                   f"this pack with that id starts a battle")
                continue
            for c in hit:
                c.setdefault("win", []).extend(json.loads(json.dumps(t.get("do") or [])))
        self.tips(triggers, things)
        # the picks of the finds with several spots: first in the start script (New game), and on entering their map (a save made
        # before the spots were random: its things would otherwise never show). A pick already made changes nothing.
        if self.picks:
            if self.later:
                self.errors.append("a find with several spots needs the pack's start script, and only the first pack's runs")
            start = [{"pick": fl} for fl, _ in self.picks] + start
            for m in sorted({m for _, ms in self.picks for m in ms}):
                triggers.append({"id": f"pick-spots-{m}", "on": "enter", "map": m,
                                 "do": [{"pick": fl} for fl, ms in self.picks if m in ms]})

        self.repeats(talks, things)
        spoken = self.spoken_lines(talks, things)

        # an enter trigger runs before the screen fades in (systems/walk.js), so a line it says first would sit on a black screen
        # (the author, 30 Nov: "There is a black screen after going in the cellar and requires an A to dismiss"): fade in first
        for t in triggers:
            d = t.get("do")
            if t.get("on") == "enter" and d and "say" in d[0]:
                t["do"] = [{"fade": "in"}] + d

        flags_used = set()
        patches = self.patches(st, gates)
        pack_tmp = {"places": self.walkers["places"] + st["places"], "talks": talks, "things": things, "scenes": scenes, "triggers": triggers,
                    "journal": journal, "gates": gates, "locks": locks, "lights": st["lights"], "sounds": st["sounds"], "encounters": encounters,
                    "start": start, "patches": patches}
        if self.later:
            # the mark: the chapter's `begins` flag on every entry the table of "The mark" names, when the lists are complete
            # and before the used flags are collected. The first pack is never marked: its bytes cannot change
            begins = self.begins()
            if begins:
                self.warnings += mark(pack_tmp, begins)
                flags_used.add(begins)
        for when in _all_conditions(pack_tmp):
            p = conds.base(conds.parse(when)) if _parses(when) else None
            if p and p[0] == "flag":
                flags_used.add(p[1])
        for cmd in _all_commands(pack_tmp):
            if "set-flag" in cmd:
                flags_used.add(cmd["set-flag"])
            if isinstance(cmd.get("pick"), list):
                flags_used.update(cmd["pick"])
        flags = [f for f in self.flags_registry if f in flags_used] + sorted(flags_used - set(self.flags_registry))

        self.places_note(st["places"])
        pack = {
            "pack": 1, "chapter": self.chapter, "title": st["title"],
            "from": self.from_of({"sheet": f"story/sheets/{self.chapter}.json", "script": self.sh["script"], "vocab": 1}),
            "flags": flags,
            "start": [dict(x) for x in start],
            "places": self.walkers["places"] + [dict(x) for x in st["places"]],
            "talks": talks,
            "things": things,
            "scenes": scenes,
            "triggers": triggers,
            "quests": {q: {k: v for k, v in m.items() if v is not None} for q, m in quests_meta.items()},
            "journal": journal,
            "gates": gates,
            "locks": locks,
            "doors": json.loads(json.dumps(st["doors"])),
            "lights": [dict(x) for x in st["lights"]],
            "sounds": self.sounds_of(st["sounds"]),   # the tune and loop of a place by condition (docs/designs/music; kinds: story/music.json)
            "spoken": spoken,                             # each person's greeting and short line (docs/designs/narration)
            "patches": patches,
            "encounters": encounters,
            "texts": self.reader_books(),
        }
        self.became(0, "the pack's start script: " + json.dumps(st["start"]))
        for d in st["doors"].values():
            if isinstance(d.get("line"), dict) and "new" in d["line"]:
                self.new.append(("doors.*.line", d["line"]["new"]))
        if self.later:
            self.errors += later_stops(pack, self.b.earlier(self.chapter), self.maps, self.chapter)
        items = self.items()
        self.gaps += [f"deferred by the sheet (Scene {sn}) to {card}: \"{q}\"" for sn, q, card in self.c.defers]
        return pack, items

    def begins(self):
        """A later pack's `begins` flag, from the game's `packs`; None, with an error, when the entry has none or the flag is
        not in story/flags.json."""
        entry = self.b.packs[self.place]
        flag = entry.get("begins")
        gj = os.path.join(self.b.content, "data", "game.json")
        if not isinstance(flag, str) or not flag:
            self.errors.append(f"begins: chapter {self.chapter} is not the game's first pack and its entry in `packs` of {gj} has no "
                               f"`begins`: name the flag that starts the chapter, as in {{ \"chapter\": \"{self.chapter}\", \"file\": "
                               f"\"{entry.get('file')}\", \"begins\": \"<flag>\" }}. An earlier chapter's content sets it, with set-flag")
            return None
        if flag not in self.flags_registry:
            self.errors.append(f"begins: the flag \"{flag}\" that begins chapter {self.chapter} ({gj}) is not in story/flags.json")
            return None
        return flag

    def from_of(self, src):
        """A pack's `from`. The first pack's holds the three fields; a later pack's holds them one level down, under its own
        chapter id (D21): the engine joins `from` by key, and the same three keys in two packs would stop the load."""
        return {self.chapter: src} if self.later else src

    def defeat(self, qid, n, bstep, fields):
        """A defeat step (story/quests.json: {"type": "defeat", "monster", "as"}): an object at the staged spot, shown while the
        quest is at that stage; A on it starts the fight, and winning it advances the quest."""
        f = bstep.get("fight")
        if f is None:
            self.errors.append(f"quests.{qid}.steps.{n}: story/quests.json gives this defeat step no `fight` (id, at, sprite)")
            return None
        fight = {"battle": f.get("monster") or bstep.get("monster")}
        if bstep.get("as"):
            # the monster's name here: the declared text, as the compiler resolved it (a quote, or new)
            fight["as"] = ((self.c.declared.get(qid) or {}).get("as") or {}).get(n) or self.text(bstep["as"], f"quests.{qid}.steps.{n}.as")
        if f.get("backdrop"):
            fight["backdrop"] = f["backdrop"]
        if f.get("boss") == "yes":            # no running (Chapter 1's Gravecaller, 5 Dec)
            fight["boss"] = True
        fight["win"] = [{"quest": qid, "to": "advance"}]
        e = {"when": f"stage:{qid}:{n}"}
        pages = self.narration(fields.get("pages"), f"quests.{qid}.steps.{n}.pages")
        if pages:
            e["pages"] = pages
        e["do"] = [fight]
        sn = _scene_of_step(self.sh, qid, n) or next((sc["scene"] for sc in self.sh["scenes"] if qid in (sc.get("quests") or {})), None)
        if f.get("search"):
            # hidden in a painted container (three stages, 29 Nov): searching it is the fight, Rowan's look said the first time only;
            # no picture and no `show` (the container stays drawn); a fled fight leaves it to search again, a won one ends the stage
            sec = self.cellar_sections().get(f["search"])
            if not sec or not sec["lines"]:
                self.errors.append(f"defeats.{qid}.{n}: the cellar file has no section \"{f['search']}\" with the look line")
                return None
            seen = f"searched-{f['id']}"
            self.new += [(f"things.{f['id']}.look[{i}]", x) for i, x in enumerate(sec["lines"])]
            e["do"] = [{"if": ["not:" + seen], "do": [{"say": list(sec["lines"]), "who": self.hero, "mood": sec.get("mood", "worried")},
                                                     {"set-flag": seen}]}, fight]
            self.became(sn, f"the object {f['id']} at {f['at']} (painted): searching it starts the fight with {fight['battle']} "
                            f"({bstep.get('as')}); winning advances {qid}")
            return {"id": f["id"], "at": self.at(f["at"], f"defeats.{qid}.{n}.at"), "says": [e]}
        self.became(sn, f"the object {f['id']} at {f['at']}: A starts the fight with "
                                                      f"{fight['battle']} ({bstep.get('as')}); winning advances {qid}")
        return {"id": f["id"], "at": f["at"], "sprite": f["sprite"], "show": f"stage:{qid}:{n}", "says": [e]}

    def cellars(self):
        """the setup's "cellar" as a list: one drafts file, or (Chapter 1, 5 Dec: a file per map) a list of them"""
        cs = self.st.get("cellar")
        return [] if not cs else cs if isinstance(cs, list) else [cs]

    def cellar_sections(self, cs=None):
        """the setup's "cellar": the drafts file's `## <name>` sections as {name: {key: value, "lines": [...]}} (`- key: value`
        fields, `> ` lines); {} with no staging. Read once. With no `cs`: every cellar's sections together (a defeat step's
        `search` names a section of any of them)."""
        if cs is None:
            out = {}
            for c in self.cellars():
                out.update(self.cellar_sections(c))
            return out
        cache = self.__dict__.setdefault("_cellar", {})
        if cs["file"] in cache:
            return cache[cs["file"]]
        try:
            with open(os.path.join(self.root, cs["file"]), encoding="utf-8") as fh:
                text = fh.read()
        except FileNotFoundError:
            self.errors.append(f"cellar: {cs['file']} does not exist")
            text = ""
        out = {}
        for block in re.split(r"^## ", text, flags=re.M)[1:]:
            head, _, body = block.partition("\n")
            sec = {"lines": []}
            for ln in body.split("\n"):
                m = re.match(r"^- ([a-z][a-z-]*): (.*)$", ln)
                if m:
                    sec[m.group(1)] = m.group(2).strip()
                elif ln.startswith("> "):
                    sec["lines"].append(ln[2:].strip())
            out[head.strip()] = sec
        cache[cs["file"]] = out
        return out

    def cellar(self, triggers):
        """the setup's "cellar" (three stages, 29 Nov): one thing per section of the drafts file at <map>#<section>, id cellar-<section>,
        all but the Ham Thief's (a defeat step's `search`) and `enter`:
          - foe: <monster>, sprite: <folder:name>  a foe in plain sight, shown while the mission is open and it is not beaten; A is
            the fight; winning sets beaten-<id> (a fled one stays where it was)
          - foe: <monster>, no sprite  hidden in a painted container: searching it (while the mission is open) is the fight, its
            `> ` line Rowan's look the first time only; won, it is done (beaten-<id>)
          - title: <TITLE> [items: <item> ...]  a painted container on the loot screen (no once; emptied, it is used): Rowan's look
            the first time; with no items his look is all there is (the loot screen marks it used at once)
        `enter`: Rowan's thought on the first step down while the mission is open, once (`- on: enter <map> from <map>`)."""
        out = []
        for cs in self.cellars():
            out += self.one_cellar(cs, triggers)
        return out

    def one_cellar(self, cs, triggers):
        """one drafts file of the setup's "cellar" (see cellar)"""
        secs = self.cellar_sections(cs)
        prefix = cs.get("id_prefix", "")            # the ids of the cellar's things and of its trigger start with it
        taken = {st["fight"].get("search") for q in self.b.quests.values() for st in q.get("steps") or [] if st.get("fight")}
        out = []
        for name, sec in secs.items():
            P = f"cellar.{name}"
            if name == "enter":
                on = sec.get("on", "").split()
                if len(on) != 4 or on[0] != "enter" or on[2] != "from" or not sec["lines"]:
                    self.errors.append(f"{P}: needs `- on: enter <map> from <map>` and a `> ` line")
                    continue
                tid = prefix + "enter"
                self.new += [(f"triggers.{tid}[{i}]", x) for i, x in enumerate(sec["lines"])]
                triggers.append({"id": tid, "on": "enter", "map": on[1], "from": on[3], "when": [cs["while"]], "once": True,
                                 "do": [{"say": list(sec["lines"]), "who": self.hero, "mood": sec.get("mood", "worried")}]})
                self.became(0, f"the trigger {tid}: the hero's thought on entering {on[1]} from {on[3]} while {cs['while']}")
                continue
            if name in taken:
                continue
            tid, at = prefix + name, self.at(f"{cs['map']}#{name}", P + ".at")
            seen, beaten = pieces.searched_flag(tid), "beaten-" + tid
            look = list(sec["lines"])
            self.new += [(f"things.{tid}.look[{i}]", x) for i, x in enumerate(look)]
            mood = sec.get("mood", "calm")
            say = [{"if": ["not:" + seen], "do": [{"say": look, "who": self.hero, "mood": mood},
                                                  {"set-flag": seen}]}] if look else []
            while_ = sec.get("while", cs["while"])      # a section may name its own condition (Chapter 1, 5 Dec)
            if sec.get("foe"):
                fight = {"battle": sec["foe"], "backdrop": sec.get("backdrop", cs["backdrop"]), "win": [{"set-flag": beaten}]}
                if sec.get("as"):
                    fight["as"] = sec["as"]
                if sec.get("boss") == "yes":
                    fight["boss"] = True
                if sec.get("walks"):
                    # a foe that walks (the author, 11 Dec: the Risen "should appear in the game as other character (and approach
                    # with the exclamation mark to fight when in reach)"): a person of cast.json named like the thing would be (tid),
                    # put on the spot while the fight is open and wandering its zone (`- walks: <zone>`); within `- sees: <n>` steps
                    # of the spot (default 3) it shows a !, walks up and its talk is the fight (an empty greeting: Rowan's look,
                    # then the battle). A on it is the same. Copies Pokémon's trainers, as the people's approach does.
                    # `- until: <flag> ...`: other flags that also send it away (the bridge bandit, the author 16 Dec: paid or talked
                    # round, he is gone as when beaten)
                    when = [while_, "not:" + beaten] + ["not:" + f for f in sec.get("until", "").split()]
                    self.walkers["places"].append({"who": tid, "when": when, "at": at, "facing": sec.get("facing", "down"),
                                                   "walk": {"wander": sec["walks"]}})
                    # `- says: <line>` (the Catacombs' acolytes, 11 Dec: the living ones say one short line before the fight)
                    speak = []
                    if sec.get("says"):
                        self.new.append((f"talks.{tid}.says", sec["says"]))
                        speak = [{"say": [sec["says"]], "who": tid, "mood": None}]
                    # `- runs: <scene>` (the bridge bandit, the author 16 Dec: "a person with an avatar and a normal conversation like
                    # all others"): its talk plays one of the setup's scenes (a talk, a choice, a check) in place of the fight at once;
                    # the scene fights `- foe:` itself and sets the beaten flag on a win
                    end = [{"run": sec["runs"]}] if sec.get("runs") else [fight]
                    self.walkers["talks"][tid] = [{"when": when, "greet": [], "do": say + speak + end}]
                    # `- sees-from: <spot>` (the camp thug, the author 16 Dec: "the thug comes as he is moving on the bridge"): the
                    # steps are counted from another spot of the map, not its own, so its sight covers a place away from where it
                    # stands (his own circle would reach the chapel window as well)
                    triggers.append({"id": tid + "-sees", "on": "reach", "map": cs["map"], "near": sec.get("sees-from", name),
                                     "within": int(sec.get("sees", 3)), "when": when, "once": True, "approach": tid, "do": []})
                    self.became(0, f"the person {tid} at {at}: wanders {sec['walks']}, comes at the hero within "
                                   f"{sec.get('sees', 3)} steps, the fight with {sec['foe']}; won, {beaten}")
                    continue
                th = {"id": tid, "at": at}
                if sec.get("sprite"):
                    th.update(sprite=sec["sprite"], show=[while_, "not:" + beaten])
                th["says"] = [{"when": [while_, "not:" + beaten], "do": say + [fight]}]
                self.became(0, f"the object {tid} at {at}: {'in plain sight' if sec.get('sprite') else 'searched'}, the fight "
                               f"with {sec['foe']}; won, {beaten}")
            elif sec.get("title"):
                items = sec.get("items", "").split()
                self.new.append((f"things.{tid}.loot.title", sec["title"]))
                # a container (behaviour-pieces D1): its look, then the loot screen
                th = {"id": tid, "at": at, "says": [pieces.container_entry(tid, look, self.hero, mood, sec["title"], items, [])]}
                self.became(0, f"the object {tid} at {at}: the loot screen {sec['title']} ({', '.join(items) or 'empty'})")
            elif sec.get("heal"):
                # a shrine (Chapter 1, 5 Dec: Mother Hesk's in the Catacombs): Rowan's look the first time, then healed on every visit
                th = {"id": tid, "at": at, "says": [{"when": while_, "do": say + [{"heal": sec["heal"]}]}]}
                self.became(0, f"the object {tid} at {at}: heals ({sec['heal']}) while {while_}")
            elif sec.get("climb"):
                # a rope down (checklist I8, the author 13 Dec: "Build all three"): with `- needs:` in the bag Rowan's question
                # `- climb:`, and Yes takes him to `- to:` (map#spot) behind a fade; without it his `- dark:` line. Used, not used up.
                need = sec.get("needs")
                ask = {"choice": [{"say": "Yes", "do": [{"fade": "out"}, {"travel": sec["to"], "facing": sec.get("facing", "down")},
                                                        {"fade": "in"}]}, {"say": "No"}],
                       "ask": sec["climb"], "who": self.hero, "mood": mood}
                self.new.append((f"things.{tid}.ask", sec["climb"]))
                says = [{"when": [while_] + (["has:" + need] if need else []), "do": [ask]}]
                if need and sec.get("dark"):
                    self.new.append((f"things.{tid}.dark", sec["dark"]))
                    says.append({"when": while_, "do": [{"say": [sec["dark"]], "who": self.hero, "mood": mood}]})
                th = {"id": tid, "at": at, "says": says}
                self.became(0, f"the object {tid} at {at}: climbs to {sec['to']}" + (f" with {need}" if need else ""))
            elif (sec.get("gold") or sec.get("items")) and sec.get("dark"):
                # a find in the dark (checklist I8, 13 Dec): `- dark:` Rowan's line while he has no light; with the hooded lantern
                # (`- lantern:` his question) the find, the lantern never used up; else with a torch (`- torch:` his question) the
                # find, and one torch burns away. Found, `found-<id>` (the lit picture is a patch shown while it).
                got, items = "found-" + tid, sec.get("items", "").split()
                give = {"give": items}
                if sec.get("gold"):
                    give["gold"] = int(sec["gold"])
                find = [{"say": look, "who": self.hero, "mood": mood}, give, {"set-flag": got}]
                self.new += [(f"things.{tid}.dark", sec["dark"]), (f"things.{tid}.torch", sec["torch"]),
                             (f"things.{tid}.lantern", sec["lantern"])]
                lit = lambda q, first: {"choice": [{"say": "Yes", "do": first + find}, {"say": "No"}], "ask": q, "who": self.hero,
                                        "mood": mood}
                th = {"id": tid, "at": at, "says": [
                    {"when": [while_, "not:" + got, "has:lantern-hooded"], "do": [lit(sec["lantern"], [])]},
                    {"when": [while_, "not:" + got, "has:torch"], "do": [lit(sec["torch"], [{"take": ["torch"]}])]},
                    {"when": [while_, "not:" + got], "do": [{"say": [sec["dark"]], "who": self.hero, "mood": mood}]}]}
                self.became(0, f"the object {tid} at {at}: a find in the dark ({sec.get('gold', 0)} gold, {', '.join(items) or 'no items'}),"
                               f" with the lantern or a torch")
            elif sec.get("gold") or sec.get("items"):
                # a find (Chapter 1, 5 Dec: loot where the dead fell): Rowan's look, then the gold and items, once
                got, items = "found-" + tid, sec.get("items", "").split()
                give = {"give": items}
                if sec.get("gold"):
                    give["gold"] = int(sec["gold"])
                # `- sound: <id>` (Chapter 1's extras, 5 Dec: the stone lid of the Captain's tomb) plays before the look
                snd = [{"sound": sec["sound"]}] if sec.get("sound") else []
                th = {"id": tid, "at": at, "says": [{"when": [while_, "not:" + got],
                      "do": snd + ([{"say": look, "who": self.hero, "mood": mood}] if look else []) + [give, {"set-flag": got}]}]}
                if sec.get("sprite"):          # lying in plain sight (the Gravecaller's leavings), gone once taken
                    th.update(sprite=sec["sprite"], show=[while_, "not:" + got])
                self.became(0, f"the object {tid} at {at}: a find ({sec.get('gold', 0)} gold, {', '.join(items) or 'no items'}), once")
            elif sec.get("sprite"):
                # a figure (Chapter 1, 5 Dec: the kneeling dead): a picture shown while its condition holds; Rowan's look the first time
                th = {"id": tid, "at": at, "sprite": sec["sprite"], "show": while_, "says": [{"when": while_, "do": say}] if say else []}
                self.became(0, f"the object {tid} at {at}: the picture {sec['sprite']} while {while_}")
            else:
                self.errors.append(f"{P}: a section needs `- foe:`, `- title:`, `- heal:`, `- gold:`/`- items:` or `- sprite:`")
                continue
            out.append(th)
        return out

    def finds(self, qid, fetch, steps, setf, lengths, declared):
        """The things of a fetch group: one object per find, any order, a count line after each (A4.3). declared: the quest's
        declared steps (story/quests.json); a fetch step's `find` says which thing it is, where it lies and its picture."""
        a, z = fetch[0], fetch[-1]
        # only the count lines: other generated words (a thought, 11 Dec) are not counts
        gen = [g for sc in self.sh["scenes"] for g in sc.get("generated") or [] if g.get("by") == "fetch-counter-words"]
        counts = {}                                   # finds left -> page
        for i, g in enumerate(gen):
            counts[len(gen) - i] = {"text": self.text(g["text"], "generated")}
        if setf.get("found_all"):
            counts[0] = {"text": setf["found_all"]}
        out = []
        for n in fetch:
            f = declared[n].get("find")
            if f is None:
                self.errors.append(f"quests.{qid}.steps.{n}: story/quests.json gives this fetch step no `find` (id, at, sprite)")
                continue
            fields = dict((k, v) for k, v in steps[n] if not _is_delete(v))
            do = [{"quest": qid, "to": "advance"}]
            if fields.get("journal"):
                do.append({"note": fields["journal"], "quest": qid})
            for left, page in sorted(counts.items(), key=lambda x: -x[0]):
                stage = z + 1 - left
                do.append({"if": f"stage:{qid}:{stage}", "do": [{"say": [page]}]})
            pg = lambda ps: [{"text": p} if isinstance(p, str) else p for p in ps or []]
            spots = f["at"] if isinstance(f["at"], list) else None
            if not spots:
                says = [{"when": f"stage:{qid}:{a}-{z}", "once": True, "pages": pg(fields.get("pages")), "do": do}]
                # the author, 29 Nov: "The things should appear only after you talk to Orwyn" (not before the mission is given)
                out.append({"id": f["id"], "at": f["at"], "sprite": f["sprite"],
                            "show": [f"stage:{qid}:{a}-{z}", f"not:used:{f['id']}"], "says": says})
                self.became(_scene_of_step(self.sh, qid, n), f"the object {f['id']} at {f['at']} (advance, note, count line)")
                continue
            # a find in one of several spots (the author, 18 Dec: Orwyn's lost things, 4 spots each, one picked at random): `at`
            # is a list; spot k (from 1) is the flag <id>-at-<k>, which one `pick` sets (the pack's start, and an enter trigger
            # on the spots' map for a save made before). Each spot is its own copy (<id> for the first, then <id>-<k>), shown only on its flag; the find
            # sets found-<id> (what the journal and talk read, as the copies' used: differ). The sheet step's `variants`
            # say each spot's look ({when: <id>-at-<k>, pages}); a spot with none says the step's own pages.
            flags = [f"{f['id']}-at-{k}" for k in range(1, len(spots) + 1)]
            self.picks.append((flags, sorted({x.split("#")[0] for x in spots})))
            vmap = {x.get("when"): x.get("pages") for x in fields.get("variants") or []}
            for w in vmap:
                if w not in flags:
                    self.errors.append(f"quests.{qid}.steps.{n}.variants: \"{w}\" is not one of this find's spot flags ({', '.join(flags)})")
            for k, (at, flag) in enumerate(zip(spots, flags), 1):
                cid = f["id"] if k == 1 else f"{f['id']}-{k}"      # the first keeps the find's id: a save's `used` still names it
                says = [{"when": f"stage:{qid}:{a}-{z}", "once": True, "pages": pg(vmap.get(flag) or fields.get("pages")),
                         "do": [{"set-flag": f"found-{f['id']}"}] + json.loads(json.dumps(do))}]
                out.append({"id": cid, "at": at, "sprite": f["sprite"],
                            "show": [f"stage:{qid}:{a}-{z}", flag, f"not:found-{f['id']}"], "says": says})
            self.became(_scene_of_step(self.sh, qid, n), f"the objects {f['id']} and {f['id']}-2..{len(spots)} at {', '.join(spots)}: one shows, on "
                        f"its picked flag (advance, note, count line)")
        return out

    def talk(self, e, pid=None):
        t = {}
        if e.get("when"):
            t["when"] = e["when"]
        if e.get("mood"):
            t["mood"] = e["mood"]
        t["greet"] = list(e["greet"])
        reps = []
        for r in e.get("replies") or []:
            x = {"say": r["say"]}
            for k in ("when", "mood"):
                if r.get(k):
                    x[k] = r[k]
            if r.get("pages"):
                x["pages"] = list(r["pages"])
            if r.get("leave"):
                x["leave"] = True
            if r.get("skip"):
                x["skip"] = True
            if r.get("effect"):
                x["do"] = self.effect(r["effect"], f"talks.{pid}: {r['say']}")
            self.follow_up(pid, e, x)
            reps.append(x)
        if reps:
            t["replies"] = reps
        return t

    def follow_ups(self):
        """the setup's "follow-ups": the drafts file's sections, {(person, say, condition or None): {id, once} or {id, then}} (read
        once). Each section writes its reply's id in one `- id:` line (fixed ids: an id is never made from the words); a section
        with none, with two, or with an id that does not start with its person, and an id two sections share, are errors."""
        if hasattr(self, "_fu"):
            return self._fu
        self._fu, self._fu_used, self._fu_new = {}, set(), set()
        fu = self.st.get("follow-ups")
        if not fu:
            return self._fu
        try:
            with open(os.path.join(self.root, fu["file"]), encoding="utf-8") as f:
                lines = f.read().splitlines()
        except FileNotFoundError:
            self.errors.append(f"follow-ups: {fu['file']} does not exist")
            return self._fu
        cur = None
        for ln in lines:
            m = re.match(r"^##\s+([a-z0-9-]+):\s+(.+?)(?:\s+\(([^()]+)\))?\s*$", ln)
            if m:
                cur = {"once": False, "say": None, "mood": None, "pages": [], "id": None, "ids": []}
                self._fu[(m.group(1), m.group(2), m.group(3))] = cur
            elif ln.startswith("## ") or ln.startswith("---"):
                cur = None
            elif cur is not None and re.match(r"^- id:", ln):
                cur["ids"].append(ln[5:].strip())
            elif cur is not None and ln.strip() == "once":
                cur["once"] = True
            elif cur is not None and ln.startswith("then: "):
                cur["say"] = ln[6:].strip()
            elif cur is not None and ln.startswith("mood: "):
                cur["mood"] = ln[6:].strip()
            elif cur is not None and ln.startswith("> ") and ln[2:].strip():
                cur["pages"].append(ln[2:].strip())
        seen = {}
        for (pid, say, cond), f in self._fu.items():
            sec = f"{fu['file']}, section \"{pid}: {say}\"" + (f" ({cond})" if cond else "")
            if len(f["ids"]) != 1:
                self.errors.append(f"follow-ups: {sec} has {'no' if not f['ids'] else len(f['ids'])} `- id:` line"
                                   f"{'s' if f['ids'] else ''}: write exactly one, `- id: {pid}.<name>` (an id is written once, never "
                                   f"made from the words)")
                continue
            fid = f["ids"][0]
            if not re.match(r"^[a-z0-9.-]+$", fid) or not fid.startswith(pid + ".") or fid == pid + ".":
                self.errors.append(f"follow-ups: {sec}: the id \"{fid}\" must start with \"{pid}.\" (letters, digits, - and .)")
                continue
            if fid in seen:
                self.errors.append(f"follow-ups: {sec}: the id \"{fid}\" is also the id of the section {seen[fid]}")
                continue
            seen[fid] = sec.split(", ", 1)[1]
            f["id"] = fid
        self._fu_ids = seen
        return self._fu

    def follow_up(self, pid, talk, x):
        """Give reply *x* of *pid*'s talk its `id` and `once` or `then` from the drafts file. A heading's condition names the
        talk's or the reply's `when`; a heading with it wins over one without."""
        fus = self.follow_ups()
        if not fus or pid is None:
            return
        cw = lambda w: None if w is None else (", ".join(w) if isinstance(w, list) else str(w))
        tries = [(pid, x["say"], c) for c in (cw(x.get("when")), cw(talk.get("when"))) if c] + [(pid, x["say"], None)]
        key = next((k for k in tries if k in fus), None)
        if key is None:
            if not x.get("leave"):
                self.warnings.append(f"follow-ups: {pid}'s reply \"{x['say']}\" has no section: it can be asked again and again")
            return
        self._fu_used.add(key)
        f = fus[key]
        P = f"follow-ups.{pid}: {x['say']}" + (f" ({key[2]})" if key[2] else "")
        if x.get("leave"):
            self.errors.append(f"{P}: the reply ends the talk; an exit is never hidden and has no follow-up")
            return
        if f["once"] == bool(f["say"]):
            self.errors.append(f"{P}: a section is either `once` or `then: ...` with its pages")
            return
        if not f["id"]:
            return                    # the section's id is missing or wrong: follow_ups() has said so
        x["id"] = f["id"]
        if f["once"]:
            x["once"] = True
            return
        if not f["pages"]:
            self.errors.append(f"{P}: the follow-up \"{f['say']}\" has no `> ` pages")
            return
        if not fit.reply_fits(f["say"], self.c.k):
            self.fit.append(f"{P}: by the old game's box the follow-up \"{f['say']}\" is too long ({len(f['say'])} letters, it "
                            f"holds {(248 - fit.REPLY_X) // self.c.k['CW']})")
        x["then"] = {"say": f["say"]}
        if f["mood"]:
            x["then"]["mood"] = f["mood"]
        x["then"]["pages"] = list(f["pages"])
        if x["id"] not in self._fu_new:
            self._fu_new.add(x["id"])
            self.new.append((f"follow-ups.{x['id']}.say", f["say"]))
            for i, t in enumerate(f["pages"]):
                self.new.append((f"follow-ups.{x['id']}.pages[{i}]", t))

    def follow_ups_unused(self):
        for k in self.follow_ups():
            if k not in self._fu_used:
                self.warnings.append(f"follow-ups: the section \"{k[0]}: {k[1]}\"" + (f" ({k[2]})" if k[2] else "")
                                     + " matches no reply: not written")

    def lines(self, lines, when):
        t = {}
        if when:
            t["when"] = when
        if len(lines) > 1:
            t["turn"] = True
        t["greet"] = list(lines)
        return t

    def shadow_check(self, path, entries):
        seen, open_ = set(), False
        for i, e in enumerate(entries):
            w = json.dumps(e.get("when"))
            if open_:
                self.warnings.append(f"{path}[{i}] ({w}) comes after an entry with no condition and is never reached")
            elif w in seen:
                self.warnings.append(f"{path}[{i}] ({w}) repeats an earlier condition and is never reached")
            seen.add(w)
            if e.get("when") is None:
                open_ = True

    def deeper(self, talks):
        """the setup's "talks": the sections of story/drafts/TALKS.md (reply, talk, mark), applied to the pack's talks."""
        tf = self.st.get("talks")
        if not tf:
            return
        try:
            with open(os.path.join(self.root, tf["file"]), encoding="utf-8") as f:
                lines = f.read().splitlines()
        except FileNotFoundError:
            self.errors.append(f"talks: {tf['file']} does not exist")
            return
        secs, cur = [], None
        for no, ln in enumerate(lines, 1):
            m = re.match(r"^## (reply|talk|mark) ([a-z0-9-]+) ([a-z0-9-]+)\s*$", ln)
            if m:
                cur = {"kind": m.group(1), "who": m.group(2), "id": m.group(3), "pages": []}
                secs.append(cur)
                continue
            if ln.startswith("#"):
                cur = None
            if not cur:
                continue
            m = re.match(r"^- (in|ask|attach|when|sets|hero-if|hero|gets|leave|after|takes|gives|quest|opens|mood):\s*(.+)$", ln)
            if m and m.group(1) == "hero-if":
                # the hero's thought by what he already knows (the author, 11 Dec, "Rowan figures it out"):
                # `- hero-if: <condition> [<condition> ...] | <mood> | <words>`, the first true one, else `- hero:`
                cur.setdefault("hero_if", []).append(m.group(2).strip())
            elif m:
                cur[m.group(1)] = m.group(2).strip()
            elif ln.startswith("> "):
                cur["pages"].append(ln[2:].strip())
            elif re.match(r"^- [a-z][a-z-]*:\s*\S", ln):
                # a field this reader does not know would be passed over without a word (the hero's line is `- hero:`)
                self.errors.append(f"talks: {tf['file']}, line {no}, section \"{cur['kind']} {cur['who']} {cur['id']}\": the field "
                                   f"`{ln.split(':')[0]}:` is not one this file has (in, ask, attach, when, sets, hero, hero-if, gets, leave, "
                                   f"after, takes, gives, quest, opens, mood); the hero's own line is `- hero: <mood> | <words>`")
        th = self.st.get("thoughts") or {"who": self.hero, "mood": "calm"}
        def hero_steps(sec, P):
            """`- hero:` and its `- hero-if:` variants as steps: an if/else chain, the plain line last (or nothing)."""
            plain = []
            if sec.get("hero"):
                mood, _, text = sec["hero"].partition("|")
                plain = [{"say": [text.strip()], "who": th["who"], "mood": mood.strip()}]
                self.new.append((f"{P}.hero", text.strip()))
            out = plain
            for v in reversed(sec.get("hero_if") or []):
                parts = [x.strip() for x in v.split("|")]
                if len(parts) != 3:
                    self.errors.append(f"{P}: hero-if wants \"<conditions> | <mood> | <words>\", got \"{v}\"")
                    continue
                cs, mood, text = parts
                self.new.append((f"{P}.hero-if", text))
                step = {"if": cs.split(), "do": [{"say": [text], "who": th["who"], "mood": mood}]}
                if out:
                    step["else"] = out
                out = [step]
            return out
        def person(w, P):
            pid = w if w in talks else next((k for k in talks if k.startswith(w + "-")), None)
            if not pid:
                self.errors.append(f"{P}: no person \"{w}\" with talks in the pack")
            return pid
        def conds(x):
            c = x.split()
            return c[0] if len(c) == 1 else c
        key = lambda w: " ".join(w) if isinstance(w, list) else (w or "")
        made = {}
        for sec in [x for x in secs if x["kind"] == "talk"]:
            P = f"talks-file.talk {sec['who']} {sec['id']}"
            pid = person(sec["who"], P)
            if not pid:
                continue
            t = {"when": conds(sec["when"]), "greet": list(sec["pages"]), "replies": []}
            lst = talks[pid]
            at = next((i + 1 for i, x in enumerate(lst) if key(x.get("when")) == sec.get("after")), None)
            if sec.get("after") and at is None:
                self.errors.append(f"{P}: no talk of {pid} with the conditions \"{sec['after']}\" to come after")
                at = 0
            lst.insert(at or 0, t)
            made[(pid, sec["id"])] = t
            for i, x in enumerate(sec["pages"]):
                self.new.append((f"talks.{pid}.{sec['id']}.greet[{i}]", x))
        for sec in secs:
            P = f"talks-file.{sec['kind']} {sec['who']} {sec['id']}"
            pid = person(sec["who"], P)
            if not pid or sec["kind"] == "talk":
                continue
            if sec["kind"] == "mark":
                continue                  # after the replies, below: a mark names answers by their ids
            where = sec.get("in", "replies")
            if where == "notice":
                # a remark, said unprompted once its condition holds (a keepsake in the bag): a talk before their usual ones,
                # never ahead of a talk that moves a quest (as the observations)
                flag = sec.get("sets") or f"asked-{sec['id']}"
                busy = ["not:" + t["when"] for t in talks[pid] if isinstance(t.get("when"), str) and any("quest" in x for x in t.get("do") or [])]
                w = ([sec["when"]] if " " not in sec.get("when", "") else sec["when"].split()) if sec.get("when") else []
                do = hero_steps(sec, f"talks.{pid}.{sec['id']}")
                if sec.get("gets"):
                    g = {"give": []}
                    for part in [x.strip() for x in sec["gets"].split(",") if x.strip()]:
                        k, _, v = part.partition(" ")
                        if k == "heal":     # `heal full` or `heal <n>` (Pella's cider, the author 30 Nov)
                            do.append({"heal": int(v) if v.isdigit() else v})
                        else:
                            g[k] = int(v)
                    if len(g) > 1:
                        do.append(g)
                do.append({"set-flag": flag})
                talks[pid].insert(0, {"when": w + ["not:" + flag] + busy, "greet": list(sec["pages"]), "do": do})
                for i, x in enumerate(sec["pages"]):
                    self.new.append((f"talks.{pid}.{sec['id']}[{i}]", x))
                self.became(0, f"{pid}: notices {sec['when']}")
                continue
            hosts = []
            for w1 in [x.strip() for x in where.split(";")]:
                if w1 == "all":
                    # every talk the person has (29 Nov: Mabel's store answers, whatever the story's stage)
                    # (not plain lines, which take no answers, nor a one-off remark or quest step, which has its own do)
                    hosts += [t for t in talks[pid] if t.get("greet") and not t.get("turn") and not t.get("do")]
                elif w1 == "replies":
                    hosts += [t for t in talks[pid] if t.get("replies") and t not in made.values()]
                elif w1.startswith("talk "):
                    hosts += [made[(pid, w1[5:].strip())]] if (pid, w1[5:].strip()) in made else []
                elif w1.startswith("when "):
                    hosts += [t for t in talks[pid] if key(t.get("when")) == w1[5:].strip()]
            if not fit.reply_fits(sec.get("ask", ""), self.c.k):
                # the old game's box, as every other reply: a warning in its own part of the report (RD4)
                self.fit.append(f"{P}: by the old game's box the answer \"{sec['ask']}\" is too long ({len(sec['ask'])} letters, it "
                                f"holds {(248 - fit.REPLY_X) // self.c.k['CW']})")
            if not hosts:
                self.errors.append(f"{P}: no talk for \"in: {where}\"")
                continue
            r = {"say": sec["ask"], "pages": list(sec["pages"])}
            self.new.append((f"talks.{pid}.{sec['id']}.say", sec["ask"]))
            if sec.get("when"):
                r["when"] = conds(sec["when"])
            if sec.get("mood"):       # the speaker's face for this answer (10 Dec: Hollis's and the Gravecaller's new moods)
                r["mood"] = sec["mood"]
            if sec.get("opens"):
                # a reply that opens a screen (29 Nov: "I'd like to buy" / "I'd like to sell"): asked any number of times; the talk ends
                kind, *rest = sec["opens"].split()
                if kind == "shop" and len(rest) == 2:
                    r["do"], r["leave"] = [{"open": "shop", "with": {"shop": rest[0], "mode": rest[1]}}], True
                    if not r["pages"]:
                        del r["pages"]
                else:
                    self.errors.append(f"{P}.opens: want \"shop <shop id> buy|sell\", got \"{sec['opens']}\"")
            elif sec.get("leave") == "yes":
                r["leave"] = True
            else:
                r["once"], r["id"] = True, f"{pid}.{sec['id']}"
                do = hero_steps(sec, f"talks.{pid}.{sec['id']}")
                if sec.get("gets"):
                    g = {"give": []}
                    for part in [x.strip() for x in sec["gets"].split(",") if x.strip()]:
                        k, _, v = part.partition(" ")
                        if k in ("xp", "gold"):
                            g[k] = int(v)
                        else:
                            self.errors.append(f"{P}.gets: unknown \"{part}\"")
                    do.append(g)
                # 29 Nov (Pella's Knight): an answer may take items, give items (with its gets on the same give) and move a quest
                if sec.get("takes"):
                    do.insert(0, {"take": sec["takes"].split()})
                if sec.get("gives"):
                    g = next((x for x in do if "give" in x), None)
                    if g is None:
                        g = {"give": []}
                        do.append(g)
                    g["give"] = g["give"] + sec["gives"].split()
                if sec.get("quest"):
                    qid, _, to = sec["quest"].partition(" ")
                    do.append({"quest": qid, "to": to.strip() or "done"})
                do.append({"set-flag": sec.get("sets") or f"asked-{sec['id']}"})
                r["do"] = do
            for i, x in enumerate(sec["pages"]):
                self.new.append((f"talks.{pid}.{sec['id']}[{i}]", x))
            for t in hosts:
                reps = t.setdefault("replies", [])
                # before the goodbye; the store's answers stay together, in the file's order, ahead of it
                at = next((i for i, x in enumerate(reps) if x.get("leave") and not (x.get("do") and "open" in x["do"][0])), len(reps))
                reps.insert(at, copy.deepcopy(r))
            self.became(0, f"{pid}: the answer [{sec['ask']}]" + (f" (when {sec['when']})" if sec.get("when") else ""))
        # the ids of this file's answers and of the follow-ups file: one id, one answer's section
        fu_ids, own = getattr(self, "_fu_ids", {}), {}
        for sec in [x for x in secs if x["kind"] == "reply"]:
            pid = sec["who"] if sec["who"] in talks else next((k for k in talks if k.startswith(sec["who"] + "-")), None)
            if not pid:
                continue                  # no such person: said above
            rid = f"{pid}.{sec['id']}"
            here = f"{tf['file']}, section \"reply {sec['who']} {sec['id']}\""
            if rid in own:
                self.errors.append(f"talks: {here}: the id \"{rid}\" is also the id of an earlier section of this file")
            elif rid in fu_ids:
                self.errors.append(f"talks: {here}: the id \"{rid}\" is also the id of the follow-ups section {fu_ids[rid]}")
            own[rid] = here
        # `## mark`: answers that also set a flag, named by id (`- attach:`); an id that no answer has is an error
        for sec in [x for x in secs if x["kind"] == "mark"]:
            P = f"talks-file.mark {sec['who']} {sec['id']}"
            here = f"{tf['file']}, section \"mark {sec['who']} {sec['id']}\""
            if "ask" in sec:
                self.errors.append(f"{P}: {here} has `- ask:`; a mark names its answers by id: `- attach: <reply id> [<reply id> ...]`")
                continue
            ids = (sec.get("attach") or "").split()
            if not ids or not sec.get("sets"):
                self.errors.append(f"{P}: {here} needs `- attach: <reply id> [<reply id> ...]` and `- sets: <flag>`")
                continue
            for rid in ids:
                hit = [r for lst in talks.values() for t in lst for r in t.get("replies") or [] if r.get("id") == rid]
                if not hit:
                    self.errors.append(f"{P}: {here}: no answer has the id \"{rid}\"")
                for r in hit:
                    r["do"] = list(r.get("do") or []) + [{"set-flag": sec["sets"]}]

    def voice(self):
        """the setup's "voice": {intro: [pages], before: {find id: line}, reword: [(person, when, [pages])]} from the drafts file."""
        v = {"intro": [], "tutorial": [], "before": {}, "reword": []}
        vf = self.st.get("voice")
        if not vf:
            return v
        try:
            with open(os.path.join(self.root, vf["file"]), encoding="utf-8") as f:
                lines = f.read().splitlines()
        except FileNotFoundError:
            self.errors.append(f"voice: {vf['file']} does not exist")
            return v
        cur = None
        for ln in lines:
            if ln.startswith("## "):
                cur = ln[3:].split()
                if cur[0] == "reword":
                    v["reword"].append((cur[1], cur[2:], []))
                continue
            if not ln.startswith("> ") or not cur:
                continue
            t = ln[2:].strip()
            if cur[0] == "intro":
                v["intro"].append(t)
            elif cur[0] == "tutorial":
                v["tutorial"].append(t)
            elif cur[0] == "before":
                v["before"][cur[1]] = t
            elif cur[0] == "reword":
                v["reword"][-1][2].append(t)
        return v

    def spoken_lines(self, talks, things):
        """the setup's "spoken": {person: {hello, again}} from the drafts file (docs/designs/narration): `## <person>` sections with
        `- hello: <words>` and `- again: <words>`, and optionally `- help: <words>` (heard instead of the greeting on the talk that gives a
        quest: play notes #5, 9 Dec). Every person named is in the cast; each has hello and again; no two people share a line;
        no line is also a written page (they are heard on every visit: the author's exception to "never the same line twice")."""
        out = {}
        sf = self.st.get("spoken")
        if not sf:
            return out
        try:
            with open(os.path.join(self.root, sf["file"]), encoding="utf-8") as f:
                lines = f.read().splitlines()
        except FileNotFoundError:
            self.errors.append(f"spoken: {sf['file']} does not exist")
            return out
        cur = None
        for ln in lines:
            if ln.startswith("## "):
                cur = ln[3:].strip()
                out[cur] = {}
                continue
            m = re.match(r"^- (hello|again|help):\s*(.+)$", ln)
            if m and cur:
                out[cur][m.group(1)] = m.group(2).strip()
        people = set(self.b._people)
        written = set()
        def pages(o):
            if isinstance(o, str):
                yield o
            elif isinstance(o, dict):
                for k, v in o.items():
                    if k in ("pages", "greet", "say", "do", "replies", "then", "says", "text"):
                        yield from pages(v)
            elif isinstance(o, list):
                for v in o:
                    yield from pages(v)
        for lst in talks.values():
            written |= set(pages(lst))
        for t in things:
            written |= set(pages(t.get("says") or []))
        said = {}
        for who, d in out.items():
            if people is not None and who not in people:
                self.errors.append(f"spoken: \"{who}\" is not a person of the cast")
            for k in ("hello", "again", "help"):
                if not d.get(k):
                    if k != "help":
                        self.errors.append(f"spoken: {who} has no `- {k}:` line")
                    continue
                x = " ".join(d[k].split())
                if x in written:
                    self.errors.append(f"spoken: {who}'s {k} \"{x}\" is also a written page")
                said.setdefault(x, []).append(f"{who} {k}")
        for x, who in said.items():
            if len(who) > 1:
                self.errors.append(f"spoken: \"{x}\" is said by {', '.join(who)} (each line once)")
        return out

    def repeats(self, talks, things):
        """No line twice (the author, 28 Nov): a page said by two different things, or by two different people, is an error.
        (The same person's line under two of their own story states is one line, heard once per state, and is allowed.)"""
        seen = {}
        def pages(o):
            if isinstance(o, str):
                yield o
            elif isinstance(o, dict):
                if "if" in o:          # a branch on the story's state (the finds' counter: each line is heard once, by whichever find)
                    return
                if set(o) == {"text"}:
                    yield o["text"]
                for k, v in o.items():
                    if k in ("pages", "greet", "say", "do", "replies", "then", "says"):
                        yield from pages(v)
            elif isinstance(o, list):
                for v in o:
                    yield from pages(v)
        for t in things:
            for x in set(pages(t.get("says") or [])):
                seen.setdefault(x, set()).add("thing " + t["id"])
        for pid, lst in talks.items():
            for x in set(pages(lst)):
                if isinstance(x, str) and " " in x:
                    seen.setdefault(x, set()).add("person " + pid)
        for x, who in sorted(seen.items()):
            if len(who) > 1 and len(x) > 12:
                self.errors.append(f"repeats: \"{x}\" is said by {', '.join(sorted(who))} (the author: never the same line twice)")

    def observations(self, talks, things):
        """the setup's "observations": per `## <id>` section of the drafts file (`- key: value` lines: look, thinks, talk, says, then,
        gets), the thing `look` gets Rowan's thought (his face) and sets looked-<id>; the person `talk` gets a first talk, true once
        looked-<id> is set and got-<id> is not: `says` (pages split by " | "), then `then` as narration, the rewards, got-<id>."""
        ob = self.st.get("observations")
        if not ob:
            return
        path = os.path.join(self.root, ob["file"])
        try:
            with open(path, encoding="utf-8") as f:
                lines = f.read().splitlines()
        except FileNotFoundError:
            self.errors.append(f"observations: {ob['file']} does not exist")
            return
        secs, cur = {}, None
        for ln in lines:
            m = re.match(r"^##\s+([a-z0-9-]+)\s*$", ln)
            if m:
                cur = m.group(1); secs[cur] = {}
                continue
            if ln.startswith("#"):
                cur = None
            m = re.match(r"^- (look|thinks|talk|says|then|gets):\s*(.+)$", ln)
            if cur and m:
                secs[cur][m.group(1)] = m.group(2).strip()
        th = self.st.get("thoughts") or {"who": self.hero, "mood": "calm"}
        for oid, o in secs.items():
            P = f"observations.{oid}"
            miss = [k for k in ("look", "thinks", "talk", "says", "gets") if k not in o]
            if miss:
                self.errors.append(f"{P}: {ob['file']} lacks {', '.join(miss)}")
                continue
            thing = next((t for t in things if t["id"] == o["look"]), None)
            if not thing:
                self.errors.append(f"{P}: no thing \"{o['look']}\" in the pack")
                continue
            if o["talk"] not in talks:
                self.errors.append(f"{P}: \"{o['talk']}\" has no talks in the pack")
                continue
            looked, got = "looked-" + oid, "got-" + oid
            # the first look is Rowan's thought alone, not the plain description and then his thought on the same thing (the author's
            # playthrough, 28 Nov: "the well with and without his face"); the description is what later looks show
            first = {"when": "not:" + looked, "do": [{"say": [o["thinks"]], "who": th["who"], "mood": th["mood"]}, {"set-flag": looked}]}
            entry = thing["says"][0]
            if entry.get("pages") and not entry.get("when") and not entry.get("do") and not entry.get("choice"):
                thing["says"].insert(0, first)
            else:
                entry["do"] = list(entry.get("do") or []) + first["do"]
            self.new.append((f"things.{o['look']}.thinks", o["thinks"]))
            do = []
            if o.get("then"):
                do.append({"say": [{"text": o["then"]}]})
                self.new.append((f"{P}.then", o["then"]))
            give = {"give": []}
            for part in [x.strip() for x in o["gets"].split(",") if x.strip()]:
                k, _, v = part.partition(" ")
                if k == "heal":
                    do.append({"heal": int(v) if v.isdigit() else v})
                elif k == "xp":
                    give["xp"] = int(v)
                elif k == "gold":
                    give["gold"] = int(v)
                elif k == "item":
                    give["give"].append(v)
                else:
                    self.errors.append(f"{P}.gets: unknown \"{part}\"")
            if give["give"] or give.get("xp") or give.get("gold"):
                do.append(give)
            do.append({"set-flag": got})
            says = [x.strip() for x in o["says"].split("|") if x.strip()]
            for i, t in enumerate(says):
                self.new.append((f"talks.{o['talk']}.{oid}[{i}]", t))
            # never in the way of a quest: while one of the person's talks that moves a quest is true, that talk comes first
            busy = []
            for t in talks.get(o["talk"], []):
                w = t.get("when")
                if isinstance(w, str) and any("quest" in step for step in t.get("do") or []):
                    busy.append("not:" + w)
            talks.setdefault(o["talk"], []).insert(0, {"when": [looked, "not:" + got] + busy, "greet": says, "do": do})
            self.became(0, f"looking at {o['look']} then talking to {o['talk']}: {oid} (once)")

    def thoughts(self, talks, things, scenes, start):
        """the setup's "thoughts": narration that is Rowan's own (`lines`) is said as him, with his face: a say step whose pages are all
        such lines gets `who`; a thing's entry whose pages are all such lines says them in its `do` instead. And `intro`, his
        reflection, is said after the start script's cover. Returns the start script."""
        th = self.st.get("thoughts")
        if not th:
            return [dict(x) for x in start]
        # 29 Nov (the author: "minimize the world narrator. Anything that we can move to be self-reflections is better"): every line
        # with no speaker is Rowan's, except a game message, which marks its highlighted words with [brackets] (the dark box)
        txt = lambda pg: pg if isinstance(pg, str) else (pg.get("text") if isinstance(pg, dict) and set(pg) == {"text"} else None)
        class _Mine:
            def __contains__(self, t):
                return isinstance(t, str) and "[" not in t
        mine = _Mine()
        def walk(o):
            if isinstance(o, dict):
                if "say" in o and isinstance(o["say"], list) and "who" not in o and o["say"] and all(txt(p) in mine for p in o["say"]):
                    o["say"] = [txt(p) for p in o["say"]]
                    o["who"], o["mood"] = th["who"], th["mood"]
                for v in o.values():
                    walk(v)
            elif isinstance(o, list):
                for v in o:
                    walk(v)
        for t in things:
            for e in t.get("says") or []:
                pg = e.get("pages") or []
                if pg and all(txt(p) is not None for p in pg) and not e.get("choice") and not e.get("ask"):
                    # runs of his lines and of game messages ([bracketed] words), in order: Father's chest is his two thoughts,
                    # then the how-to
                    steps = []
                    for p in pg:
                        t, his = txt(p), txt(p) in mine
                        if steps and ("who" in steps[-1]) == his:
                            steps[-1]["say"].append(t)
                        else:
                            steps.append({"say": [t], "who": th["who"], "mood": th["mood"]} if his else {"say": [t]})
                    del e["pages"]
                    pre = list(e.pop("pre", []))
                    if pre and "vista" in pre[0] and steps and "say" in steps[0]:
                        # the words over the picture (the author, 12 Dec: "his reflection has to overlap the painting, not shown
                        # after"): the first lines ride in the vista step, which fades out only after them
                        pre[0] = {**pre[0], **steps[0]}
                        steps = steps[1:]
                    e["do"] = pre + steps + list(e.get("do") or [])
                elif e.get("choice") and all(txt(p) in mine for p in pg) and (e.get("ask") is None or e["ask"] in mine):
                    # a thing's question (the bed's "Sleep now?") is Rowan's too: his pages, then the choice asked by him
                    lines = [txt(p) for p in pg]
                    ask = e.pop("ask", None)
                    if ask is None and lines:
                        ask = lines.pop()
                    do = [{"say": lines, "who": th["who"], "mood": th["mood"]}] if lines else []
                    do.append({"choice": e.pop("choice"), "ask": ask, "who": th["who"], "mood": th["mood"]})
                    e.pop("pages", None)
                    e["do"] = do
        walk(things); walk(scenes); walk(talks)
        out = [dict(x) for x in start]
        intro = self.voice()["intro"]
        if intro:
            out.append({"say": list(intro), "who": th["who"], "mood": th["mood"]})
            for i, t in enumerate(intro):
                self.new.append((f"start.intro[{i}]", t))
        tut = self.voice()["tutorial"]
        if tut:
            out.append({"say": list(tut)})   # no speaker: the game-message box
            for i, t in enumerate(tut):
                self.new.append((f"start.tutorial[{i}]", t))
        return out

    def draft_quest(self, rel, qid):
        """A quest's name and giver from the `## quest <id>` section of a draft (story/quests.json, "from"): {"name", "giver"}."""
        try:
            with open(os.path.join(self.root, rel), encoding="utf-8") as f:
                lines = f.read().splitlines()
        except FileNotFoundError:
            self.errors.append(f"quests.{qid}: story/quests.json names the draft {rel}, which does not exist")
            return {}
        out, on = {}, False
        for ln in lines:
            if ln.startswith("#"):
                on = re.match(rf"^## quest {re.escape(qid)}\s*$", ln) is not None
                continue
            m = re.match(r"^- (name|giver):\s*(.+)$", ln)
            if on and m:
                out[m.group(1)] = m.group(2).strip()
        if not out.get("name"):
            self.errors.append(f"quests.{qid}: {rel} has no `## quest {qid}` section with a `- name:` (story/quests.json, \"from\")")
        return out

    def keepsake_rows(self):
        """The drafts file's keepsakes table (| # | Name | Where | desc | use_note | Sells | ... | id | Title |) as [(id, name, desc,
        use_note)]; [] with no the setup's "keepsakes" or no file (an error). The id is the table's 11th column (fixed ids: never
        made from the name); a row with none, and an id two rows share, are errors. The 12th, Title, is the loot screen's title of
        a keepsake found in a container (needed for one)."""
        ks = self.st.get("keepsakes")
        if not ks:
            return []
        if getattr(self, "_ks_rows", None) is not None:
            return self._ks_rows
        path = os.path.join(self.root, ks["file"])
        rows = []
        self._ks_look, self._ks_more, self._ks_quests, self._ks_teach = {}, {}, {}, None
        try:
            with open(path, encoding="utf-8") as f:
                lines = f.read().splitlines()
        except FileNotFoundError:
            self.errors.append(f"keepsakes: {ks['file']} does not exist")
            lines = []
        for ln in lines:
            cells = [c.strip() for c in ln.strip().strip("|").split("|")]
            if len(cells) < 6 or not cells[0].isdigit():
                continue
            slug = cells[10] if len(cells) >= 11 else ""
            if not re.match(r"^[a-z0-9][a-z0-9-]*$", slug):
                self.errors.append(f"keepsakes: {ks['file']}, row {cells[0]} ({cells[1]}): no id in the table's 11th column "
                                   f"(`id`: letters, digits and -; written once, never made from the name)")
                continue
            if any(r[0] == slug for r in rows):
                self.errors.append(f"keepsakes: {ks['file']}, row {cells[0]} ({cells[1]}): the id \"{slug}\" is also the id of an earlier row")
                continue
            rows.append((slug, cells[1], cells[3], cells[4]))
            # the 7th column (29 Nov): what Rowan thinks as he picks it up; the card keeps `desc` in the world's voice
            self._ks_look[slug] = cells[6] if len(cells) >= 7 and cells[6] else cells[3]
            # 8th-10th (29 Nov, KEEPSAKES-V2): the container it is found in, its XP, the quest it starts
            # the 12th, after the id (1 Dec, behaviour-pieces D4): the loot screen's title, text kept in data as both North Stars do
            self._ks_more[slug] = {"container": cells[7] if len(cells) >= 8 else "",
                                   "xp": int(cells[8]) if len(cells) >= 9 and cells[8].isdigit() else 0,
                                   "quest": cells[9] if len(cells) >= 10 else "",
                                   "title": cells[KS_TITLE] if len(cells) > KS_TITLE else "",
                                   "row": f"row {cells[0]} ({cells[1]})"}
        # `## quest <id>` sections: a quest a keepsake starts ({name, giver, journal, done}); `## teach <flag>`: the one how-to
        # for containers, a game message after the first search, once (its `> ` line; KEEPSAKES-V2, approved 29 Nov)
        self._ks_quests, q, teach = {}, None, None
        for ln in lines:
            m = re.match(r"^## teach ([a-z0-9-]+)\s*$", ln)
            if m:
                teach = m.group(1)
                continue
            if teach and ln.startswith("> "):
                self._ks_teach = {"flag": teach, "line": ln[2:].strip()}
                teach = None
                continue
            m = re.match(r"^## quest ([a-z0-9-]+)\s*$", ln)
            if m:
                q = self._ks_quests.setdefault(m.group(1), {})
                continue
            if ln.startswith("#"):
                q = None
            m = re.match(r"^- (name|giver|journal|asked|done):\s*(.+)$", ln)
            if q is not None and m:
                q[m.group(1)] = m.group(2).strip()
        self._ks_rows = rows
        return rows

    def keepsake_items(self):
        """One item per keepsake: {id, name, kind: keepsake, icon: keepsakes:<slug>, desc, use_note} (new text: listed)."""
        out = []
        for slug, name, desc, note in self.keepsake_rows():
            self.new.append((f"items.{slug}.name", name))
            self.new.append((f"items.{slug}.desc", desc))
            self.new.append((f"items.{slug}.use_note", note))
            out.append({"id": slug, "name": name, "kind": "keepsake", "icon": "keepsakes:" + slug, "desc": desc, "use_note": note})
        return out

    def tips(self, triggers, things):
        """the setup's "tips": story/drafts/TIPS.md, one `## <id>` per tip: `- on:` enter <map> [from <map>] | wear <item> | win | level |
        hurt | pickup keepsake; `- when:` conditions; `- mood:`; `> ` Rowan's lines; `- message:` a game message after them. A trigger {id: tip-<id>, once, do: [say ...]};
        pickup keepsake: an `if not:used:tip-<id>` step at the end of every keepsake's pick-up (then marked by a flag tip-<id>)."""
        tp = self.st.get("tips")
        if not tp:
            return
        with open(os.path.join(self.root, tp["file"]), encoding="utf-8") as f:
            text = f.read()
        for block in re.split(r"^## ", text, flags=re.M)[1:]:
            head, _, body = block.partition("\n")
            tid, f, lines = "tip-" + head.strip(), {}, []
            for ln in body.split("\n"):
                m = re.match(r"^- (\w+): (.*)$", ln)
                if m:
                    f[m.group(1)] = m.group(2).strip()
                elif ln.startswith("> "):
                    lines.append(ln[2:].strip())
            if not lines or "on" not in f:
                self.errors.append(f"tips.{head.strip()}: a tip needs `- on:` and at least one `> ` line")
                continue
            if f.get("help"):
                self.gaps.append(f"tips.{head.strip()}: its (i) help \"{f['help']}\" waits for the help popup (not wired)")
            for i, x in enumerate(lines):
                self.new.append((f"tips.{tid}[{i}]", x))
            say = {"say": lines, "who": self.hero, "mood": f.get("mood", "calm")}
            when = f.get("when", "").split()
            on = f["on"].split()
            if on[0] == "pickup":
                flag = tid
                step = {"if": ["not:" + flag], "do": [say, {"set-flag": flag}]}
                n = 0
                for t in things:
                    if t["id"].startswith("ks-"):
                        # a container's: on the visit that empties it (its `if used:<id>`), else after the pick-up
                        d0 = t["says"][0]["do"]
                        tgt = next((x["do"] for x in d0 if isinstance(x.get("if"), list) and x["if"] == ["used:" + t["id"]]), d0)
                        tgt.append(json.loads(json.dumps(step)))
                        n += 1
                self.became(0, f"the tip {tid} after the first keepsake picked up ({n} keepsakes)")
                continue
            trig = {"id": tid, "on": on[0]}
            if on[0] == "enter":
                trig["map"] = on[1]
                if len(on) > 3 and on[2] == "from":
                    trig["from"] = on[3]
            elif on[0] == "wear":
                trig["items"] = on[1:]
            # its own flag as well as once: a test set-up can say every tip at once through the hook (actions.setFlag)
            trig["when"] = when + ["not:" + tid]
            do = [say]
            if f.get("message"):     # a game message after his thought (dark box, [yellow] words; the author, 30 Nov)
                self.new.append((f"tips.{tid}.message", f["message"]))
                do.append({"say": [f["message"]]})
            trig.update({"once": True, "do": do + [{"set-flag": tid}]})
            triggers.append(trig)
            self.became(0, f"the tip {tid} on {f['on']}")

    def keepsakes(self):
        """the setup's "keepsakes": one thing per row of the table at its spot <map>#ks-<slug>: {id: ks-<slug>, sprite: keepsakes:<slug>,
        show: [not:used:ks-<slug>], says: [{once, pages: [desc], do: [{give: [<slug>]}]}]}; a spot not yet on the map is a gap."""
        ks = self.st.get("keepsakes")
        out = []
        for slug, name, desc, note in self.keepsake_rows():
            tid = spot = "ks-" + slug
            if spot not in self.maps.get(ks["map"], {}).get("spots", set()):
                self.gaps.append(f"keepsakes.{slug}: the map {ks['map']} has no spot \"{spot}\" yet: not placed")
                continue
            look = self._ks_look.get(slug, desc)
            more = self._ks_more.get(slug, {})
            self.new.append((f"things.{tid}.says[0].pages[0]", look))
            if more.get("container"):
                # 29 Nov (KEEPSAKES-V2): found in a barrel, crate or box, which stays (solid, its opened picture once searched).
                # Since card V2OP it opens on the loot screen (the author: "we need the loot screen to take things from a barrel or
                # crate"): no once, so B loses nothing; pages/loot.js marks the thing used when it is emptied, which ends the entry.
                c = more["container"]
                # its title: the table's Title column (behaviour-pieces D4; it was made from the Where column's English until 1 Dec)
                title = more.get("title")
                if not title:
                    self.errors.append(f"keepsakes: {ks['file']}, {more.get('row', slug)}: a keepsake found in a container needs the "
                                       f"loot screen's title in the table's Title column (column {KS_TITLE + 1}, after the id)")
                    continue
                self.new.append((f"things.{tid}.loot.title", title))
                seen = pieces.searched_flag(tid)
                found = [{"give": [], "xp": more["xp"]}] if more.get("xp") else []
                if more.get("quest"):
                    found += [{"quest": more["quest"], "to": "on"}, {"quest": more["quest"], "to": "advance"}]
                tch = self._ks_teach
                if tch:
                    found.append({"if": ["not:" + tch["flag"]], "do": [{"say": [tch["line"]]}, {"set-flag": tch["flag"]}]})
                    self.new.append((f"things.{tid}.teach", tch["line"]))
                self._ks_flags = getattr(self, "_ks_flags", []) + [seen]
                # a container (behaviour-pieces D1): the look, the loot screen, and what is found on the visit that empties it
                entry = pieces.container_entry(tid, [look], self.hero, "calm", title, [slug], found)
                th = {"id": tid, "at": self.at(f"{ks['map']}#{spot}", f"keepsakes.{slug}.at"), "sprite": f"containers:{c}",
                      "sprite_used": f"containers:{c}-open", "says": [entry]}
                if c == "painted":   # a container already drawn on the map (the barrel by Rowan's house): no picture of its own
                    del th["sprite"], th["sprite_used"]
                out.append(th)
                continue
            out.append({"id": tid, "at": self.at(f"{ks['map']}#{spot}", f"keepsakes.{slug}.at"), "sprite": "keepsakes:" + slug,
                        "show": ["not:used:" + tid],
                        "says": [{"once": True, "pages": [{"text": look}], "do": [{"give": [slug]}]}]})
        return out

    def containers(self):
        """the setup's "containers": one thing per `## <id>` of the drafts file at its `at:` spot. The entry names its thing kind
        (`kind:`; the game's story/kinds.json, kinds.py) and takes the kind's values; a value the entry writes itself (`mood:`,
        `sprite:`, `solid:`, `who:`) wins. Two shapes:
          - a kind with `once`: {id, at, show: [not:used:<id>], says: [{once, do: [{say: [line], who, mood}]}]}: the line is said
            once, then the thing is used (no arrow)
          - a kind that `is` a "container" (behaviour-pieces D2): the entry has `title:` and may have `items:`; {id, at, says:
            [pieces.container_entry: {when: [not:used:<id>], do: [the look, said once (flag searched-<id>), then {open: loot,
            with: {id, title, items}}]}]}: the loot screen marks it used when it is emptied
        A kind's `sprite_used` (the picture once used) is copied onto the thing after its `sprite`.
        An unknown kind stops the compile and names the file and the section."""
        cs = self.st.get("containers")
        if not cs:
            return []
        try:
            with open(os.path.join(self.root, cs["file"]), encoding="utf-8") as f:
                lines = f.read().splitlines()
        except FileNotFoundError:
            self.errors.append(f"containers: {cs['file']} does not exist")
            return []
        import kinds
        try:
            known = kinds.load(self.root)
        except kinds.KindError as e:
            self.errors += [f"containers: {x}" for x in str(e).split("\n")]
            return []
        groups, cur = {}, None
        for ln in lines:
            m = re.match(r"^##\s+([a-z0-9-]+)\s*$", ln)
            f = re.match(r"^(at|kind|title|items|who|mood|once|sprite|sprite_used|solid|is|loot):(.*)$", ln)
            if m:
                cur = groups.setdefault(m.group(1), {"at": None, "lines": [], "own": {}})
            elif ln.startswith("#"):
                cur = None
            elif cur is not None and f and f.group(1) in ("at", "kind", "title", "items"):
                cur[f.group(1)] = f.group(2).strip()
            elif cur is not None and f:
                cur["own"][f.group(1)] = f.group(2)
            elif cur is not None and ln.startswith("> ") and ln[2:].strip():
                cur["lines"].append(ln[2:].strip())
        out = []
        for tid, g in groups.items():
            P, here = f"containers.{tid}", f"{cs['file']}, section \"{tid}\""
            if not g.get("kind"):
                self.errors.append(f"{P}: {here} has no `kind:` line (the game's kinds: {', '.join(known) or 'none: story/kinds.json'})")
                continue
            try:
                own = {k: kinds.own_value(k, v) for k, v in g["own"].items()}
                k = kinds.values(known, g["kind"], own, self.hero)
            except ValueError as e:
                self.errors.append(f"{P}: {here}: {e}")
                continue
            except KeyError:
                self.errors.append(f"{P}: {here}: no kind \"{g['kind']}\" in story/kinds.json (the game's kinds: "
                                   f"{', '.join(known) or 'none'})")
                continue
            box = k.get("is") == kinds.CONTAINER
            if not (k.get("once") or box) or not k.get("who"):
                self.errors.append(f"{P}: {here}: the kind \"{g['kind']}\" is neither `once` nor `is: {kinds.CONTAINER}`, or has "
                                   f"no `who`: it says nothing a container can be written from")
                continue
            if not g["at"] or len(g["lines"]) != 1:
                self.errors.append(f"{P}: needs an `at:` and exactly one `> ` line")
                continue
            if box and not g.get("title"):
                self.errors.append(f"{P}: {here}: a thing of the kind \"{g['kind']}\" opens the loot screen and needs a `title:` line")
                continue
            mid, spot = g["at"].split("#")
            if spot not in self.maps.get(mid, {}).get("spots", set()):
                self.gaps.append(f"{P}: the map {mid} has no spot \"{spot}\" yet: not placed")
                continue
            line, th = g["lines"][0], {"id": tid, "at": self.at(g["at"], f"{P}.at")}
            if k.get("sprite"):
                th["sprite"] = k["sprite"]
            if k.get("sprite_used"):
                th["sprite_used"] = k["sprite_used"]
            if box:
                # a container (behaviour-pieces D1): the look the first time only, then the loot screen
                items = (g.get("items") or "").split()
                if "solid" in k:
                    th["solid"] = k["solid"]
                self.new.append((f"things.{tid}.look[0]", line))
                self.new.append((f"things.{tid}.loot.title", g["title"]))
                th["says"] = [pieces.container_entry(tid, [line], k["who"], k["mood"], g["title"], items, [])]
                self.became(0, f"the object {tid} at {th['at']} (kind {g['kind']}): the loot screen {g['title']} ({', '.join(items) or 'empty'})")
            else:
                self.new.append((f"things.{tid}.says[0].do[0]", line))
                th["show"] = ["not:used:" + tid]
                if "solid" in k:
                    th["solid"] = k["solid"]
                th["says"] = [{"once": True, "do": [{"say": [line], "who": k["who"], "mood": k["mood"]}]}]
            out.append(th)
        return out

    def book_afters(self, shelf):
        """A book's `after` (play notes 9 Dec #4, the author: "Rowan thinks"; the notes in other hands, "he comments"): once the
        shelf closes with the book's last chapter read to its end (seen:book:<id>.<n>, card V2SE), the hero's thought, once
        (flag after-<id>). One step per book of the shelf that has an `after`."""
        steps = []
        for b in (self.books or {}).get("list", []):
            if b.get("after") and b["id"] in shelf:
                f = "after-" + b["id"]
                seen = f"seen:book:{b['id']}.{len(b['chapters'])}"
                # its variants first (`after-if`, the first true one), then the plain thought; each sets the flag, so one is said
                for v in b.get("after_if") or []:
                    steps.append({"if": [seen, f"not:{f}"] + list(v["if"]),
                                  "do": [{"say": [v["text"]], "who": self.hero, "mood": "calm"}, {"set-flag": f}]})
                steps.append({"if": [seen, f"not:{f}"],
                              "do": [{"say": [b["after"]], "who": self.hero, "mood": "calm"}, {"set-flag": f}]})
        return steps

    def shelves(self):
        """the setup's "library" shelves: a bookshelf thing per shelf, A opens the book page with its books (as Rowan's shelf)."""
        out = []
        for tid, (at, ids) in ((self.st.get("library") or {}).get("shelves") or {}).items():
            mid, spot = at.split("#")
            if spot not in self.maps.get(mid, {}).get("spots", set()):
                self.gaps.append(f"library.{tid}: the map {mid} has no spot \"{spot}\" yet: not placed")
                continue
            known = {b["id"] for b in (self.books or {}).get("list", [])}
            for b in ids:
                if b not in known:
                    self.errors.append(f"library.{tid}: no book \"{b}\" in the sheet's books")
            out.append({"id": tid, "at": at, "says": [{"do": [{"open": "book", "with": {"shelf": list(ids)}}] + self.book_afters(ids)}]})
            self.became(0, f"the shelf {tid} at {at}: {', '.join(ids)}")
        return out

    def prompts(self, things):
        """the setup's "prompts" (story/drafts/THING-PROMPTS.md; the author, 2 Dec: "Like 'Place candle in the rack' / yes / no.
        Pokemon has a lot of this input"): a thing asks before it acts, as the bed does ("Sleep now?" [Yes] [Not yet]). Runs after
        `thoughts`, so every entry is a `do`. `## <thing id>` with `- ask:`; the answers are `## answers`'s, the same two for every
        question (the author: "always Yes / No"). With `- when:` the entry of that condition keeps, before the question, its leading looks (an `if` of says and flags: the cellar's first-time look) and the
        pages named by `- look:`; the rest of it runs on Yes, unchanged. With `- flag:` every entry of a thing that is only looked at
        ends with the question until the flag is set; Yes says the `> ` lines and sets it. Yes is the first answer (the author: "yes
        should be the default"), No does nothing."""
        sg = self.st.get("prompts")
        if not sg:
            return
        P0 = f"prompts: {sg.get('file')}"
        try:
            with open(os.path.join(self.root, sg["file"]), encoding="utf-8") as f:
                lines = f.read().splitlines()
        except FileNotFoundError:
            self.errors.append(f"{P0} does not exist")
            return
        secs, cur = [], None
        for ln in lines:
            m = re.match(r"^##\s+(\S+)\s*$", ln)
            if m:
                cur = {"id": m.group(1), "look": [], "after": []}
                secs.append(cur)
                continue
            if ln.startswith("#"):
                cur = None
                continue
            if cur is None:
                continue
            m = re.match(r"^- (ask|yes|no|when|flag|look):\s*(.+?)\s*$", ln)
            if m:
                k, v = m.groups()
                if k == "look":
                    cur["look"].append(v)
                else:
                    cur[k] = v
            elif ln.startswith("> ") and ln[2:].strip():
                cur["after"].append(ln[2:].strip())
        # the same two answers for every question (the author, 2 Dec: "always Yes / No. That is more a way to make it standard")
        std = next((x for x in secs if x["id"] == "answers"), None)
        if not std or "yes" not in std or "no" not in std:
            self.errors.append(f"{P0}: `## answers` with `- yes:` and `- no:` (the two answers of every question) is missing")
            return
        for k in ("yes", "no"):
            self.new.append((f"things.prompts.answers.{k}", std[k]))
        by_id = {t["id"]: t for t in things}
        whens = lambda e: e.get("when") if isinstance(e.get("when"), list) else ([e["when"]] if e.get("when") else [])
        mine = lambda pages: [{"say": pages[i:i + 2], "who": self.hero, "mood": "calm"} for i in range(0, len(pages), 2)]
        for s in secs:
            if "ask" not in s:
                continue
            P = f"{P0} ## {s['id']}"
            t = by_id.get(s["id"])
            if not t:
                self.gaps.append(f"{P}: no thing {s['id']} in this chapter (yet): not asked")
                continue
            if "yes" in s or "no" in s:
                self.errors.append(f"{P}: a question has the standard answers of `## answers`, not its own `- yes:` / `- no:`")
                continue
            s["yes"], s["no"] = std["yes"], std["no"]
            if ("when" in s) == ("flag" in s):
                self.errors.append(f"{P}: give `- when:` (a thing that acts: which entry asks) or `- flag:` (a thing only looked at), one of them")
                continue
            bad = [s[k] for k in ("yes", "no") if len(s[k]) > 29]
            if bad:
                self.errors.append(f"{P}: the answer {json.dumps(bad[0])} is longer than 29 letters")
                continue
            self.new.append((f"things.{s['id']}.prompt.ask", s["ask"]))
            # the question keeps the face of the look before it (the cellar's are worried), else calm
            def face(steps):
                said = [y for x in steps for y in [x, *(x.get("do") or [])] if y.get("who") == self.hero and y.get("mood")]
                return said[-1]["mood"] if said else "calm"
            ask = lambda yes, before=(): {"choice": [{"say": s["yes"], "do": yes}, {"say": s["no"]}], "ask": s["ask"], "who": self.hero,
                                          "mood": face(list(before))}
            if "when" in s:
                want = s["when"].split()
                e = next((e for e in t.get("says") or [] if whens(e) == want), None)
                if e is None:
                    self.errors.append(f"{P}: {s['id']} has no entry when {want} (its entries: {[whens(x) for x in t.get('says') or []]})")
                    continue
                pre, rest, look = [], list(e.get("do") or []), list(s["look"])
                while rest:
                    st0 = rest[0]
                    if "if" in st0 and all(set(x) <= {"say", "who", "mood", "set-flag"} for x in st0.get("do") or []) and not st0.get("else"):
                        pre.append(rest.pop(0))
                        continue
                    if look and isinstance(st0.get("say"), list) and st0["say"] and st0["say"][0] == look[0]:
                        n = 0
                        while n < len(st0["say"]) and look and st0["say"][n] == look[0]:
                            n, look = n + 1, look[1:]
                        pre.append({**st0, "say": st0["say"][:n]})
                        rest = ([{**st0, "say": st0["say"][n:]}] if st0["say"][n:] else []) + rest[1:]
                        continue
                    break
                if look:
                    self.errors.append(f"{P}: the look {json.dumps(look[0])} is not where the entry starts")
                    continue
                if not rest:
                    self.errors.append(f"{P}: nothing is left for Yes to do")
                    continue
                e["do"] = pre + [ask(rest, pre)]
            else:
                if not s["after"]:
                    self.errors.append(f"{P}: a thing only looked at wants `> ` lines for Yes")
                    continue
                for i, x in enumerate(s["after"]):
                    self.new.append((f"things.{s['id']}.prompt.after[{i}]", x))
                for e in t.get("says") or []:
                    e["do"] = list(e.get("do") or []) + [{"if": ["not:" + s["flag"]],
                                                         "do": [ask(mine(s["after"]) + [{"set-flag": s["flag"]}], e.get("do") or [])]}]

    def shrine_candles(self):
        """the setup's "shrine" candles: a candle rack in three states, its id the setup's `shrine.candles.id`, its pages the `> `
        lines under `## <id>-before`, `-light` and `-after` of the shrine's drafts file. With the candle item the hero lights it:
        the item is taken, the hero is healed fully and given the XP (the gain pop-ups show both; no message line), and the flag
        is set."""
        sg = self.st.get("shrine") or {}
        c = sg.get("candles")
        if not c:
            return []
        # several holy sites in one chapter (the author, 11 Dec: Chapter 1's wheat-sheaf shrine takes a candle too): a list of racks
        if isinstance(c, list):
            return [t for one in c for t in self.shrine_candles_one(sg, one)]
        return self.shrine_candles_one(sg, c)

    def shrine_candles_one(self, sg, c):
        """one candle rack of the setup's "shrine" (shrine_candles)."""
        cid = c.get("id")
        if not cid:
            self.errors.append("shrine.candles: the setup gives the candle rack no `id` (the thing's id, and the start of its three headings)")
            return []
        try:
            with open(os.path.join(self.root, sg["file"]), encoding="utf-8") as f:
                lines = f.read().splitlines()
        except FileNotFoundError:
            self.errors.append(f"shrine: {sg['file']} does not exist")
            return []
        states = ("before", "light", "after")
        words, cur = {}, None
        for ln in lines:
            m = re.match(r"^##\s+(\S+)\s*$", ln)
            if m and m.group(1) in [f"{cid}-{k}" for k in states]:
                cur = m.group(1)
                words.setdefault(cur, [])
            elif ln.startswith("#"):
                cur = None
            elif cur and ln.startswith("> ") and ln[2:].strip():
                words[cur].append(ln[2:].strip())
        for k in states:
            if not words.get(f"{cid}-{k}"):
                self.errors.append(f"shrine: {sg['file']} has no `## {cid}-{k}` with `> ` lines")
                return []
        mid, spot = c["at"].split("#")
        if spot not in self.maps.get(mid, {}).get("spots", set()):
            self.gaps.append(f"shrine.candles: the map {mid} has no spot \"{spot}\" yet: not placed")
            return []
        say = lambda k: {"say": words[f"{cid}-{k}"], "who": self.hero, "mood": "calm"}
        # a say is at most two screens (story/drafts/PAGE-LIMIT.md): longer words go in says of two pages each
        says = lambda k: [{"say": words[f"{cid}-{k}"][i:i + 2], "who": self.hero, "mood": "calm"}
                          for i in range(0, len(words[f"{cid}-{k}"]), 2)]
        for k in states:
            for i, t in enumerate(words[f"{cid}-{k}"]):
                self.new.append((f"things.{cid}.{k}[{i}]", t))
        return [{"id": cid, "at": self.at(c["at"], "shrine.candles.at"), "says": [
            {"when": c["flag"], "do": [say("after")]},
            {"when": "has:" + c["item"], "do": [*says("light"), {"take": [c["item"]]}, {"heal": "full", "magic": True},
                                               {"give": [], "xp": c["xp"]}, {"set-flag": c["flag"]}]},
            {"do": [say("before")]}]}]

    def signs(self, key="signs"):
        """the setup's "signs" (or "looks"): one thing per sign, {id, at, says: [{pages: [{text}]}]}, its pages the `> ` lines under
        `## <id>` of the drafts file (new text: listed for the author). Lines under any other heading belong to no thing.
        `## <id> when <cond>` (10 Dec, Orwyn's shield: an empty hook until the shield is back) gives the sign a page set said while
        <cond> holds; those go first, in file order, and the plain `## <id>` is said otherwise. The setup's "pictures"
        ({<thing id>: {at, sprite, show, solid}}) are things that are only a picture: drawn while `show` holds, nothing to say."""
        sg = self.st.get(key)
        if not sg:
            return []
        path = os.path.join(self.root, sg["file"])
        try:
            with open(path, encoding="utf-8") as f:
                lines = f.read().splitlines()
        except FileNotFoundError:
            self.errors.append(f"{key}: {sg['file']} does not exist")
            return []
        words, cur = {}, None          # id -> {cond or None: [pages]}, conds in file order
        vistas = {}                    # (id, cond) -> a vista shown before the lines (`- vista: <id>`; Maren's painting, 11 Dec)
        for ln in lines:
            m = re.match(r"^##\s+([a-z0-9-]+)(?:\s+when\s+(\S+))?\s*$", ln)
            if m:
                cur = (m.group(1), m.group(2))
                words.setdefault(cur[0], {}).setdefault(cur[1], [])
            elif ln.startswith("#"):
                cur = None
            elif cur and ln.startswith("> ") and ln[2:].strip():
                words[cur[0]][cur[1]].append(ln[2:].strip())
            elif cur and re.match(r"^- vista:\s*\S", ln):
                vistas[cur] = ln.split(":", 1)[1].strip()          # its id is checked with every vista step (data/vistas.json)
        out = []
        for tid, at in sg["at"].items():
            sets = {c: p for c, p in (words.get(tid) or {}).items() if p}
            if None not in sets:
                self.errors.append(f"{key}.{tid}: {sg['file']} has no `## {tid}` with `> ` lines")
                continue
            mid, spot = at.split("#")
            if spot not in self.maps.get(mid, {}).get("spots", set()):
                # the spot comes with the map (card V2SG step 810 adds it to the installed .tmj): until then no sign, not an error
                self.gaps.append(f"{key}.{tid}: the map {mid} has no spot \"{spot}\" yet (card V2SG step 810): the sign is not written")
                continue
            says = []
            for c in [c for c in sets if c is not None] + [None]:
                e = {"when": c} if c is not None else {}
                for i, t in enumerate(sets[c]):
                    self.new.append((f"things.{tid}.says[{len(says)}].pages[{i}]", t))
                e["pages"] = [{"text": t} for t in sets[c]]
                if (tid, c) in vistas:
                    # the picture full screen with the first lines over it (12 Dec); it ends on black, so the room fades back in
                    e["pre"] = [{"vista": vistas[(tid, c)]}, {"fade": "in"}]
                says.append(e)
            th = {"id": tid, "at": self.at(at, f"{key}.{tid}.at"), "says": says}
            if tid in (sg.get("open") or []):     # a look Rowan can walk over (10 Dec: the wheat under the tree, 44,9)
                th["solid"] = False
            out.append(th)
        for tid, pic in (sg.get("pictures") or {}).items():
            th = {"id": tid, "at": self.at(pic.get("at"), f"{key}.pictures.{tid}.at"), "sprite": pic.get("sprite"),
                  "show": pic.get("show"), "says": []}
            if "solid" in pic:
                th["solid"] = pic["solid"]
            if not th["sprite"] or not th["show"]:
                self.errors.append(f"{key}.pictures.{tid}: needs `sprite` and `show`")
                continue
            out.append(th)
        for tid in words:
            racks = sg.get("candles") or []
            racks = racks if isinstance(racks, list) else [racks]
            if tid not in sg["at"] and not any(tid.startswith(str(r.get("id")) + "-") for r in racks):
                self.warnings.append(f"{key}: {sg['file']} has a sign `{tid}` the setup places nowhere: not written")
        return out

    def thing(self, sn, tid, th):
        P = f"scenes[{sn}].things.{tid}"
        out = {"id": tid, "at": self.at(th.get("at"), P + ".at"), "says": []}
        entries = []
        for i, s in enumerate(th.get("says") or []):
            PS = f"{P}.says[{i}]"
            e = {}
            when = s.get("when")
            if th.get("needs"):
                if s.get("effect"):              # the entry that uses the needed item
                    when = ([when] if isinstance(when, str) else list(when or [])) + [f"has:{th['needs']}"]
            when = self.span(when)
            if when:
                e["when"] = when
            pages = self.narration(s.get("pages"), PS + ".pages")
            if pages:
                e["pages"] = pages
            if s.get("choice"):
                ch = s["choice"]
                if ch.get("ask"):
                    e["ask"] = self.text(ch["ask"], PS + ".choice.ask")
                reps = []
                for ri, r in enumerate(ch.get("replies") or []):
                    PR = f"{PS}.choice.replies[{ri}]"
                    x = {"say": self.text(r["say"], PR + ".say")}
                    if r.get("when"):
                        x["when"] = r["when"]
                    do = []
                    rp = self.narration(r.get("pages"), PR + ".pages")
                    if rp:
                        do.append({"say": rp})
                    do += self.effect(r.get("effect"), PR)
                    if tid == "bookshelf" and x["say"] not in self.book_by_title:
                        self.errors.append(f"{PR}: the book \"{x['say']}\" is not in the sheet's books")
                    if do:
                        x["do"] = do
                    reps.append(x)
                e["choice"] = reps
                if tid == "bookshelf":
                    # the reader's own shelf page picks the book (card V2BR): no choice box, the books in the sheet's order
                    e.pop("ask", None)
                    e.pop("choice")
                    e["do"] = [{"open": "book", "with": {"shelf": [self.book_by_title[r["say"]] for r in reps
                                                                  if r["say"] in self.book_by_title]}}]
                    # a book's `after` (play notes 9 Dec #4, the author: "Rowan thinks"): once he closes the shelf having read
                    # the book's last chapter to its end (seen:book:<id>.<n>, card V2SE), his thought, once (flag after-<id>)
                    e["do"] += self.book_afters(e["do"][0]["with"]["shelf"])
            do = self.effect(s.get("effect"), PS)
            if do:
                e["do"] = do
            entries.append((e, s.get("effect") or {}))
        # newest state first: an entry whose condition is a flag another entry sets goes before that entry (C2)
        ordered = [e for e, _ in entries]
        for i, (e, eff) in enumerate(entries):
            f = eff.get("set-flag")
            if not f:
                continue
            for j, (e2, _) in enumerate(entries):
                w = e2.get("when")
                if j > i and (w == f or (isinstance(w, list) and f in w)):
                    ordered.remove(e2)
                    ordered.insert(ordered.index(e), e2)
        out["says"] = ordered
        what = f"the object {tid} ({len(ordered)} state{'s' if len(ordered) != 1 else ''}" + \
            (f"; it needs {th['needs']}" if th.get("needs") else "") + ")"
        self.became(sn, f"{what} at {out['at']}")
        return out

    def effect(self, eff, path):
        if not eff:
            return []
        out = []
        for k in eff:
            if k not in ("take", "give", "set-flag", "heal", "event"):
                self.errors.append(f"{path}.effect: unknown effect \"{k}\"")
        if eff.get("take"):
            out.append({"take": list(eff["take"])})
        if eff.get("give"):
            out.append({"give": list(eff["give"])})
        if eff.get("set-flag"):
            out.append({"set-flag": eff["set-flag"]})
        if eff.get("heal"):
            out.append({"heal": eff["heal"]})
        if eff.get("event"):
            name = self.st["events"].get(eff["event"], {}).get("scene")
            if not name:
                self.errors.append(f"{path}.effect: the event \"{eff['event']}\" is no scene")
            else:
                out.append({"run": name})
        return out

    def journal(self, lengths):
        """Newest first: later scene first, within a scene later entry first and higher stage first."""
        rows = []
        for sc in self.sh["scenes"]:
            sn = sc["scene"]
            k = 0
            for qid, pmap in (sc.get("journal") or {}).items():
                full = self.c.model["journal"].get(qid, [])
                for key in pmap:
                    lo, _, hi = str(key).partition('-')
                    lo, hi = int(lo), int(hi or lo)
                    text = full[lo] if lo < len(full) else ""
                    if not text:
                        continue                       # an empty page: the journal stays empty (Scene 0)
                    n = lengths.get(qid)
                    if n is not None and lo == n:
                        when = f"done:{qid}"
                    else:
                        when = f"stage:{qid}:{lo}" + (f"-{hi}" if hi != lo else "")
                    rows.append(((sn, k, lo), {"when": when, "quest": qid, "text": text}))
                    k += 1
            for ei, ev in enumerate(sc.get("events") or []):
                if ev.get("event") != "journal":
                    continue
                P = f"scenes[{sn}].events[{ei}]"
                if ev.get("quest") and ev.get("stage") is not None:
                    e = {"when": f"stage:{ev['quest']}:{ev['stage']}", "quest": ev["quest"]}
                elif ev.get("quest") and ev.get("when") and all(_parses(c) for c in (ev["when"] if isinstance(ev["when"], list) else [ev["when"]])):
                    # a quest's own page under a finer condition (the author, 9 Dec: the journal "reads like an updated paragraph",
                    # not "I found this, I found that"): e.g. the stage and which finds are used
                    e = {"when": ev["when"], "quest": ev["quest"]}
                elif _parses(ev.get("when")):
                    e = {"when": ev["when"]}
                else:
                    self.errors.append(f"{P}: a journal entry's when must be a condition or name a quest stage")
                    continue
                e["text"] = self.text(ev["text"], P + ".text")
                rows.append(((sn, 100 + ei, 0), e))
                self.became(sn, f"the journal line when {e['when']}")
        rows.sort(key=lambda r: (-r[0][0], -r[0][1], -r[0][2]))
        return [r[1] for r in rows]

    def items(self):
        out = []
        for iid, fields in self.c.model["items"].items():
            f = dict((k, v) for k, v in fields if not _is_delete(v))
            meta = self.st["items"].get(iid, {})
            it = {"id": iid, "name": f.get("name"), "kind": meta.get("kind"), "icon": meta.get("icon")}
            if f.get("desc"):
                it["desc"] = f["desc"]
            if f.get("read"):
                it["read"] = f["read"]
            # what Rowan thinks on Use, and once it is used (A5; core/itemfacts.js reads use_note): kept since 27 Nov
            if meta.get("quest"):
                it["quest"] = True
            for k in ("use_note", "used_note"):
                if f.get(k):
                    it[k] = f[k]
            # the item's Story (story/drafts/ITEM-STORIES.md, approved 30 Nov; card V2C3 draws it)
            if iid in self._item_stories():
                it["story"] = self._item_stories()[iid]
            for k in f:
                if k not in ("name", "desc", "read", "use_note", "used_note"):
                    self.gaps.append(f"items.{iid}.{k}: \"{f[k]}\" has no field in A5's item shape: not written")
            out.append({k: v for k, v in it.items() if v is not None})
        ks = self.keepsake_items()
        for it in ks:
            if it["id"] in self._item_stories():
                it["story"] = self._item_stories()[it["id"]]
        for it in out + ks:
            if it.get("story"):
                self.new.append((f"items.{it['id']}.story", it["story"]))
        return {"items": 1, "list": out + ks}

    def _item_stories(self):
        if not hasattr(self, "_istories"):
            import item_stories
            self._istories = item_stories.stories(self.root) if os.path.exists(os.path.join(self.root, item_stories.DRAFT)) else {}
            for k, n in item_stories.too_long(self._istories):
                self.errors.append(f"items.{k}.story: {n} rows on the item card, at most {item_stories.MAX_ROWS} (36 letters a row)")
        return self._istories

    def book_pic(self, slug, P):
        """A chapter's picture: the game folder's dev/book-pics/<slug>.png as the game's assets/books/<slug>.png with its size,
        or None (the reader's framed placeholder) while it is not painted, or while the game folder has no such folder (card
        V2BR)."""
        f = os.path.join(self.b.content, "dev", "book-pics", slug + ".png")
        if not os.path.exists(f):
            self.gaps.append(f"{P}: the picture {slug} is not painted yet (dev/book-pics/{slug}.png in the game folder): a placeholder")
            return None
        with open(f, "rb") as fh:
            head = fh.read(24)
        return {"src": f"assets/books/{slug}.png", "w": int.from_bytes(head[16:20], "big"), "h": int.from_bytes(head[20:24], "big")}

    def patches(self, st, gates):
        """The map patches (card V2MP): each patch of the setup with `when` = the until of the gate whose block it names."""
        out = []
        for p in st.get("patches") or []:
            # a patch shown by the story's own condition (the author, 11 Dec: Rowan asleep in his bed on the storm night)
            if "when" in p and "gate" not in p:
                out.append({"map": p["map"], "id": p["id"], "image": p["image"], "at": list(p["at"]), "when": p["when"]})
                self.became(0, f"the patch {p['id']} on {p['map']} shows while {p['when']}")
                continue
            g = next((g for g in gates if g["map"] == p["map"] and g.get("block") == p["gate"]), None)
            if not g:
                self.errors.append(f"patches.{p['id']}: no gate with block {p['gate']} on {p['map']}")
                continue
            out.append({"map": p["map"], "id": p["id"], "image": p["image"], "at": list(p["at"]), "when": g["until"]})
            self.became(0, f"the patch {p['id']} on {p['map']} shows while {g['until']}")
        return out

    def reader_books(self):
        """The sheet's books in the reader's shape (card V2BR, pages/reader.js and core/bookpages.js): {id: {title, blurb,
        chapters: [{title, paras, pic?}]}}. The sheet's `note` is the blurb; a chapter's `text` is its one paragraph. A book whose
        sheet gives pictures has `pic` on every chapter ({src, w, h}, or null for a picture still to come); the reader lays it out
        with picture pages."""
        out = {}
        for b in (self.books or {}).get("list", []):
            book = {"title": b["title"]}
            if b.get("note"):
                book["blurb"] = b["note"]
            pics = any("pic" in ch for ch in b["chapters"])
            book["chapters"] = []
            for ci, ch in enumerate(b["chapters"]):
                c = {"title": ch["title"], "paras": list(ch["paras"])}
                if pics:
                    c["pic"] = self.book_pic(ch["pic"], f"books.{b['id']}.chapters[{ci}]") if ch.get("pic") else None
                book["chapters"].append(c)
            out[b["id"]] = book
        return out

    def books_file(self):
        """data/books.json: the books the bookshelf opens, from the sheet's books (each string checked as a quote), in the
        reader's shape (the same books as the pack's `texts`)."""
        if not self.books:
            return None
        out = {"books": 1}
        out.update({k: self.books[k] for k in ("ask", "back", "mark") if k in self.books})
        out["list"] = [dict({"id": i}, **b) for i, b in self.reader_books().items()]
        return out

    def sounds_of(self, rows):
        """The sheet's `sounds` rows with each `place` (a kind of place, or a mood: the game's story/music.json, the author 9 Dec)
        written as that kind's `music`. A mood plays its first kind's tune. A row's own `music` (a story moment) stays as it is."""
        out = []
        if not any("place" in r for r in rows):
            return [dict(r) for r in rows]
        try:
            with open(os.path.join(self.root, "story", "music.json"), encoding="utf-8") as fh:
                M = json.load(fh)
        except (OSError, ValueError) as e:
            self.errors.append(f"staging.sounds: a row names `place` but story/music.json cannot be read ({e})")
            return [dict(r) for r in rows]
        kinds, moods = M.get("kinds") or {}, M.get("moods") or {}
        for i, r in enumerate(rows):
            r = dict(r)
            if "place" in r:
                k = r.pop("place")
                if k in moods and moods[k]:
                    k = moods[k][0]
                if "music" in r:
                    self.errors.append(f"staging.sounds[{i}]: both `place` and `music` (one or the other)")
                elif k not in kinds:
                    self.errors.append(f"staging.sounds[{i}]: no kind of place \"{k}\" in story/music.json (kinds: "
                                       f"{', '.join(kinds)}; moods: {', '.join(moods)})")
                else:
                    r["music"] = kinds[k]
            out.append(r)
        return out

    def places_note(self, places):
        for p in places:
            if p.get("at"):
                mid = p["at"].split("#")[0]
                if mid not in self.maps:
                    self.gaps.append(f"places: {p['who']} stands at {p['at']}, a room the map machine has not exported yet")


def _is_delete(v):
    return v is DELETE


def _parses(c):
    try:
        conds.parse(c)
        return True
    except ValueError:
        return False


def _rate(prose):
    m = re.search(r'one in (\d+)\s*-\s*(\d+)', str(prose or ""))
    if m:
        return round(2 / (int(m.group(1)) + int(m.group(2))), 2)
    m = re.search(r'one in (\d+)', str(prose or ""))
    return round(1 / int(m.group(1)), 2) if m else None


def _scene_of_step(sh, qid, n):
    for sc in sh["scenes"]:
        if str(n) in ((sc.get("quests") or {}).get(qid, {}).get("steps") or {}):
            return sc["scene"]
    return None


# --- chapters hand over: the mark, and the stops for a later pack (design compiler-any-game, "Chapters hand over") --------

MARKED = ("places", "journal", "locks", "lights", "sounds", "encounters", "triggers", "patches")   # lists whose entries take the flag in `when`


def _marked(w, flag):
    """(the condition with the flag, already there?, the flag is inside another form?)."""
    lst = [] if w is None else [w] if isinstance(w, str) else list(w)
    if flag in lst:
        return w, True, False
    odd = any(isinstance(c, str) and c != flag and re.search(r"(^|:)" + re.escape(flag) + r"$", c) for c in lst)
    return (flag if not lst else [flag] + lst), False, odd


def mark(pack, flag):
    """Add a later pack's `begins` flag to every entry the table of "The mark" gives a place for it: each talk's `when`; the
    `when` of each entry of places, journal, locks, lights, encounters, triggers and patches; a thing's `show` and the `when`
    of each of its `says` entries. No condition becomes the flag; a string becomes [flag, string]; a list gets the flag first.
    An entry that already has the flag (the condition is the flag, or a list with the flag as a member) is left as it is.
    not:<flag>, or the flag inside another form, does not count: the entry still gets the mark, can then never be true, and
    a warning says so. Replies, gates and the `if`s inside a script are not marked. The function does not know which lists
    the engine reads first-true. Changes the pack's entries in place; returns the warnings."""
    warns = []

    def put(entry, key, path):
        new, had, odd = _marked(entry.get(key), flag)
        if had:
            return
        if odd:
            warns.append(f"{path}.{key}: {json.dumps(entry.get(key))} names the chapter's own flag \"{flag}\" inside another "
                         f"condition; with the mark it can never be true")
        if key in entry:
            entry[key] = new
        else:
            # the condition goes where `when` sits in a written entry: first
            rest = dict(entry)
            entry.clear()
            entry[key] = new
            entry.update(rest)
    for pid, lst in (pack.get("talks") or {}).items():
        for i, t in enumerate(lst):
            put(t, "when", f"talks.{pid}[{i}]")
    for key in MARKED:
        for i, e in enumerate(pack.get(key) or []):
            put(e, "when", f"{key}[{i}]")
    for i, th in enumerate(pack.get("things") or []):
        new, had, odd = _marked(th.get("show"), flag)
        if not had:
            if odd:
                warns.append(f"things[{i}].show: {json.dumps(th.get('show'))} names the chapter's own flag \"{flag}\" inside "
                             f"another condition; with the mark it can never be true")
            if "show" in th:
                th["show"] = new
            else:
                rest = dict(th)
                th.clear()
                for k, v in rest.items():
                    if k == "says":
                        th["show"] = new
                    th[k] = v
                th.setdefault("show", new)
        for j, e in enumerate(th.get("says") or []):
            put(e, "when", f"things[{i}].says[{j}]")
    return warns


def maps_used(pack):
    """The maps a pack uses: named in a place, a thing, a trigger, a gate's `map`, a light, a lock, an encounter or a patch.
    A gate's `to` does not count."""
    out = set()
    at = lambda ref: out.add(ref.split("#")[0]) if isinstance(ref, str) and "#" in ref else None
    for p in pack.get("places") or []:
        at(p.get("at"))
    for t in pack.get("things") or []:
        at(t.get("at"))
    for lk in pack.get("locks") or []:
        at(lk.get("door"))
    for key in ("triggers", "gates", "lights", "sounds", "encounters", "patches"):
        out |= {e["map"] for e in pack.get(key) or [] if isinstance(e.get("map"), str)}
    return out


def later_stops(pack, earlier, maps, chapter):
    """What a later pack may not have, because the engine would refuse the load or never reach the entry: [error].
    earlier: the packs listed before it ([{"chapter", "file", "pack"}], sources.Sources.earlier); maps: load_maps()."""
    E = []
    cell = lambda ref: (ref.split("#")[0], (maps.get(ref.split("#")[0]) or {}).get("cells", {}).get(ref.split("#")[1])) \
        if isinstance(ref, str) and "#" in ref else (None, None)
    for e in earlier:
        ep, where = e["pack"], f"{e['file']} (chapter {e['chapter']})"
        # a gate cannot carry the mark (no "or" in a condition), and every gate of an exit must be open: D10
        used = maps_used(ep)
        for i, g in enumerate(pack.get("gates") or []):
            if g.get("map") in used:
                E.append(f"gates[{i}]: chapter {chapter} puts a gate on {g.get('map')}#{g.get('exit')}, a map {where} uses. A gate "
                         f"cannot wait for its chapter: it would close the exit in the earlier chapter too. To close a way there, "
                         f"use a blocking thing instead: a solid thing on the cell, with a `show`; the chapter's mark keeps it away "
                         f"until the chapter begins (interim, RD7). A gate is allowed on a map no earlier pack uses")
        # the first thing on a cell answers, and that is the earlier pack's: D11
        taken = {}
        for t in ep.get("things") or []:
            m, c = cell(t.get("at"))
            if c is not None:
                taken.setdefault((m, c), t)
        for i, t in enumerate(pack.get("things") or []):
            m, c = cell(t.get("at"))
            if c is not None and (m, c) in taken:
                o = taken[(m, c)]
                E.append(f"things[{i}]: \"{t.get('id')}\" at {t.get('at')} stands on the cell {c[0]},{c[1]} of {m}, where "
                         f"\"{o.get('id')}\" of {where} stands (at {o.get('at')}). The first thing on a cell answers, so this one "
                         f"never would: put it on a free cell")
        # joined by key: a key an earlier pack has stops the load
        for key in ("scenes", "quests", "texts", "doors"):
            for k in pack.get(key) or {}:
                if k in (ep.get(key) or {}):
                    E.append(f"{key}: the key \"{k}\" is already in {where}: the engine joins `{key}` by key and stops the load on "
                             f"a repeat. Use another key" + (" (a closed door's line for every door is the earlier chapter's)" if key == "doors" and k == "*" else ""))
        # any list entry with an id: a repeated id stops the load
        ids = {x["id"]: key for key, lst in ep.items() if isinstance(lst, list) for x in lst if isinstance(x, dict) and "id" in x}
        for key, lst in pack.items():
            for i, x in enumerate(lst if isinstance(lst, list) else []):
                if isinstance(x, dict) and x.get("id") in ids:
                    E.append(f"{key}[{i}]: the id \"{x['id']}\" is already an id of {where} (in `{ids[x['id']]}`): the engine stops the "
                             f"load on a repeated id. Use another id")
    return E


# --- walking a pack ---------------------------------------------------------------------------------------------------

def _scripts(pack):
    """Every script in the pack: (path, list of commands)."""
    out = [("start", pack.get("start") or [])]
    for name, s in (pack.get("scenes") or {}).items():
        out.append((f"scenes.{name}", s))
    for pid, lst in (pack.get("talks") or {}).items():
        for i, t in enumerate(lst):
            if t.get("do"):
                out.append((f"talks.{pid}[{i}].do", t["do"]))
            for j, r in enumerate(t.get("replies") or []):
                if r.get("do"):
                    out.append((f"talks.{pid}[{i}].replies[{j}].do", r["do"]))
                if isinstance(r.get("then"), dict) and r["then"].get("do"):
                    out.append((f"talks.{pid}[{i}].replies[{j}].then.do", r["then"]["do"]))
    for i, th in enumerate(pack.get("things") or []):
        for j, e in enumerate(th.get("says") or []):
            if e.get("do"):
                out.append((f"things[{i}].says[{j}].do", e["do"]))
            for k, r in enumerate(e.get("choice") or []):
                if r.get("do"):
                    out.append((f"things[{i}].says[{j}].choice[{k}].do", r["do"]))
    for i, t in enumerate(pack.get("triggers") or []):
        if t.get("do"):
            out.append((f"triggers[{i}].do", t["do"]))
    # a gate's `do` runs when the hero walks into the closed exit (engine/systems/walk.js gateSteps; design schema-check, review 1.2)
    for i, g in enumerate(pack.get("gates") or []):
        if g.get("do"):
            out.append((f"gates[{i}].do", g["do"]))
    return out


def _walk_commands(script, path):
    for i, cmd in enumerate(script):
        yield f"{path}[{i}]", cmd
        for key in ("do", "else", "win", "lose", "fail"):
            if isinstance(cmd.get(key), list):
                yield from _walk_commands(cmd[key], f"{path}[{i}].{key}")
        if isinstance(cmd.get("pass"), list):   # an ability check's bands (engine/systems/handlers.js check)
            for j, band in enumerate(cmd["pass"]):
                if isinstance(band, dict) and isinstance(band.get("do"), list):
                    yield from _walk_commands(band["do"], f"{path}[{i}].pass[{j}].do")
        if isinstance(cmd.get("choice"), list):
            for j, r in enumerate(cmd["choice"]):
                if isinstance(r.get("do"), list):
                    yield from _walk_commands(r["do"], f"{path}[{i}].choice[{j}].do")


def _all_commands(pack):
    for path, s in _scripts(pack):
        for _, cmd in _walk_commands(s, path):
            yield cmd


def _all_conditions(pack):
    def norm(w):
        return [] if w is None else ([w] if isinstance(w, str) else list(w))
    for p in pack.get("places") or []:
        yield from norm(p.get("when"))
    for lst in (pack.get("talks") or {}).values():
        for t in lst:
            yield from norm(t.get("when"))
            for r in t.get("replies") or []:
                yield from norm(r.get("when"))
    for th in pack.get("things") or []:
        yield from norm(th.get("show"))
        for e in th.get("says") or []:
            yield from norm(e.get("when"))
            for r in e.get("choice") or []:
                yield from norm(r.get("when"))
    for key in ("triggers", "journal", "locks", "lights", "sounds", "encounters", "patches"):
        for e in pack.get(key) or []:
            yield from norm(e.get("when"))
    for g in pack.get("gates") or []:
        yield from norm(g.get("until"))
    for cmd in _all_commands(pack):
        if "if" in cmd:
            yield from norm(cmd["if"])
        for r in cmd.get("choice") or []:
            yield from norm(r.get("when"))


def player_strings(pack, items=None, books=None):
    """Every string the player reads: (path, text)."""
    out = [("title", pack["title"])]
    for k in ("ask", "back", "mark"):
        if (books or {}).get(k):
            out.append((f"books.{k}", books[k]))
    def book(b, P):
        out.append((f"{P}.title", b["title"]))
        if b.get("blurb"):
            out.append((f"{P}.blurb", b["blurb"]))
        for j, ch in enumerate(b["chapters"]):
            out.append((f"{P}.chapters[{j}].title", ch["title"]))
            for k, pg in enumerate(ch["paras"]):
                out.append((f"{P}.chapters[{j}].paras[{k}]", pg))

    for i, b in enumerate((books or {}).get("list") or []):
        book(b, f"books.list[{i}]")

    def pages(v, path):
        for i, p in enumerate(v or []):
            if isinstance(p, dict):
                out.append((f"{path}[{i}].text", p.get("text")))
            else:
                out.append((f"{path}[{i}]", p))

    for pid, lst in (pack.get("talks") or {}).items():
        for i, t in enumerate(lst):
            pages(t.get("greet"), f"talks.{pid}[{i}].greet")
            for j, r in enumerate(t.get("replies") or []):
                out.append((f"talks.{pid}[{i}].replies[{j}].say", r["say"]))
                pages(r.get("pages"), f"talks.{pid}[{i}].replies[{j}].pages")
                if isinstance(r.get("then"), dict):
                    out.append((f"talks.{pid}[{i}].replies[{j}].then.say", r["then"].get("say")))
                    pages(r["then"].get("pages"), f"talks.{pid}[{i}].replies[{j}].then.pages")
    for i, th in enumerate(pack.get("things") or []):
        for j, e in enumerate(th.get("says") or []):
            pages(e.get("pages"), f"things[{i}].says[{j}].pages")
            if e.get("ask"):
                out.append((f"things[{i}].says[{j}].ask", e["ask"]))
            for k, r in enumerate(e.get("choice") or []):
                out.append((f"things[{i}].says[{j}].choice[{k}].say", r["say"]))
    for path, s in _scripts(pack):
        for p, cmd in _walk_commands(s, path):
            if "say" in cmd:
                pages(cmd["say"], p + ".say")
            for k in ("hint", "note", "line", "ask", "as"):
                if isinstance(cmd.get(k), str):
                    out.append((f"{p}.{k}", cmd[k]))
            for j, r in enumerate(cmd.get("choice") or []):
                out.append((f"{p}.choice[{j}].say", r["say"]))
    for i, e in enumerate(pack.get("journal") or []):
        out.append((f"journal[{i}].text", e["text"]))
    for key in ("gates", "locks"):
        for i, e in enumerate(pack.get(key) or []):
            if e.get("line"):       # a gate that runs commands has none (card V2GD)
                out.append((f"{key}[{i}].line", e["line"]))
    for k, d in (pack.get("doors") or {}).items():
        line = d.get("line")
        out.append((f"doors.{k}.line", line["new"] if isinstance(line, dict) else line))
    for q, m in (pack.get("quests") or {}).items():
        out.append((f"quests.{q}.name", m.get("name")))
    for k, v in (pack.get("texts") or {}).items():
        if isinstance(v, dict) and "chapters" in v:
            book(v, f"texts.{k}")
        else:
            out.append((f"texts.{k}", v if isinstance(v, str) else json.dumps(v)))
    for i, it in enumerate((items or {}).get("list") or []):
        for k in ("name", "desc", "read"):
            if it.get(k):
                out.append((f"items[{i}].{k}", it[k]))
    return out


def quote_check(pack, items, script, new_texts, books=None):
    """Every player string is a quote of the script (or of a quotable text the sheet adds: story/BOOKS.md) or declared
    new (D2). [] = clean."""
    new_texts = set(new_texts)
    errs = []
    for path, s in player_strings(pack, items, books):
        if not isinstance(s, str) or not s:
            errs.append(f"{path}: {s!r} is not a text")
            continue
        if s in new_texts:
            continue
        status, _ = script.find(s)
        if status != "quote":
            close, sc = script.closest(s)
            errs.append(f'{path}: "{s}" is not in the script and not declared new' +
                        (f' (closest: "{close}", Scene {sc})' if close else ''))
    return errs


# --- the A4 check -----------------------------------------------------------------------------------------------------

DIRS = {"up", "down", "left", "right"}


class Context:
    """What the pack may name: people, items, covers, monsters, maps, flags, quests (with their step counts)."""
    def __init__(self, people, items, covers, monsters, maps, flags_registry, quest_lengths, vocab=None,
                 books=None, backdrops=None):
        vocab = vocab if vocab is not None else load_schema()[0]      # the engine's schema file
        self.books = set(books or ())               # the ids of data/books.json
        self.backdrops = None if backdrops is None else set(backdrops)   # data/backdrops.json biomes (None: not checked)
        self.people, self.items, self.covers, self.monsters = set(people), set(items), set(covers), set(monsters)
        self.maps, self.flags_registry, self.quest_lengths, self.vocab = maps, set(flags_registry), dict(quest_lengths), vocab
        self.quests = set(quest_lengths)            # every declared quest: a pack may name another pack's (story/quests.json)
        self.shops = None                           # the ids of the game's data/shops.json (None: not checked)
        self.vistas = None                          # the ids of the game's data/vistas.json (None: not checked; card V2VS)
        self.sounds, self.loops, self.overlays = set(), set(), set()   # the game's data/audio.json and data/overlays.json
        self.tunes = set()                          # the game's data/audio.json `music` (docs/designs/music)
        self.hero = None                            # the game's hero id (data/cast.json): may say a line and be placed
        self.later = False                          # the pack is not the first of the game's `packs`: its `from` is under its chapter id


def validate(pack, ctx, items=None):
    """(errors, warnings) of the pack against APPENDIX-A A4. Warnings: names in maps that are not exported yet, texts
    the pack names but does not hold yet."""
    E, W = [], []
    if list(pack) != PACK_KEYS:
        E.append(f"pack: keys {list(pack)}, A4 wants {PACK_KEYS}")
    if pack.get("pack") != 1:
        E.append("pack: \"pack\" must be 1")
    for k, t in (("flags", list), ("start", list), ("places", list), ("talks", dict), ("things", list),
                 ("scenes", dict), ("triggers", list), ("quests", dict), ("journal", list), ("gates", list),
                 ("locks", list), ("doors", dict), ("lights", list), ("sounds", list), ("spoken", dict), ("encounters", list), ("texts", dict)):
        if not isinstance(pack.get(k), t):
            E.append(f"pack.{k}: expected {t.__name__}")
            return E, W
    three = {"sheet", "script", "vocab"}
    if not ctx.later:
        if not isinstance(pack["from"], dict) or set(pack["from"]) != three:
            E.append("pack.from: wants sheet, script, vocab")
    elif not isinstance(pack["from"], dict) or set(pack["from"]) != {pack.get("chapter")} or \
            not isinstance(pack["from"][pack.get("chapter")], dict) or set(pack["from"][pack.get("chapter")]) != three:
        E.append(f"pack.from: a later pack's holds one key, its chapter id \"{pack.get('chapter')}\", with sheet, script, vocab under it")
    if ctx.later and pack.get("start"):
        E.append("pack.start: a later pack's start is empty (the engine runs the first pack's only)")
    flags = set(pack["flags"])
    for f in flags - ctx.flags_registry:
        E.append(f"flags: \"{f}\" is not in story/flags.json")
    new_items = {i["id"] for i in (items or {}).get("list") or []}
    all_items = ctx.items | new_items
    quests = dict(ctx.quest_lengths)
    known_quests = set(pack["quests"]) | ctx.quests          # this pack's records, and the quests other packs hold
    for q in known_quests:
        quests.setdefault(q, 99)
    once_ids = {t["id"] for t in pack["things"] if any(e.get("once") for e in t.get("says") or [])}
    once_ids |= {t["id"] for t in pack["triggers"] if t.get("once")}
    # a container that opens the loot screen is marked used when emptied (pages/loot.js, card V2OP)
    once_ids |= {c["with"]["id"] for c in _all_commands({"things": pack["things"]}) if c.get("open") == "loot" and isinstance(c.get("with"), dict)}
    forms = set(ctx.vocab["conditions"])

    def cond(w, path):
        for c in ([] if w is None else [w] if isinstance(w, str) else w):
            try:
                p = conds.parse(c)
            except ValueError as e:
                E.append(f"{path}: {e}")
                continue
            q = p
            while True:
                if q[0] not in forms:
                    E.append(f"{path}: \"{c}\" needs an engine change: the form {q[0]} is not in the schema file's conditions")
                if q[0] != "not":
                    break
                q = q[1]
            for e in conds.check(c, quests, flags, all_items, once_ids):
                E.append(f"{path}: {e}")

    def place(ref, path, kinds=("spots", "doors"), null_ok=False):
        if ref is None and null_ok:
            return
        if not isinstance(ref, str) or not re.match(r'^[a-z0-9-]+#[a-z0-9-]+$', ref):
            E.append(f"{path}: \"{ref}\" is not a place map#name")
            return
        mid, name = ref.split("#")
        m = ctx.maps.get(mid)
        if m is None:
            W.append(f"{path}: {ref}: the map {mid} is not exported yet (not checked)")
            return
        if not any(name in m[k] for k in kinds):
            (E if m.get("installed") else W).append(f"{path}: {ref}: no {' or '.join(k[:-1] for k in kinds)} \"{name}\" in "
                                             f"{m['source']}")

    def who(x, path, hero_ok=True):
        if x == ctx.hero and hero_ok:
            return
        if x not in ctx.people:
            E.append(f"{path}: \"{x}\" is not in the cast")

    def pages(v, path, allow_empty=False):
        if not isinstance(v, list) or (not v and not allow_empty):
            E.append(f"{path}: expected a list of pages")
            return
        for i, p in enumerate(v):
            if isinstance(p, dict):
                if set(p) != {"text"} or not isinstance(p["text"], str) or not p["text"]:
                    E.append(f"{path}[{i}]: a narration page is {{\"text\": \"...\"}}")
            elif not isinstance(p, str) or not p:
                E.append(f"{path}[{i}]: a page is a string or {{\"text\"}}")

    def script(s, path):
        if not isinstance(s, list):
            E.append(f"{path}: a script is a list of commands")
            return
        for i, cmd in enumerate(s):
            P = f"{path}[{i}]"
            if not isinstance(cmd, dict) or not cmd:
                E.append(f"{P}: a command is an object")
                continue
            word = next(iter(cmd))
            if word not in ctx.vocab["commands"]:
                E.append(f"{P}: \"{word}\" needs an engine change: not a command of the schema file")
                continue
            need, opt = set(ctx.vocab["commands"][word].get("needs") or []), set(ctx.vocab["commands"][word].get("may") or [])
            for f in sorted(set(cmd) - need - opt):
                E.append(f"{P}: the command {word} has the field \"{f}\", which the schema file does not list for it "
                         f"(it takes {sorted(need)} and optionally {sorted(opt)})")
            for f in sorted(need - set(cmd)):
                E.append(f"{P}: the command {word} lacks its needed field \"{f}\" (it takes {sorted(need)} and optionally {sorted(opt)})")
            if not need <= set(cmd):
                continue
            if word == "say":
                pages(cmd["say"], P + ".say")
                if cmd.get("who"):
                    # Rowan may say his own thoughts, with his face (the author, 28 Nov; the setup's "thoughts")
                    who(cmd["who"], P + ".who")
            elif word == "choice":
                choice(cmd["choice"], P + ".choice")
            elif word == "set-flag" and cmd["set-flag"] not in flags:
                E.append(f"{P}: set-flag \"{cmd['set-flag']}\" is not in the pack's flags")
            elif word == "quest":
                if cmd["quest"] not in known_quests:
                    E.append(f"{P}: no quest \"{cmd['quest']}\" in the pack or in story/quests.json")
                if cmd["to"] not in ("on", "advance", "done"):
                    E.append(f"{P}: quest to must be on, advance or done")
            elif word == "note" and cmd["quest"] not in known_quests:
                E.append(f"{P}: no quest \"{cmd['quest']}\" in the pack or in story/quests.json")
            elif word in ("give", "take"):
                for it in cmd[word]:
                    if it not in all_items:
                        E.append(f"{P}: no item \"{it}\"")
            elif word == "heal" and not (cmd["heal"] in ("full", "hit-die") or isinstance(cmd["heal"], int)):
                E.append(f"{P}: heal is \"full\", \"hit-die\" (a meal, the author 11 Dec) or a number")
            elif word == "if":
                cond(cmd["if"], P + ".if")
                script(cmd["do"], P + ".do")
                if "else" in cmd:
                    script(cmd["else"], P + ".else")
            elif word == "fade" and cmd["fade"] not in ("in", "out"):
                E.append(f"{P}: fade is in or out")
            elif word == "wait" and not isinstance(cmd["wait"], int):
                E.append(f"{P}: wait is milliseconds")
            elif word == "overlay" and cmd["overlay"] is not None and cmd["overlay"] not in ctx.overlays:
                E.append(f"{P}: no overlay \"{cmd['overlay']}\" (the game's data/overlays.json)")
            elif word == "place":
                who(cmd["place"], P + ".place")
                # the hero may leave the map (at: null) only when the same script puts him back later (the storm night: in the bed,
                # off the map, until the morning places him at the bedside; the author, 11 Dec)
                back = cmd["place"] == ctx.hero and any(isinstance(c2, dict) and c2.get("place") == ctx.hero and c2.get("at") is not None
                                                         for c2 in s[i + 1:])
                place(cmd["at"], P + ".at", null_ok=cmd["place"] != ctx.hero or back)
                if cmd.get("facing") and cmd["facing"] not in DIRS:
                    E.append(f"{P}: facing {cmd['facing']}")
            elif word == "move":
                who(cmd["move"], P + ".move")
                if ("to" in cmd) == ("path" in cmd):
                    E.append(f"{P}: move takes to or path")
                if "path" in cmd and not all(d in DIRS for d in cmd["path"]):
                    E.append(f"{P}: a path is a list of up/down/left/right")
                if "to" in cmd:
                    place(cmd["to"], P + ".to")
            elif word == "face":
                who(cmd["face"], P + ".face")
                if cmd["dir"] not in DIRS:
                    E.append(f"{P}: dir {cmd['dir']}")
            elif word == "travel":
                place(cmd["travel"], P + ".travel")
            elif word == "sound" and cmd["sound"] not in ctx.sounds:
                E.append(f"{P}: no sound \"{cmd['sound']}\" (the game's data/audio.json)")
            elif word == "loop" and cmd["loop"] is not None and cmd["loop"] not in ctx.loops:
                E.append(f"{P}: no loop \"{cmd['loop']}\" (the game's data/audio.json)")
            elif word == "cover" and cmd["cover"] not in ctx.covers:
                E.append(f"{P}: no cover \"{cmd['cover']}\"")
            elif word == "vista" and ctx.vistas is not None and cmd["vista"] not in ctx.vistas:
                E.append(f"{P}: no vista \"{cmd['vista']}\" (data/vistas.json)")
            elif word == "open":
                if cmd["open"] not in ctx.vocab["pages"]:
                    E.append(f"{P}: \"{cmd['open']}\" is not a page")
                elif cmd["open"] == "shop":
                    # the item screen (cards V2IS, V2IN, V2OP): a shop opens to buy or to sell, never the old list page
                    if cmd["with"].get("mode") not in ("buy", "sell"):
                        E.append(f"{P}: a shop opens with mode buy or sell (got {cmd['with'].get('mode')!r})")
                    if ctx.shops is not None and cmd["with"].get("shop") not in ctx.shops:
                        E.append(f"{P}: no shop \"{cmd['with'].get('shop')}\" (data/shops.json)")
                elif cmd["open"] == "book":
                    for bid in cmd["with"].get("shelf") or [cmd["with"].get("text")]:
                        if bid not in set(pack["texts"]) | ctx.books:
                            E.append(f"{P}: no book \"{bid}\" (data/books.json, the pack's texts)")
            elif word == "battle":
                if cmd["battle"] not in ctx.monsters:
                    E.append(f"{P}: no monster \"{cmd['battle']}\"")
                if "backdrop" in cmd and ctx.backdrops is not None and cmd["backdrop"] not in ctx.backdrops:
                    E.append(f"{P}: no backdrop \"{cmd['backdrop']}\" (data/backdrops.json biomes)")
            elif word == "run" and cmd["run"] not in pack["scenes"]:
                E.append(f"{P}: no scene \"{cmd['run']}\"")

    def choice(reps, path):
        if not isinstance(reps, list) or not reps:
            E.append(f"{path}: a choice is a list of replies")
            return
        for j, r in enumerate(reps):
            if set(r) - {"say", "when", "do"} or not isinstance(r.get("say"), str):
                E.append(f"{path}[{j}]: a reply is say, when, do")
            cond(r.get("when"), f"{path}[{j}].when")
            if "do" in r:
                script(r["do"], f"{path}[{j}].do")

    # the map files: an object of a kind the engine does not know (the schema file's `objects`)
    for mid, m in sorted(ctx.maps.items()):
        for name, kind in m.get("odd") or []:
            (E if m.get("installed") else W).append(f"{m['source']}: the object \"{name}\" has the type \"{kind}\", which is not a map "
                                             f"object kind of the schema file ({', '.join(ctx.vocab['objects'])})")
    script(pack["start"], "start")
    for name, s in pack["scenes"].items():
        if not re.match(r'^[a-z0-9-]+$', name):
            E.append(f"scenes: \"{name}\" is not an id")
        script(s, f"scenes.{name}")
    # a place's `face` and `walk` (design behaviour-pieces D5, D6, D9; card V2PE): the values and keys of the schema file's `places`
    # (Solarus's NPC subtype, Tuxemon's char_wander); a wanderer's zone is a zone of its place's map, and not one an encounter reads
    faces, walk_keys = (ctx.vocab.get("places") or {}).get("face") or [], (ctx.vocab.get("places") or {}).get("walk") or []
    for i, p in enumerate(pack["places"]):
        P = f"places[{i}]"
        if set(p) - {"who", "when", "at", "facing", "face", "walk"} or "who" not in p or "at" not in p:
            E.append(f"{P}: a place is who, when, at, facing, face, walk")
        who(p.get("who"), P + ".who", hero_ok=False)
        cond(p.get("when"), P + ".when")
        place(p.get("at"), P + ".at", null_ok=True)
        if "face" in p and p["face"] not in faces:
            E.append(f"{P}.face: \"{p['face']}\" is not one of the schema file's places.face ({', '.join(faces)})")
        if "walk" in p:
            w = p["walk"]
            if not isinstance(w, dict) or set(w) - set(walk_keys) or not isinstance(w.get("wander"), str) or not w["wander"]:
                E.append(f"{P}.walk: a walk is {{\"wander\": \"<zone>\"}} (the schema file's places.walk: {', '.join(walk_keys)})")
            elif isinstance(p.get("at"), str) and "#" in p["at"]:
                mid, zone = p["at"].split("#")[0], w["wander"]
                m = ctx.maps.get(mid)
                if m is None:
                    W.append(f"{P}.walk: {p['at']}: the map {mid} is not exported yet (its zone \"{zone}\" is not checked)")
                elif zone not in m["zones"]:
                    (E if m.get("installed") else W).append(f"{P}.walk: no zone \"{zone}\" in {m['source']}")
                if any(e.get("map") == mid and e.get("zone") == zone for e in pack["encounters"]):
                    E.append(f"{P}.walk: the zone \"{zone}\" of {mid} is read by an encounter: a wanderer needs a zone of its own")
    for pid, lst in pack["talks"].items():
        who(pid, f"talks.{pid}", hero_ok=False)
        for i, t in enumerate(lst):
            P = f"talks.{pid}[{i}]"
            if set(t) - {"when", "turn", "mood", "greet", "replies", "do"} or "greet" not in t:
                E.append(f"{P}: a talk is when, turn, mood, greet, replies, do")
            cond(t.get("when"), P + ".when")
            # an empty greeting only before steps and with no replies (11 Dec: a foe that walks up; its talk is the fight)
            pages(t.get("greet"), P + ".greet", allow_empty=bool(t.get("do")) and not t.get("replies"))
            if t.get("turn") and t.get("replies"):
                E.append(f"{P}: plain lines (turn) have no replies")
            if t.get("turn") and len(t.get("greet") or []) < 2:
                E.append(f"{P}: turn wants more than one greet page")
            if "do" in t:
                script(t["do"], P + ".do")
            for j, r in enumerate(t.get("replies") or []):
                PR = f"{P}.replies[{j}]"
                if set(r) - {"say", "when", "mood", "pages", "leave", "do", "id", "once", "then", "skip"} or not isinstance(r.get("say"), str):
                    E.append(f"{PR}: a reply is say, when, mood, pages, leave, do, id, once, then, skip")
                # B leaves at any page (card V2PP): only an exit with pages, and true or absent
                if "skip" in r and (r["skip"] is not True or not r.get("leave") or not r.get("pages")):
                    E.append(f"{PR}.skip: true, on a leave reply with pages")
                cond(r.get("when"), PR + ".when")
                if "pages" in r:
                    pages(r["pages"], PR + ".pages")
                if "do" in r:
                    script(r["do"], PR + ".do")
                # asked once (card V2RA): `once` hides it, `then` replaces it; either needs an id; an exit is never hidden
                if "once" in r or "then" in r:
                    if r.get("leave"):
                        E.append(f"{PR}: a leave reply is never hidden (no once, no then)")
                    if "once" in r and "then" in r:
                        E.append(f"{PR}: once or then, not both")
                    if "once" in r and r["once"] is not True:
                        E.append(f"{PR}.once: true or absent")
                    if not isinstance(r.get("id"), str) or not re.match(r"^[a-z0-9.-]+$", r.get("id") or ""):
                        E.append(f"{PR}: once or then wants an id (letters, digits, - and .)")
                elif "id" in r:
                    E.append(f"{PR}: an id without once or then")
                if "then" in r:
                    th = r["then"]
                    if not isinstance(th, dict) or set(th) - {"say", "mood", "pages", "do"} or not isinstance(th.get("say"), str):
                        E.append(f"{PR}.then: a follow-up is say, mood, pages, do")
                    else:
                        if "pages" in th:
                            pages(th["pages"], PR + ".then.pages")
                        if "do" in th:
                            script(th["do"], PR + ".then.do")
    ids = set()
    for i, th in enumerate(pack["things"]):
        P = f"things[{i}]"
        if set(th) - {"id", "at", "sprite", "sprite_used", "show", "solid", "says"} or not {"id", "at", "says"} <= set(th):
            E.append(f"{P}: a thing is id, at, sprite, sprite_used (card V2CN: the opened container), show, solid, says")
        if th.get("id") in ids:
            E.append(f"{P}: id \"{th.get('id')}\" twice")
        ids.add(th.get("id"))
        place(th.get("at"), P + ".at")
        cond(th.get("show"), P + ".show")
        for j, e in enumerate(th.get("says") or []):
            PE = f"{P}.says[{j}]"
            if set(e) - {"when", "once", "pages", "ask", "choice", "do"}:
                E.append(f"{PE}: an entry is when, once, pages, ask, choice, do")
            cond(e.get("when"), PE + ".when")
            if "pages" in e:
                pages(e["pages"], PE + ".pages")
            if "choice" in e:
                choice(e["choice"], PE + ".choice")
            if "do" in e:
                script(e["do"], PE + ".do")
    for i, t in enumerate(pack["triggers"]):
        P = f"triggers[{i}]"
        if not t.get("id") or t.get("on") not in ctx.vocab["triggers"]:
            E.append(f"{P}: a trigger has an id and on: {ctx.vocab['triggers']}")
        if t.get("id") in ids:
            E.append(f"{P}: id \"{t.get('id')}\" is also an object's")
        ids.add(t.get("id"))
        if t.get("on") == "enter" and (not t.get("map") or t["map"] not in ctx.maps):
            W.append(f"{P}: enter map {t.get('map')} is not exported yet")
        if t.get("on") == "wear" and not all(x in all_items for x in t.get("items") or [None]):
            E.append(f"{P}: wear items must be items")
        # a place that runs when Rowan steps near it, and a person who comes to him (docs/designs/npc-approach/DESIGN.md, 2 Dec)
        if t.get("on") == "reach":
            if not t.get("near") or not isinstance(t.get("within", 1), int) or t.get("within", 1) < 0:
                E.append(f"{P}: a reach trigger has a map, near (a spot of it) and within (steps, 0 or more)")
            else:
                place(f"{t.get('map')}#{t['near']}", P + ".near", kinds=("spots",))
        if "approach" in t:
            who(t["approach"], P + ".approach", hero_ok=False)
        if "then" in t:
            if "approach" not in t:
                E.append(f"{P}: then (where the person walks off to) wants an approach")
            place(t["then"], P + ".then", kinds=("spots",))
            if isinstance(t["then"], str) and t["then"].split("#")[0] != t.get("map"):
                E.append(f"{P}: then must be on the trigger's map {t.get('map')} (they walk there)")
        if ("run" in t) == ("do" in t):
            E.append(f"{P}: a trigger has run or do")
        if "run" in t and t["run"] not in pack["scenes"]:
            E.append(f"{P}: no scene \"{t['run']}\"")
        if "do" in t:
            script(t["do"], P + ".do")
        cond(t.get("when"), P + ".when")
    for q, m in pack["quests"].items():
        if set(m) - {"name", "kind", "chapter", "giver"} or m.get("kind") not in ("main", "side") or not m.get("name"):
            E.append(f"quests.{q}: name, kind (main or side), chapter, giver")
        if m.get("giver"):
            # the hero may be the face of a quest he finds himself (play notes 9 Dec #3: the owner's face gave the answer away);
            # the engine's Quest page draws cast.hero for him
            who(m["giver"], f"quests.{q}.giver")
    for i, e in enumerate(pack["journal"]):
        if set(e) - {"when", "quest", "text"} or not e.get("text"):
            E.append(f"journal[{i}]: when, quest, text")
        if e.get("quest") and e["quest"] not in known_quests:
            E.append(f"journal[{i}]: no quest \"{e['quest']}\" in the pack or in story/quests.json")
        cond(e.get("when"), f"journal[{i}].when")
    for i, g in enumerate(pack["gates"]):
        P = f"gates[{i}]"
        if set(g) - {"map", "exit", "to", "block", "until", "line", "who", "mood", "do"} or not {"map", "exit", "until"} <= set(g) \
                or not (g.get("line") or g.get("do")):
            E.append(f"{P}: map, exit, to, block, until, and a line or do")
        m = ctx.maps.get(g.get("map"))
        if m and m.get("tmj") and g.get("exit") not in m["exits"]:
            E.append(f"{P}: no exit \"{g.get('exit')}\" on {g.get('map')}")
        if m and g.get("block") and g["block"] not in m["blocks"]:
            E.append(f"{P}: no block \"{g['block']}\" on {g.get('map')}")
        if g.get("to"):
            place(g["to"], P + ".to")
        cond(g.get("until"), P + ".until")
        if g.get("do"):
            script(g["do"], P + ".do")
    for i, lk in enumerate(pack["locks"]):
        if set(lk) != {"door", "when", "line"}:
            E.append(f"locks[{i}]: door, when, line")
        place(lk.get("door"), f"locks[{i}].door", kinds=("doors",))
        cond(lk.get("when"), f"locks[{i}].when")
    for k, d in pack["doors"].items():
        if k != "*":
            place(k, f"doors.{k}", kinds=("doors",))
        line = d.get("line")
        if not (isinstance(line, str) or (isinstance(line, dict) and set(line) == {"new"})):
            E.append(f"doors.{k}: line is a text or {{\"new\": text}}")
    for i, l in enumerate(pack["lights"]):
        if set(l) - {"map", "when", "overlay"} or l.get("overlay") not in ctx.overlays:
            E.append(f"lights[{i}]: map, when, overlay (an overlay of the game's data/overlays.json)")
        cond(l.get("when"), f"lights[{i}].when")
    for i, e in enumerate(pack["sounds"]):                  # docs/designs/music: the tune and loop of a place by condition
        if set(e) - {"map", "when", "music", "loop"} or not isinstance(e.get("map"), str) or not ({"music", "loop"} & set(e)):
            E.append(f"sounds[{i}]: map, when?, music? (a tune of the game's data/audio.json or \"none\"), loop? (a loop or null)")
        elif e["map"] not in ctx.maps:
            E.append(f"sounds[{i}]: no map \"{e['map']}\"")
        if "music" in e and e["music"] != "none" and e["music"] not in ctx.tunes:
            E.append(f"sounds[{i}]: no tune \"{e['music']}\" (the game's data/audio.json music)")
        if "loop" in e and e["loop"] is not None and e["loop"] not in ctx.loops:
            E.append(f"sounds[{i}]: no loop \"{e['loop']}\" (the game's data/audio.json)")
        cond(e.get("when"), f"sounds[{i}].when")
    for i, e in enumerate(pack["encounters"]):
        if set(e) - {"map", "zone", "when", "rate", "foes", "backdrop"} or not (0 < e.get("rate", 0) <= 1):
            E.append(f"encounters[{i}]: map, zone, when, rate (0-1), foes, backdrop?")
        if "backdrop" in e and ctx.backdrops is not None and e["backdrop"] not in ctx.backdrops:
            E.append(f"encounters[{i}]: no backdrop \"{e['backdrop']}\" (data/backdrops.json biomes)")
        m = ctx.maps.get(e.get("map"))
        if m and e.get("zone") not in m["zones"]:
            E.append(f"encounters[{i}]: no zone \"{e.get('zone')}\" on {e.get('map')}")
        for f in e.get("foes") or []:
            if f not in ctx.monsters:
                E.append(f"encounters[{i}]: no monster \"{f}\"")
        cond(e.get("when"), f"encounters[{i}].when")
    used_flags = set()
    for c in _all_conditions(pack):
        if _parses(c) and conds.base(conds.parse(c))[0] == "flag":
            used_flags.add(conds.base(conds.parse(c))[1])
    for cmd in _all_commands(pack):
        if "set-flag" in cmd:
            used_flags.add(cmd["set-flag"])
    for f in used_flags - flags:
        E.append(f"flags: \"{f}\" is used but not in the pack's flags")
    return E, W


def fit_check(pack, src, k):
    """The old game's talk box (fit.py) on the pages the compiler did not measure: objects, follow-ups, scenes, triggers.
    [message]: warnings worded "by the old game's box", never errors (RD4)."""
    out = []

    def check(p, who, replies, path):
        said = p["text"] if isinstance(p, dict) else p
        npc = None if isinstance(p, dict) else src.npc(who)
        name = (npc.get("short") or npc["name"]) if npc else None
        face = (not isinstance(p, dict)) and who in src.portraits
        verdict, m = fit.fit(said, name, face, replies, "v2", k)
        if verdict == "face-dropped":
            out.append(f"{path}: by the old game's box it fits only without the face: \"{said}\"")
        elif verdict == "fail":
            out.append(f"{path}: by the old game's box it is too tall ({len(m['rows'])} rows): \"{said}\"")

    for i, th in enumerate(pack["things"]):
        for j, e in enumerate(th["says"]):
            ps = e.get("pages") or []
            for n, p in enumerate(ps):
                check(p, None, len(e.get("choice") or []) if n == len(ps) - 1 else 0, f"things[{i}].says[{j}].pages[{n}]")
    # the follow-ups (card V2RA), which the compiler never saw: spoken by the talk's person, the replies under the last page
    for pid, lst in (pack.get("talks") or {}).items():
        for i, t in enumerate(lst):
            # a chain (story/drafts/TALKS.md): an answer asked once that opens the next is gone when the next shows, so the next
            # takes its place in the list rather than adding to it
            reps = t.get("replies") or []
            opened = {d["set-flag"]: r for r in reps if r.get("once") for d in r.get("do") or [] if "set-flag" in d}
            def chained(r):
                w = r.get("when") or []
                return any(isinstance(x, str) and x in opened and opened[x] is not r for x in ([w] if isinstance(w, str) else w))
            n = conds.most_at_once([r.get("when") for r in reps if not chained(r)], src.quest_lengths(), t.get("when"))
            for j, r in enumerate(t.get("replies") or []):
                ps = (r.get("then") or {}).get("pages") or []
                for m, p in enumerate(ps):
                    check(p, pid, n if m == len(ps) - 1 else 0, f"talks.{pid}[{i}].replies[{j}].then.pages[{m}]")
    for path, s in _scripts(pack):
        if path.startswith("talks."):
            continue                      # the compiler measured the talks
        for p, cmd in _walk_commands(s, path):
            for n, pg in enumerate(cmd.get("say") or []):
                check(pg, cmd.get("who"), 0, f"{p}.say[{n}]")
    return out


# The page limit (the author, 29 Nov: "Things like posts should have only a single screen ... 2 should be the max"): a sign or
# notice is one screen, any other line two at most. The one exception the author kept long: Old Hollis's tale ("Keep it long").
SIGN_WORDS = ("sign", "notice", "post")
LONG_OK = ("Three hundred years ago",)


def page_limit_check(pack):
    """Every list of screens over its limit: [message]. Signs (a thing whose id names a sign, notice or post) 1, the rest 2."""
    out = []
    things = pack.get("things") or []

    def check(pages, limit, path):
        pages = [p["text"] if isinstance(p, dict) else p for p in pages or []]
        if len(pages) > limit and not (pages and pages[0].startswith(LONG_OK)):
            out.append(f"{path}: {len(pages)} screens, the limit is {limit} (story/drafts/PAGE-LIMIT.md): \"{pages[0][:60]}...\"")

    for i, th in enumerate(things):
        lim = 1 if any(w in th["id"] for w in SIGN_WORDS) else 2
        for j, e in enumerate(th.get("says") or []):
            check(e.get("pages"), lim, f"things[{i}].says[{j}].pages")
    for pid, lst in (pack.get("talks") or {}).items():
        for i, t in enumerate(lst):
            for j, r in enumerate(t.get("replies") or []):
                check((r.get("then") or {}).get("pages"), 2, f"talks.{pid}[{i}].replies[{j}].then.pages")
    for path, sc in _scripts(pack):
        lim = 1 if path.startswith("things[") and any(w in things[int(path[7:path.index("]")])]["id"] for w in SIGN_WORDS) else 2
        for q, cmd in _walk_commands(sc, path):
            check(cmd.get("say"), lim, f"{q}.say")
    return out


def dumps(obj):
    return json.dumps(obj, indent=1, ensure_ascii=False) + "\n"


def unlisted(chapter, src):
    """The stop for a chapter the game does not list (D12), with the line to add."""
    line = f'{{ "chapter": "{chapter}", "file": "data/story/{chapter}.json"' + \
           (', "begins": "<the flag that starts this chapter>" }' if src.packs else ' }')
    return (f"the chapter \"{chapter}\" is not listed in {os.path.join(src.content, 'data', 'game.json')}, so its place among the "
            f"game's packs is not known. Add this line to `packs` there, then compile again:\n    {line}")


def context_for(src, maps, flags_registry, books=None, new_people=(), chapter=None):
    """What a pack may name, from the game folder (sources.Sources) and the sheet's new people. chapter: the pack's chapter
    id, to know whether it is the game's first pack or a later one."""
    people = src.people() + [p for p in new_people if p not in src.people()]    # the sheet's new people
    vocab, _ = load_schema()
    data = lambda name: load_json(os.path.join(src.content, "data", name), {}) or {}
    ctx = Context(people, src.item_ids(), src.covers(), src.monsters(), maps, flags_registry, src.quest_lengths(), vocab,
                  [b["id"] for b in (books or {}).get("list", [])], data("backdrops.json").get("biomes"))
    shops = data("shops.json")
    ctx.shops = {k for k, v in shops.items() if isinstance(v, dict)} if shops else None
    vistas = data("vistas.json")                                             # card V2VS, 30 Nov
    ctx.vistas = set((vistas.get("vistas") or {}).keys()) if vistas else None
    ctx.quests = set(src.quests)
    ctx.sounds, ctx.loops, ctx.overlays = set(src.sounds), set(src.loops), set(src.overlays)
    ctx.tunes = set(src.tunes)
    ctx.later = bool(src.place_of(chapter)) if chapter is not None else False
    ctx.hero = src.hero["id"]
    return ctx


def emit(c, sh, chapter, src, maps, flags_registry, script, root=ROOT):
    """The pack, the chapter's new items (A5), and the report's parts: {errors, warnings, gaps, fit, ...}."""
    em = Emitter(c, sh, chapter, src, maps, flags_registry, root)
    pack, items = em.emit()
    books = em.books_file()
    ctx = context_for(src, maps, flags_registry, books, getattr(c, "new_people", {}), chapter)
    v_err, v_warn = validate(pack, ctx, items)
    q_err = quote_check(pack, items, script, [t for _, t in em.new], books)
    return pack, items, {
        "errors": em.errors + v_err + q_err + page_limit_check(pack),
        "warnings": em.warnings + v_warn,
        "fit": em.fit + fit_check(pack, src, c.k),
        "gaps": em.gaps, "became": em.scenes_done, "new": em.new,
        "strings": len(player_strings(pack, items, books)), "maps": maps, "books": books}


def report(chapter, pack, items, res, compiler, vocab_src, root=ROOT):
    L = [f"# Engine emit of chapter {chapter}", "",
         f"- Sheet: `story/sheets/{chapter}.json` (sheet {compiler.sh.get('sheet')}); script: `{compiler.sh['script']}`",
         f"- Game folder (the cast, items, monsters, covers; the packs listed): `{compiler.src.content}`; quests: "
         f"`story/quests.json` ({len(compiler.src.quests)} declared)",
         f"- Schema (what the engine understands): `{vocab_src}`",
         f"- Map exports: " + "; ".join(f"{k}: {v['source']}" for k, v in sorted(res["maps"].items())),
         f"- Outputs: `{chapter}.json` (the pack, A4), `items.{chapter}.json` (the chapter's new items, A5)"
         + (f", `{os.path.relpath(res['books_path'], root)}` (the books, {len(res['books']['list'])})"
            if res.get("books_path") else ""), ""]
    ok = not res["errors"]
    counts = {k: len(v) for k, v in pack.items() if isinstance(v, (list, dict)) and k not in ("from",)}
    nb = len((res.get("books") or {}).get("list") or [])
    L.append(f"**Result: {'emitted' if ok else 'FAILED'}.** " + ", ".join(f"{k} {n}" for k, n in counts.items())
             + (f"; books {nb}, chapters {sum(len(b['chapters']) for b in res['books']['list'])}" if nb else "")
             + f"; {res['strings']} player strings, every one a quote (of the script or "
             + (", ".join(getattr(compiler.script, "sources", [])) or "no other text") + ") or declared new.")

    def section(title, lines):
        L.extend(["", f"## {title}", ""])
        L.extend(lines if lines else ["(none)"])

    section("Errors", [f"- {e}" for e in res["errors"]])
    section("What each scene became", [f"- **Scene {s}**: " + "; ".join(dict.fromkeys(w)) for s, w in
                                       sorted(res["became"].items(), key=lambda x: (x[0] is None, x[0] or 0))])
    section("Notes (the sheet's `notes`: what its setup assumes, and what the pack cannot carry yet)",
            [f"- {a}" for a in compiler.sh.get("notes") or []])
    section("Kept saves (the lost-id check)", [f"- {x}" for x in res.get("saves") or []])
    section("Gaps", [f"- {g}" for g in res["gaps"]])
    section("Warnings", [f"- {w}" for w in res["warnings"]])
    section("By the old game's box (warnings only: the engine's box is wider; design compiler-any-game, RD4)",
            [f"- {w}" for w in res.get("fit") or []])
    section("New text (for the author)", [f"- {p}: \"{t}\"" for p, t in res["new"]])
    return "\n".join(L) + "\n"
