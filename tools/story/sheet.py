"""The story sheet (design: "The sheet", D1): one JSON file per chapter, story/sheets/<chapter>.json, split by scene.

A string value in a sheet is one of two classes (D2):
  "text"                       a quote: a substring of the chapter's quotable text (any scene)
  {"new": "text", "from": "x"} text the agent writes that the script does not give; listed for the author. The optional
                               "from" is the script text it renders (the journal's "I found the draught." from *the
                               draught.*), and counts for coverage.
A page may be {"text": <string value>}: narration (a box with no name). In quests.<id>.set and steps.<n>, null removes
the field (it becomes DELETE, and the emitter leaves the field out).

Versions 2 and 3 are read (design compiler-any-game, "The sheet, version 3"). Two older forms are errors in both, because
only an old build of the game could answer them: {"kept": true} (write the string) and a scene quest's key "new" (declare
the quest in story/quests.json).

The scenes a sheet covers are the "scene" numbers of its "scenes"; coverage checks only those.

Sheet 3 adds two top-level keys: "staging", the setup (what the scenes' prose means for the engine; validate_staging holds it
to the key table), and "notes", a list of strings for the report.

The game's quest declarations, <root>/story/quests.json, are checked here too (validate_quests).
"""
import re
import json

SHEET_VERSIONS = (2, 3)
DELETE = object()      # a sheet null: leave the field out. Compared by identity, so there is exactly this one object

TOP = {"sheet", "chapter", "script", "scenes", "note", "quotable", "books", "staging", "notes"}
TOP_3 = {"staging", "notes"}       # sheet 3: the setup, and the notes the report lists
# "quotable": further texts a quote may come from (story/BOOKS.md), searched after the script; never covered.
# "books": the books the bookshelf opens (data/books.json): {"ask", "back", "mark", "list": [{"id", "title", "note",
# "chapters": [{"title", "text"}]}]}, every string a quote (of a quotable text) like the rest of the sheet. A chapter may give
# "paras" (its paragraphs, a list) in place of "text", and "pic": the slug of its picture (cinderking/dev/book-pics/<slug>.png; card V2BR).
BOOKS = {"ask", "back", "mark", "list"}
BOOK = {"id", "title", "note", "chapters", "draft"}
CHAPTER = {"title", "text", "paras", "pic"}
SCENE = {"scene", "title", "people", "quests", "gives_quest", "things", "items", "journal", "gates", "locks", "events",
         "defer", "omit", "generated", "note"}
PERSON = {"talks", "lines", "place", "new"}
TALK = {"when", "greet", "replies", "mood", "extend", "before"}
# "wide": why a reply over 29 letters is let through (a warning); "effect": what picking it does once its pages are read
# (set-flag, give, take, heal: Old Hollis's tale); "skip": B leaves at any page of it (a leave reply; card V2PP)
REPLY = {"say", "pages", "when", "mood", "leave", "wide", "effect", "skip"}
LINES = {"when", "lines"}
QUEST = {"set", "steps"}
GATE = {"zone", "until", "exits", "opens"}
DEFER = {"quote", "card", "note"}
OMIT = {"quote", "why"}
GENERATED = {"text", "by"}
# Sections whose words are checked one by one wherever they sit (a thing's pages, an event's text, a lock's line).
WORDS_INSIDE = {"gives_quest", "things", "locks", "events"}


def load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def validate(sh):
    """Schema problems, one line each with the sheet path (empty list = fine)."""
    errs = []

    def keys(obj, allowed, path):
        if not isinstance(obj, dict):
            errs.append(f"{path}: expected an object")
            return False
        for k in obj:
            if k not in allowed:
                errs.append(f"{path}: unknown key \"{k}\" (allowed: {', '.join(sorted(allowed))})")
        return True

    def string_value(v, path, empty_ok=False):
        if isinstance(v, str):
            if not v and not empty_ok:
                errs.append(f"{path}: empty string")
        elif isinstance(v, dict) and "kept" in v:
            errs.append(f"{path}: {{\"kept\": true}} is gone (no old build is read any more): write the string itself, as a "
                        f"quote of the script or of a file the sheet lists under \"quotable\"")
        elif isinstance(v, dict) and "new" in v:
            if set(v) - {"new", "from"} or not isinstance(v["new"], str) or not v["new"]:
                errs.append(f"{path}: a new text is {{\"new\": \"...\"}} with an optional \"from\"")
        else:
            errs.append(f"{path}: expected a quote or {{\"new\": \"...\"}}")

    def pages(v, path):
        if not isinstance(v, list):
            errs.append(f"{path}: expected a list of pages")
            return
        for i, p in enumerate(v):
            if isinstance(p, dict) and "text" in p:
                keys(p, {"text"}, f"{path}[{i}]")
                string_value(p["text"], f"{path}[{i}].text")
            else:
                string_value(p, f"{path}[{i}]")

    if not keys(sh, TOP, "sheet"):
        return errs
    for k in TOP_3:
        if k in sh and sh.get("sheet") == 2:
            errs.append(f"sheet: \"{k}\" is a key of sheet 3; this sheet says \"sheet\": 2")
    if "staging" in sh:
        errs += validate_staging(sh["staging"])
    if "notes" in sh and not (isinstance(sh["notes"], list) and all(isinstance(x, str) and x for x in sh["notes"])):
        errs.append("sheet.notes: expected a list of strings")
    if sh.get("sheet") not in SHEET_VERSIONS:
        errs.append(f"sheet: version {sh.get('sheet')!r}, this compiler reads \"sheet\": 2 or 3")
    for k in ("chapter", "script", "scenes"):
        if k not in sh:
            errs.append(f"sheet: missing \"{k}\"")
    q = sh.get("quotable", [])
    if not (isinstance(q, list) and all(isinstance(x, str) and x for x in q)):
        errs.append("sheet.quotable: expected a list of paths")
    if "books" in sh and keys(sh["books"], BOOKS, "books"):
        bk = sh["books"]
        for k in ("ask", "back", "mark"):
            if k in bk:
                string_value(bk[k], f"books.{k}")
        ids = set()
        if not isinstance(bk.get("list"), list) or not bk["list"]:
            errs.append("books.list: expected a list of books")
        for bi, b in enumerate(bk.get("list") or []):
            PB = f"books.list[{bi}]"
            if not keys(b, BOOK, PB):
                continue
            if not isinstance(b.get("id"), str) or not b["id"] or b["id"] in ids:
                errs.append(f"{PB}: \"id\" missing or twice")
            ids.add(b.get("id"))
            if "draft" in b:
                # design systems-before-ch1, piece 1: the book lives in its draft (tools/story/bookdraft.py reads it)
                if set(b) != {"id", "draft"} or not isinstance(b["draft"], str) or not b["draft"].startswith("story/drafts/BOOK-"):
                    errs.append(f"{PB}: a book with a draft has only \"id\" and \"draft\" (story/drafts/BOOK-<n>-<name>.md)")
                continue
            for k in ("title", "note"):
                if k in b:
                    string_value(b[k], f"{PB}.{k}")
                elif k == "title":
                    errs.append(f"{PB}: missing \"title\"")
            if not isinstance(b.get("chapters"), list) or not b["chapters"]:
                errs.append(f"{PB}.chapters: expected a list of chapters")
            for ci, ch in enumerate(b.get("chapters") or []):
                PC = f"{PB}.chapters[{ci}]"
                if keys(ch, CHAPTER, PC):
                    if "title" not in ch:
                        errs.append(f"{PC}: missing \"title\"")
                    else:
                        string_value(ch["title"], f"{PC}.title")
                    if ("text" in ch) == ("paras" in ch):
                        errs.append(f"{PC}: needs \"text\" or \"paras\", not both")
                    elif "text" in ch:
                        string_value(ch["text"], f"{PC}.text")
                    elif not isinstance(ch["paras"], list) or not ch["paras"]:
                        errs.append(f"{PC}.paras: expected a list of paragraphs")
                    else:
                        for k, x in enumerate(ch["paras"]):
                            string_value(x, f"{PC}.paras[{k}]")
                    if "pic" in ch and not (isinstance(ch["pic"], str) and re.fullmatch(r"[a-z0-9-]+", ch["pic"])):
                        errs.append(f"{PC}.pic: expected a picture slug (letters, digits and -)")
    seen = set()
    for si, sc in enumerate(sh.get("scenes") or []):
        P = f"scenes[{si}]"
        if not keys(sc, SCENE, P):
            continue
        if not isinstance(sc.get("scene"), int):
            errs.append(f"{P}: \"scene\" must be the scene number")
        elif sc["scene"] in seen:
            errs.append(f"{P}: scene {sc['scene']} twice")
        seen.add(sc.get("scene"))
        for pid, person in (sc.get("people") or {}).items():
            PP = f"{P}.people.{pid}"
            if not keys(person, PERSON, PP):
                continue
            for ti, t in enumerate(person.get("talks") or []):
                PT = f"{PP}.talks[{ti}]"
                if not keys(t, TALK, PT):
                    continue
                if "extend" in t:
                    e = t["extend"]
                    if not (isinstance(e, dict) and set(e) == {"scene", "talk"}):
                        errs.append(f"{PT}.extend: expected {{\"scene\": n, \"talk\": i}}")
                    if "greet" in t or "when" in t:
                        errs.append(f"{PT}: an extend adds replies only (no greet, no when)")
                else:
                    if "greet" not in t:
                        errs.append(f"{PT}: missing \"greet\"")
                    else:
                        pages(t["greet"], f"{PT}.greet")
                if "before" in t:
                    string_value(t["before"], f"{PT}.before")
                for ri, r in enumerate(t.get("replies") or []):
                    PR = f"{PT}.replies[{ri}]"
                    if not keys(r, REPLY, PR):
                        continue
                    if "say" not in r or "pages" not in r:
                        errs.append(f"{PR}: a reply needs \"say\" and \"pages\"")
                        continue
                    string_value(r["say"], PR)
                    pages(r["pages"], f"{PR}.pages")
            for li, entry in enumerate(person.get("lines") or []):
                PL = f"{PP}.lines[{li}]"
                if keys(entry, LINES, PL):
                    if not isinstance(entry.get("lines"), list):
                        errs.append(f"{PL}: missing \"lines\"")
                    else:
                        for k, s in enumerate(entry["lines"]):
                            string_value(s, f"{PL}.lines[{k}]")
        for qid, q in (sc.get("quests") or {}).items():
            PQ = f"{P}.quests.{qid}"
            if isinstance(q, dict) and "new" in q:
                errs.append(f"{PQ}.new: a scene no longer makes a quest: declare \"{qid}\" in story/quests.json (name, kind, "
                            f"chapter, pack) and leave \"new\" out")
                q = {k: v for k, v in q.items() if k != "new"}
            if not keys(q, QUEST, PQ):
                continue
            for field, v in (q.get("set") or {}).items():
                if v is not None and field_is_text(field):
                    string_value(v, f"{PQ}.set.{field}")
            for n, st in (q.get("steps") or {}).items():
                if not str(n).isdigit():
                    errs.append(f"{PQ}.steps: \"{n}\" is not a step number")
                for field, v in (st or {}).items():
                    if v is None or not field_is_text(field):
                        continue
                    if field == "pages":
                        pages(v, f"{PQ}.steps.{n}.pages")
                    else:
                        string_value(v, f"{PQ}.steps.{n}.{field}")
        for iid, it in (sc.get("items") or {}).items():
            for field, v in (it or {}).items():
                if field_is_text(field):
                    string_value(v, f"{P}.items.{iid}.{field}")
        for qid, pagesmap in (sc.get("journal") or {}).items():
            for key, v in (pagesmap or {}).items():
                a, _, b = str(key).partition('-')
                if not a.isdigit() or (b and not b.isdigit()):
                    errs.append(f"{P}.journal.{qid}: \"{key}\" is not a stage or a range a-b")
                string_value(v, f"{P}.journal.{qid}.{key}", empty_ok=True)
        for gi, g in enumerate(sc.get("gates") or []):
            if keys(g, GATE, f"{P}.gates[{gi}]"):
                for side, v in (g.get("exits") or {}).items():
                    string_value(v, f"{P}.gates[{gi}].exits.{side}")
        for name, allowed, need in (("defer", DEFER, ("quote", "card")), ("omit", OMIT, ("quote", "why")),
                                    ("generated", GENERATED, ("text",))):
            for i, d in enumerate(sc.get(name) or []):
                if keys(d, allowed, f"{P}.{name}[{i}]"):
                    for k in need:
                        if not d.get(k):
                            errs.append(f"{P}.{name}[{i}]: missing \"{k}\"")
    return errs


# Fields whose values are words the player reads (checked as quote / kept / new); the rest are ids and data.
TEXT_FIELDS = {"greet", "say", "pages", "lines", "before", "found_all", "wait", "log", "name", "received", "journal",
               "desc", "use_note", "used_note", "read", "summary", "title", "line", "opens", "text"}


def field_is_text(field):
    return field in TEXT_FIELDS


def scenes_of(sh):
    """The scene numbers the sheet covers (coverage checks only these)."""
    return [sc["scene"] for sc in sh.get("scenes") or []]


# --- the setup (design compiler-any-game, "The setup (`staging`)") ---------------------------------------------------------

# the key table: a key's type, or for a draft key the fields it may have beside "file"
STAGING_KEYS = {
    "title": "text", "start": list, "maps": dict, "places": list, "gates": dict, "spans": dict, "events": dict, "not_data": dict,
    "triggers": list, "scenes": dict, "patches": list, "lights": list, "sounds": list, "doors": dict, "items": dict,
    "signs": {"at"}, "scenery": {"at", "open"}, "looks": {"at"}, "library": {"at", "shelves", "pictures"}, "shrine": {"at", "candles"},
    "cellar": {"map", "while", "backdrop", "id_prefix"},
    "containers": set(), "follow-ups": set(), "observations": set(), "voice": set(), "spoken": set(), "talks": set(), "tips": set(),
    "keepsakes": {"map"}, "prompts": set(),     # things that ask before they act (story/drafts/THING-PROMPTS.md, 2 Dec)
    "thoughts": None,           # {"mood", "roads", "lines"}: not a draft; the hero's voice (who the hero is, the game folder says)
}
THOUGHTS = {"mood", "roads", "lines"}
REF = ({"scene", "event"}, {"field", "lo", "hi", "who"})


def validate_staging(st, path="staging"):
    """Problems of a sheet's setup against the key table, one line each: an unknown key; a key of the wrong type; a draft key
    without its "file"; a `ref` or a `quest-of` without the fields it has. A "//" string is a note and is allowed in any
    object of the setup."""
    errs = []
    if not isinstance(st, dict):
        return [f"{path}: expected an object"]
    for k, v in st.items():
        P = f"{path}.{k}"
        if k == "//":
            continue
        if k == "cellar" and isinstance(v, list):      # a drafts file per map (Chapter 1, 5 Dec): each checked as one cellar
            for i, one in enumerate(v):
                errs += [e.replace(f"{path}.cellar", f"{path}.cellar[{i}]", 1) for e in validate_staging({"cellar": one}, path)]
            continue
        if k not in STAGING_KEYS:
            errs.append(f"{path}: unknown key \"{k}\" (the setup's keys: {', '.join(STAGING_KEYS)})")
            continue
        want = STAGING_KEYS[k]
        if want == "text":
            if not _text(v):
                errs.append(f"{P}: expected a quote or {{\"new\": \"...\"}}")
        elif want in (list, dict):
            if not isinstance(v, want):
                errs.append(f"{P}: expected {'a list' if want is list else 'an object'}")
        elif want is None:
            if not isinstance(v, dict) or set(v) - THOUGHTS - {"//"}:
                errs.append(f"{P}: expected {{{', '.join(sorted(THOUGHTS))}}}")
        else:
            if not isinstance(v, dict) or not isinstance(v.get("file"), str) or not v["file"]:
                errs.append(f"{P}: a draft key needs \"file\": the draft's path under the game sources")
                continue
            for x in v:
                if x not in want | {"file", "//"}:
                    errs.append(f"{P}: unknown key \"{x}\" (allowed: {', '.join(sorted(want | {'file'}))})")
            if v["file"].startswith(("/", "~")) or ".." in v["file"].split("/"):
                errs.append(f"{P}.file: \"{v['file']}\" is outside the game sources")
            if "at" in want and "at" in v and not (isinstance(v["at"], dict) and all(isinstance(a, str) for a in v["at"].values())):
                errs.append(f"{P}.at: expected {{<thing id>: \"map#spot\"}}")

    def walk(v, P):
        if isinstance(v, dict):
            if "ref" in v or "quest-of" in v:
                body = {k: x for k, x in v.items() if k != "//"}
                if set(body) == {"ref"}:
                    r, (need, opt) = body["ref"], REF
                    ok = isinstance(r, dict) and need <= set(r) and not set(r) - need - opt
                    ok = ok and isinstance(r["scene"], int) and isinstance(r["event"], str) and \
                        all(isinstance(r[k], int) for k in ("lo", "hi") if k in r) and \
                        all(isinstance(r[k], str) for k in ("field", "who") if k in r)
                    if not ok:
                        errs.append(f"{P}.ref: expected {{\"scene\": number, \"event\": name}} and optionally field, lo, hi, who")
                    return
                if set(body) == {"quest-of"}:
                    if not isinstance(body["quest-of"], int) or isinstance(body["quest-of"], bool):
                        errs.append(f"{P}.quest-of: expected a scene number")
                    return
                errs.append(f"{P}: a `ref` or a `quest-of` stands alone in its object")
                return
            for k, x in v.items():
                if k != "//":
                    walk(x, f"{P}.{k}")
                elif not isinstance(x, str):
                    errs.append(f"{P}: a \"//\" note is a string")
        elif isinstance(v, list):
            for i, x in enumerate(v):
                walk(x, f"{P}[{i}]")
    walk(st, path)
    return errs


# --- the quest declarations (design compiler-any-game, "The quest declarations") ---------------------------------------

QUESTS_TOP = {"quests", "note", "list"}
QUEST_DECL = {"name", "kind", "chapter", "pack", "giver", "reward", "pays_gold", "from", "steps"}
STEP_TYPES = {"talk": {"npc"}, "fetch": {"find"}, "defeat": {"monster", "as", "fight"}, "open": set()}
STEP_NEEDS = {"talk": ("npc",), "defeat": ("monster",)}
# a fetch step's thing and a defeat step's thing: (needed, optional)
FIND = ({"id", "at", "sprite"}, set())
FIGHT = ({"id", "at"}, {"monster", "backdrop", "sprite", "search", "boss", "pack"})


def _id(v):
    return isinstance(v, str) and re.fullmatch(r"[a-z0-9][a-z0-9-]*", v) is not None


def _text(v):
    """A piece of player text in a declaration: a quote, or {"new": "..."}."""
    return (isinstance(v, str) and bool(v)) or (isinstance(v, dict) and set(v) <= {"new", "from"} and isinstance(v.get("new"), str)
                                                 and bool(v["new"]))


def validate_quests(decl, packs, path="story/quests.json"):
    """Problems of a game's quest declarations, one line each (empty list = fine). decl: the file as read, or None when the
    game has none; packs: the chapter ids data/game.json lists."""
    if decl is None:
        return []
    errs = []
    if not isinstance(decl, dict) or decl.get("quests") != 1 or not isinstance(decl.get("list"), dict):
        return [f"{path}: expected {{\"quests\": 1, \"list\": {{<quest id>: ...}}}}"]
    for k in decl:
        if k not in QUESTS_TOP:
            errs.append(f"{path}: unknown key \"{k}\" (allowed: {', '.join(sorted(QUESTS_TOP))})")
    for qid, q in decl["list"].items():
        P = f"{path}: {qid}"
        if not _id(qid):
            errs.append(f"{P}: a quest id is letters, digits and -")
        if not isinstance(q, dict):
            errs.append(f"{P}: expected an object")
            continue
        for k in q:
            if k not in QUEST_DECL:
                errs.append(f"{P}: unknown key \"{k}\" (allowed: {', '.join(sorted(QUEST_DECL))})")
        if "from" in q:
            # the name and the giver are the draft's (D24): written in one place only
            if not isinstance(q["from"], str) or not q["from"] or q["from"].startswith(("/", "~")) or ".." in q["from"].split("/"):
                errs.append(f"{P}.from: expected the path of a draft under the game sources (story/drafts/<FILE>.md)")
            for k in ("name", "giver"):
                if k in q:
                    errs.append(f"{P}.{k}: a quest with \"from\" takes its {k} from that draft's `## quest {qid}` section; "
                                f"leave \"{k}\" out here")
        else:
            if "name" not in q:
                errs.append(f"{P}: missing \"name\" (a quote, or {{\"new\": \"...\"}}); or \"from\": the draft that names it")
            elif not _text(q["name"]):
                errs.append(f"{P}.name: expected a quote or {{\"new\": \"...\"}}")
            if "giver" in q and not _id(q["giver"]):
                errs.append(f"{P}.giver: expected a person id")
        if q.get("kind") not in ("main", "side"):
            errs.append(f"{P}.kind: {q.get('kind')!r}; a quest's kind is \"main\" or \"side\"")
        ch = q.get("chapter")
        if not ((isinstance(ch, str) and ch) or (isinstance(ch, int) and not isinstance(ch, bool) and ch >= 0)):
            errs.append(f"{P}.chapter: expected a string or a whole number (the label the pack carries: \"P\", 1)")
        if "pack" not in q:
            errs.append(f"{P}: missing \"pack\" (the chapter whose pack holds this quest's record)")
        elif q["pack"] not in packs:
            errs.append(f"{P}.pack: \"{q['pack']}\" is not a chapter listed in `packs` of data/game.json "
                        f"(listed: {', '.join(packs) or 'none'})")
        if "pays_gold" in q and not isinstance(q["pays_gold"], bool):
            errs.append(f"{P}.pays_gold: true or false")
        if "reward" in q:
            r = q["reward"]
            if not isinstance(r, dict) or set(r) - {"xp", "gold"} or not all(isinstance(v, int) and not isinstance(v, bool) and v >= 0
                                                                           for v in r.values()):
                errs.append(f"{P}.reward: expected {{\"xp\": number, \"gold\": number}}")
        if "steps" in q:
            if not isinstance(q["steps"], list) or not q["steps"]:
                errs.append(f"{P}.steps: expected a list of steps")
                continue
            for n, st in enumerate(q["steps"]):
                PS = f"{P}.steps[{n}]"
                if not isinstance(st, dict) or st.get("type") not in STEP_TYPES:
                    errs.append(f"{PS}: a step needs \"type\": {', '.join(STEP_TYPES)}")
                    continue
                for k in st:
                    if k != "type" and k not in STEP_TYPES[st["type"]]:
                        errs.append(f"{PS}: a {st['type']} step has no \"{k}\" (allowed: {', '.join(sorted(STEP_TYPES[st['type']])) or 'nothing'})")
                for k in STEP_NEEDS.get(st["type"], ()):
                    if not _id(st.get(k)):
                        errs.append(f"{PS}: a {st['type']} step needs \"{k}\" (an id)")
                if "as" in st and not _text(st["as"]):
                    errs.append(f"{PS}.as: expected a quote or {{\"new\": \"...\"}}")
                for k, (need, opt) in (("find", FIND), ("fight", FIGHT)):
                    if k in st:
                        f = st[k]
                        # a find's `at` may be a list of spots (one picked at random each game; the author, 18 Dec)
                        many = k == "find" and isinstance(f, dict) and isinstance(f.get("at"), list)
                        ok = lambda v: isinstance(v, str) and v
                        if not isinstance(f, dict) or not need <= set(f) or set(f) - need - opt or not all(
                                (all(ok(a) for a in v) and len(v) >= 2 and len(set(v)) == len(v)) if (many and n_ == "at") else ok(v)
                                for n_, v in f.items()):
                            errs.append(f"{PS}.{k}: expected {{{', '.join(sorted(need))}}}"
                                        + (f" and optionally {', '.join(sorted(opt))}" if opt else "") + ", each a string"
                                        + (" (a find's at: a string, or a list of two or more different spots)" if k == "find" else ""))
                        else:
                            for a in (f["at"] if many else [f["at"]]):
                                if not re.fullmatch(r"[a-z0-9-]+#[a-z0-9-]+", a):
                                    errs.append(f"{PS}.{k}.at: \"{a}\" is not a place map#spot")
    return errs
