"""The story sheet (design: "The sheet", D1): one JSON file per chapter, story/sheets/<chapter>.json, split by scene.

A string value in a sheet is one of three classes (D2):
  "text"                       a quote: a substring of the chapter's quotable text (any scene)
  {"kept": true}               the build's own value at that place, left as it is
  {"new": "text", "from": "x"} text the agent writes that the script does not give; listed for the author. The optional
                               "from" is the script text it renders (the journal's "I found the draught." from *the
                               draught.*), and counts for coverage.
A page may be {"text": <string value>}: narration (a box with no name). In quests.<id>.set and steps.<n>, null removes
the field from the build (CK-148 removes the old "wait").

The scenes a sheet covers are the "scene" numbers of its "scenes"; coverage checks only those.
"""
import re
import json

SHEET_VERSION = 2

TOP = {"sheet", "chapter", "script", "scenes", "note", "quotable", "books"}
# "quotable": further texts a quote may come from (story/BOOKS.md), searched after the script; never covered.
# "books": the books the bookshelf opens (data/books.json): {"ask", "back", "mark", "list": [{"id", "title", "note",
# "chapters": [{"title", "text"}]}]}, every string a quote (of a quotable text) like the rest of the sheet. A chapter may give
# "paras" (its paragraphs, a list) in place of "text", and "pic": the slug of its picture (game-v2/dev/book-pics/<slug>.png; card V2BR).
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
QUEST = {"set", "steps", "new"}
GATE = {"zone", "until", "exits", "opens"}
DEFER = {"quote", "card", "note"}
OMIT = {"quote", "why"}
GENERATED = {"text", "by"}
# Sections the design names that today's emitter cannot write into the build: listed as needs code (D6).
CODE_ONLY = {"gives_quest", "things", "locks", "events"}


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
        elif isinstance(v, dict) and set(v) == {"kept"}:
            if v["kept"] is not True:
                errs.append(f"{path}: kept must be true")
        elif isinstance(v, dict) and "new" in v:
            if set(v) - {"new", "from"} or not isinstance(v["new"], str) or not v["new"]:
                errs.append(f"{path}: a new text is {{\"new\": \"...\"}} with an optional \"from\"")
        else:
            errs.append(f"{path}: expected a quote, {{\"kept\": true}} or {{\"new\": \"...\"}}")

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
    if sh.get("sheet") != SHEET_VERSION:
        errs.append(f"sheet: version {sh.get('sheet')!r}, this compiler reads \"sheet\": {SHEET_VERSION}")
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
