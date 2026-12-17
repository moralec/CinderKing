#!/usr/bin/env python3
"""The story compiler: an approved script in, a chapter's story pack out.

    python3 tools/story/compile.py <chapter> --out <dir> --content <game folder>
            [--root <game sources>] [--maps <folder>]... [--saves <folder>] [--sheet <file>]

    python3 tools/story/compile.py P --content cinderking --out <dir>

Reads <root>/story/sheets/<chapter>.json (the sheet, written from the approved script) and checks it: every string a quote
of the script (or of a file the sheet lists under "quotable") or declared new (D2), every line of the scenes the sheet
covers placed, conditions (D3), ids. It orders and merges talks across scenes (D4). The emitter (emit_engine.py) then
writes into --out the whole story pack <chapter>.json, items.<chapter>.json (the chapter's new items) and
emit-engine-report.md; storytree.py adds story-tree-<chapter>.html.

Everything comes from two folders (designs docs/designs/script-compiler/DESIGN.md and
docs/designs/compiler-any-game/design.md): the game sources (--root: story/, with the quest declarations
story/quests.json and the kept saves tests/saves/) and the game folder (--content: data/ and assets/; sources.py asks it
who is in the cast, which items, monsters and covers there are, and which packs the game lists). No folder outside them
is opened. The old emitter, which wrote line edits into an old build of the game, is retired: it lives on the branch
`prologue-frozen`.

Exit 0: the pack is written. Exit 1: errors or holds (the report says which).
"""
import argparse
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import bookdraft    # noqa: E402
import conds        # noqa: E402
import fit          # noqa: E402
import quote        # noqa: E402
import sheet        # noqa: E402
import sources      # noqa: E402
from sheet import DELETE  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(HERE))
OLD_BOX = "by the old game's box"     # the fit model is the old game's (fit.py): its verdicts are warnings, never errors (RD4)


def load_json(path, default=None):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except FileNotFoundError:
        return default


class Compiler:
    def __init__(self, sh, script, titles, flags, src):
        self.sh, self.script, self.src = sh, script, src       # src: sources.Sources (the game folder, the declared quests)
        self.titles = titles
        self.flags = dict(flags)                 # name -> {"set_by": ..., "what": ...}
        self.errors, self.holds, self.warnings, self.notes = [], [], [], []
        self.fit = []                            # the old fit model's verdicts: warnings in their own part of the report
        self.quotes, self.new = [], []
        self.placed = []                         # every script text the sheet places (quotes, generated, defer, omit)
        self.defers, self.omits, self.generated = [], [], []
        self.conds = []                          # (path, cond)
        self.unplaced = []
        self.declared = {}                       # the texts of this pack's declared quests: {quest: {"name", "as": {step: text}}}
        self.k = dict(fit.DEFAULTS)
        self.moods = list(src.moods)             # every mood the cast has a face for (data/cast.json)

    # --- strings (D2) -------------------------------------------------------------------------------------------

    # the words inside things, events, locks and gives_quest are the player's words too: each is checked as a quote (or new)
    # and counts as placed (27 Nov, Scenes 4-7)
    CODE_TEXT = {"pages", "text", "line", "say", "lines", "ask", "read"}

    def code_text(self, v, path, key=None):
        if isinstance(v, dict):
            if "new" in v:
                if key in self.CODE_TEXT: self.text(v, path)
                return
            for k, x in v.items(): self.code_text(x, f"{path}.{k}", k)
        elif isinstance(v, list):
            for i, x in enumerate(v): self.code_text(x, f"{path}[{i}]", key)
        elif isinstance(v, str) and key in self.CODE_TEXT and v:
            self.text(v, path)

    def text(self, v, path, empty_ok=False, place=True):
        """Resolve one string value of the sheet: a quote or {"new": ...}. place=False: the quote is checked and not counted as
        placing a line of the script (a declared quest's name)."""
        if isinstance(v, str):
            if v == "" and empty_ok:
                return ""
            status, where = self.script.find(v)
            if status == "quote":
                self.quotes.append((path, v, where))
                if place:
                    self.placed.append(v)
            elif status == "hold":
                self.holds.append(f'{path}: "{v}" quotes undecided text ([[OPEN: ...]] in Scene {where}); '
                                  f'the author must decide it first')
            else:
                close, sc = self.script.closest(v)
                self.errors.append(f'{path}: "{v}" is not in the script' +
                                   ''.join(f' or {src}' for src in getattr(self.script, "sources", [])) +
                                   (f' (closest: "{close}", Scene {sc})' if close else ''))
            return v
        if isinstance(v, dict) and "new" in v:
            self.new.append((path, v["new"], v.get("from")))
            if v.get("from"):
                self.text(v["from"], path + ".from")
            return v["new"]
        self.errors.append(f"{path}: not a string value")
        return ""

    def page(self, p, path):
        if isinstance(p, dict) and "text" in p:
            return {"text": self.text(p["text"], path + ".text")}
        return self.text(p, path)

    def said(self, p, path):
        """A page a person says (a greet or a reply's pages): a plain line, never a {"text"} page. A {"text"} page has no speaker,
        so the engine draws it in the dark game-message box, the narrator look dropped on 29 Nov (the author, 17 Dec: Old Hollis's
        "Sit and listen?" came up black)."""
        if isinstance(p, dict) and "text" in p:
            self.errors.append(f'{path}: a {{"text"}} page in a person\'s talk shows in the dark game-message box; '
                               f'write it as their own line: "{p["text"]}"')
            return self.text(p["text"], path + ".text")
        return self.text(p, path)

    def cond(self, c, path):
        self.conds.append((path, c))
        return c

    # --- the sheet -> the chapter model ---------------------------------------------------------------------------

    def run(self):
        sh, b = self.sh, self.src
        self.scenes = sheet.scenes_of(sh)
        missing = [s for s in self.scenes if s not in self.script.scenes]
        for s in missing:
            self.errors.append(f"sheet: Scene {s} is not in the script")
        # flags set by the sheet's own events
        for sc in sh["scenes"]:
            for ev in sc.get("events") or []:
                if isinstance(ev, dict) and ev.get("set-flag"):
                    self.flags.setdefault(ev["set-flag"], {"set_by": f"sheet, Scene {sc['scene']}"})
        self.new_people = {}
        for sc in sh["scenes"]:
            for pid, person in (sc.get("people") or {}).items():
                if person.get("new"):
                    self.new_people[pid] = person["new"]
        talks, after, base_lines, extends, gives_checks = {}, {}, {}, [], []
        quests, items, journal, gates = {}, {}, {}, []
        for si, sc in enumerate(sh["scenes"]):
            P, sn = f"scenes[{si}]", sc["scene"]
            for pid, person in (sc.get("people") or {}).items():
                PP = f"{P}.people.{pid}"
                npc = b.npc(pid)
                if npc is None and pid not in self.new_people:
                    self.errors.append(f"{PP}: no person \"{pid}\" in the cast (the game folder's data/cast.json) or the sheet's new people")
                    continue
                for ti, t in enumerate(person.get("talks") or []):
                    PT = f"{PP}.talks[{ti}]"
                    replies = [self.reply(r, f"{PT}.replies[{ri}]") for ri, r in enumerate(t.get("replies") or [])]
                    if "extend" in t:
                        extends.append((pid, t["extend"], replies, t.get("before"), PT, sn))
                        continue
                    e = {"greet": [self.said(p, f"{PT}.greet[{k}]") for k, p in enumerate(t["greet"])], "replies": replies}
                    if t.get("when"):
                        e["when"] = self.cond(t["when"], PT + ".when")
                    if t.get("mood"):
                        e["mood"] = self.mood(t["mood"], PT)
                    talks.setdefault(pid, []).append((sn, ti, e, PT))
                for li, entry in enumerate(person.get("lines") or []):
                    PL = f"{PP}.lines[{li}]"
                    ls = [self.text(s, f"{PL}.lines[{k}]") for k, s in enumerate(entry["lines"])]
                    if entry.get("when"):
                        after.setdefault(pid, []).append((sn, li, {"when": self.cond(entry["when"], PL + ".when"), "lines": ls}, PL))
                    else:
                        if pid in base_lines and base_lines[pid][0] != ls:
                            self.warnings.append(f"{PL}: {pid}'s lines set again (the later scene wins)")
                        base_lines[pid] = (ls, PL)
            for qid, q in (sc.get("quests") or {}).items():
                PQ = f"{P}.quests.{qid}"
                if b.quest(qid) is None:
                    self.errors.append(f"{PQ}: the quest \"{qid}\" is not declared: add it to story/quests.json "
                                       f"(name, kind, chapter, pack)")
                    continue
                qm = quests.setdefault(qid, {"set": [], "steps": {}, "paths": []})
                qm["paths"].append(PQ)
                for field, v in (q.get("set") or {}).items():
                    qm["set"].append((field, self.field(field, v, f"{PQ}.set.{field}")))
                for n, fields in (q.get("steps") or {}).items():
                    n = int(n)
                    lst = qm["steps"].setdefault(n, [])
                    for field, v in fields.items():
                        PS = f"{PQ}.steps.{n}.{field}"
                        lst.append((field, self.field(field, v, PS)))
                        if field in ("gives", "takes") and isinstance(v, list):
                            gives_checks.append((PS, v))
            for qid in (sc.get("gives_quest") or {}):
                if b.quest(qid) is None:
                    self.errors.append(f"{P}.gives_quest.{qid}: the quest \"{qid}\" is not declared: add it to story/quests.json "
                                       f"(name, kind, chapter, pack)")
            for iid, fields in (sc.get("items") or {}).items():
                lst = items.setdefault(iid, [])
                for field, v in fields.items():
                    lst.append((field, self.field(field, v, f"{P}.items.{iid}.{field}")))
            for qid, pmap in (sc.get("journal") or {}).items():
                jm = journal.setdefault(qid, {})
                for key, v in pmap.items():
                    lo, _, hi = str(key).partition('-')
                    for n in range(int(lo), int(hi or lo) + 1):
                        val = self.text(v, f"{P}.journal.{qid}.{key}", empty_ok=True)
                        if n in jm and jm[n] != val:
                            self.errors.append(f"{P}.journal.{qid}.{key}: page {n} given twice, differently")
                        jm[n] = val
            for gi, g in enumerate(sc.get("gates") or []):
                PG = f"{P}.gates[{gi}]"
                ex = {side: self.text(v, f"{PG}.exits.{side}") for side, v in (g.get("exits") or {}).items()}
                gate = {"zone": g["zone"], "until": self.cond(g["until"], PG + ".until"), "exits": ex}
                if g.get("opens"):
                    gate["opens"] = self.text(g["opens"], PG + ".opens")
                gates.append(gate)
            for i, d in enumerate(sc.get("generated") or []):
                self.text(d["text"], f"{P}.generated[{i}]")
                self.generated.append((sn, d["text"], d.get("by")))
            for i, d in enumerate(sc.get("defer") or []):
                self.text(d["quote"], f"{P}.defer[{i}]")
                self.defers.append((sn, d["quote"], d["card"] + (f" ({d['note']})" if d.get("note") else "")))
            for i, d in enumerate(sc.get("omit") or []):
                self.text(d["quote"], f"{P}.omit[{i}]")
                self.omits.append((sn, d["quote"], d["why"]))
            for sec in sorted(sheet.WORDS_INSIDE):
                if sc.get(sec):
                    self.code_text(sc[sec], f"{P}.{sec}")
        # the texts of the quests this chapter's pack holds (story/quests.json): the name, a defeat step's `as`. Another
        # pack's quest is read for its steps only, and no text of it is checked here
        for qid, q in b.quests.items():
            if q.get("pack") != sh.get("chapter"):
                continue
            PD = f"story/quests.json: {qid}"
            d = self.declared.setdefault(qid, {"as": {}})
            if "name" in q:
                d["name"] = self.text(q["name"], PD + ".name", place=False)
            for n, st in enumerate(q.get("steps") or []):
                if "as" in st:
                    d["as"][n] = self.text(st["as"], f"{PD}.steps[{n}].as", place=False)

        # extensions: replies added to an earlier scene's talk (Pella's fourth reply), before its first leave reply
        for pid, ext, replies, before, PT, sn in extends:
            tgt = next((e for (s, ti, e, _) in talks.get(pid, []) if s == ext["scene"] and ti == ext["talk"]), None)
            if tgt is None:
                self.errors.append(f"{PT}.extend: no talk {ext['talk']} of {pid} in Scene {ext['scene']}")
                continue
            if ext["scene"] > sn:
                self.errors.append(f"{PT}.extend: a scene adds to an earlier scene's talk, not a later one")
            say = lambda r: r["say"]
            at = next((i for i, r in enumerate(tgt["replies"]) if (say(r) == before if before else r.get("leave"))), len(tgt["replies"]))
            tgt["replies"][at:at] = replies

        # D4: later scene first, within a scene in sheet order; no "when" last
        def order(entries):
            withc = sorted([x for x in entries if x[2].get("when")], key=lambda x: (-x[0], x[1]))
            return withc + [x for x in entries if not x[2].get("when")]

        people = {}
        seen_order = []                           # people in the order the sheet first names them
        for sc in sh["scenes"]:
            for pid in sc.get("people") or {}:
                if pid not in seen_order and (pid in talks or pid in after or pid in base_lines or pid in self.new_people):
                    seen_order.append(pid)
        for pid in seen_order:
            people[pid] = {"talk": [x[2] for x in order(talks[pid])] if pid in talks else None,
                           "after": [x[2] for x in order(after[pid])] if pid in after else None,
                           "lines": base_lines[pid][0] if pid in base_lines else None,
                           "new": self.new_people.get(pid) if b.npc(pid) is None else None}

        # quests: one ordered list of changes per quest (scene order)
        for PS, ids in gives_checks:             # items a step gives must exist (in the game's items or the sheet)
            for iid in ids:
                if b.item(iid) is None and iid not in items:
                    self.errors.append(f'{PS}: no quest item "{iid}"')
        qmodel = {}
        lengths = b.quest_lengths()
        for qid, qm in quests.items():
            qmodel[qid] = {"set": self.dedupe(qm["set"], qm["paths"][0] + ".set"),
                           "steps": {n: self.dedupe(v, f"{qm['paths'][0]}.steps.{n}") for n, v in qm["steps"].items()}}
        jmodel = {}
        for qid, jm in journal.items():
            n = max(jm) + 1
            holes = [i for i in range(n) if i not in jm]
            if holes:
                self.errors.append(f"journal.{qid}: pages {holes} missing (a range a-b shares one page)")
            want = lengths.get(qid)
            if want is not None and n != want + 1:
                self.errors.append(f"journal.{qid}: {n} pages, the quest has {want} steps (one page per stage, and the last is done)")
            jmodel[qid] = [jm.get(i, "") for i in range(n)]
        self.model = {"people": people, "quests": qmodel, "items": {k: self.dedupe(v, f"items.{k}") for k, v in items.items()},
                      "gates": gates, "journal": jmodel, "books": self.books(sh.get("books"))}

        self.check_conds(lengths)
        self.check_coverage()
        self.check_fit(lengths)

    def books(self, bk):
        """The sheet's books: each {"id", "draft"} read from its draft (bookdraft.py), its strings checked like every game text."""
        if not bk:
            return None
        out = {}
        for k in ("ask", "back", "mark"):
            if k in bk:
                out[k] = self.text(bk[k], f"books.{k}")
        out["list"] = []
        for bi, b in enumerate(bk["list"]):
            PB = f"books.list[{bi}]"
            if "draft" in b:
                # design systems-before-ch1, piece 1: the book's draft is its only source (bookdraft.py has the grammar)
                try:
                    b = bookdraft.read(os.path.join(getattr(self, "root", ROOT), b["draft"]))
                except (OSError, bookdraft.BookDraftError) as e:
                    self.errors.append(f"{PB}: {e}")
                    continue
                PB = f"{PB} ({os.path.basename(bk['list'][bi]['draft'])})"
            book = {"id": b["id"], "title": self.text(b["title"], PB + ".title")}
            if b.get("note"):
                book["note"] = self.text(b["note"], PB + ".note")
            if b.get("after"):
                book["after"] = self.text(b["after"], PB + ".after")
            for ai, v in enumerate(b.get("after_if") or []):
                book.setdefault("after_if", []).append({"if": [self.cond(c, f"{PB}.after_if[{ai}]") for c in v["if"]],
                                                        "text": self.text(v["text"], f"{PB}.after_if[{ai}]")})
            book["chapters"] = []
            for ci, ch in enumerate(b["chapters"]):
                PC = f"{PB}.chapters[{ci}]"
                paras = ch["paras"] if "paras" in ch else [ch["text"]]
                c = {"title": self.text(ch["title"], PC + ".title"),
                     "paras": [self.text(x, PC + ".text" if "text" in ch else f"{PC}.paras[{k}]") for k, x in enumerate(paras)]}
                if "pic" in ch:
                    c["pic"] = ch["pic"]
                book["chapters"].append(c)
            out["list"].append(book)
        return out

    def reply(self, r, PR):
        out = {"say": self.text(r["say"], PR)}
        if r.get("mood"):
            out["mood"] = self.mood(r["mood"], PR)
        if r.get("when"):
            out["when"] = self.cond(r["when"], PR + ".when")
        if r.get("leave"):
            out["leave"] = True
        out["pages"] = [self.said(p, f"{PR}.pages[{k}]") for k, p in enumerate(r["pages"])]
        # what picking it does once its pages are read (Old Hollis's tale sets hollis-tale): the things' effect words
        if r.get("effect"):
            bad = sorted(set(r["effect"]) - {"take", "give", "set-flag", "heal", "event"})
            if bad:
                self.errors.append(f"{PR}.effect: unknown effect {bad} (take, give, set-flag, heal, event)")
            if r["effect"].get("set-flag") and r["effect"]["set-flag"] not in self.flags:
                self.errors.append(f'{PR}.effect.set-flag: "{r["effect"]["set-flag"]}" is not a flag in story/flags.json')
            out["effect"] = dict(r["effect"])
        # B leaves at any page of its pages (the script, Scene 0: Hollis's tale); the effect is then not done
        if r.get("skip"):
            if not r.get("leave"):
                self.errors.append(f"{PR}.skip: only a reply that ends the talk (leave) may be left with B")
            out["skip"] = True
        if not fit.reply_fits(out["say"], self.k):
            room = (248 - fit.REPLY_X) // self.k["CW"]
            # a warning only: the old game's box is narrower than the engine's (RD4); "wide" still says why it was let through
            self.fit.append(f'{PR}: {OLD_BOX} the reply "{out["say"]}" is too long ({len(out["say"])} letters, it holds {room})'
                            + (f' (let through: {r["wide"]})' if r.get("wide") else ''))
        return out

    def mood(self, m, path):
        if m not in self.moods:
            self.errors.append(f'{path}: mood "{m}" (moods: {", ".join(self.moods)})')
        return m

    def field(self, field, v, path):
        if v is None:
            return DELETE
        if field == "variants":
            # a talk step said differently when a condition holds (the author, 17 Dec: Brother Tobin once the three Risen are
            # already beaten): [{when, pages}], each one its own talk, asked before the step's own pages, doing the same
            if not isinstance(v, list) or not all(isinstance(x, dict) and x.get("when") and isinstance(x.get("pages"), list) for x in v):
                self.errors.append(f"{path}: expected a list of {{when, pages}}")
                return v
            return [{"when": self.cond(x["when"], f"{path}[{k}].when"),
                     "pages": [self.said(q, f"{path}[{k}].pages[{j}]") for j, q in enumerate(x["pages"])]} for k, x in enumerate(v)]
        if not sheet.field_is_text(field):
            return v
        if field == "pages":
            return [self.page(p, f"{path}[{k}]") for k, p in enumerate(v)]
        if isinstance(v, list):
            return [self.text(s, f"{path}[{k}]") for k, s in enumerate(v)]
        return self.text(v, path)

    def dedupe(self, changes, path):
        """Changes from several scenes: one per key, in first-seen order; a key changed twice differently is an error."""
        out, seen = [], {}
        for k, v in changes:
            if k in seen:
                if seen[k] != v:
                    self.errors.append(f"{path}.{k}: set twice, differently")
                continue
            seen[k] = v
            out.append((k, v))
        return out

    # --- checks ------------------------------------------------------------------------------------------------

    def check_conds(self, lengths):
        for path, c in self.conds:
            for e in conds.check(c, lengths, set(self.flags)):
                self.errors.append(f"{path}: {e}")

    def check_coverage(self):
        speakers = self.src.speakers()
        for p in self.new_people.values():
            speakers |= {p.get("name"), p.get("short")} - {None}
        placed = self.placed + [g[1] for g in self.generated] + [d[1] for d in self.defers] + [o[1] for o in self.omits]
        for sp in self.script.spans(set(self.scenes), speakers, self.titles):
            left = quote.uncovered(sp.text, placed)
            if left:
                who = f" ({sp.speaker})" if sp.speaker else ""
                self.unplaced.append(sp)
                self.errors.append(f'Scene {sp.scene}, script line {sp.line}: unplaced {sp.kind}{who} "{sp.text}" '
                                   f'(not placed: {" / ".join(repr(x) for x in left)})')

    def check_fit(self, lengths):
        """The old game's talk box, modelled in fit.py: a page that is too tall, or that fits only without the face, is a
        warning worded "by the old game's box" (RD4), never an error: the engine's own box is wider."""
        b, k = self.src, self.k

        def check(said, name, face, replies, path):
            verdict, m = fit.fit(said, name, face, replies, "v2", k)
            if verdict == "face-dropped":
                self.fit.append(f'{path}: {OLD_BOX} it fits only without the face: "{said}"')
            elif verdict == "fail":
                split = fit.suggest_split(said, name, face, replies, k)
                self.fit.append(f'{path}: {OLD_BOX} it is too tall even without the face ({len(m["rows"])} rows, '
                                f'{replies} replies): "{said}"' + (f'; split: {split}' if split else ''))

        def pages(pp, npc, replies_last, path):
            name = (npc.get("short") or npc.get("name")) if npc else None
            face = bool(npc) and (npc["id"] in b.portraits or bool(npc.get("face")))   # a new person with a portrait: "face": true
            for i, p in enumerate(pp):
                last = i == len(pp) - 1
                if isinstance(p, dict):
                    check(p["text"], None, False, replies_last if last else 0, f"{path}[{i}]")
                else:
                    check(p, name, face, replies_last if last else 0, f"{path}[{i}]")

        for pid, ch in self.model["people"].items():
            npc = b.npc(pid) or dict(self.new_people.get(pid, {}), id=pid)
            for ti, e in enumerate(ch["talk"] or []):
                PT = f"people.{pid}.talk[{ti}]({e.get('when') or 'no when'})"
                n = conds.most_at_once([r.get("when") for r in e["replies"]], lengths, e.get("when"))
                pages(e["greet"], npc, n, f"{PT}.greet")
                for ri, r in enumerate(e["replies"]):
                    pages(r["pages"], npc, 0 if r.get("leave") else n, f"{PT}.replies[{ri}]({r['say']}).pages")
            for e in ch["after"] or []:
                pages(e["lines"], npc, 0, f"people.{pid}.after({e['when']})")
            if ch["lines"]:
                pages(ch["lines"], npc, 0, f"people.{pid}.lines")
        for qid, qm in self.model["quests"].items():
            bq = b.quest(qid)
            for n, fields in qm["steps"].items():
                step = dict(bq["steps"][n]) if bq and n < len(bq.get("steps") or []) else {}
                step.update({f: v for f, v in fields if v is not DELETE})
                npc = b.npc(step.get("npc")) if step.get("type") == "talk" else None
                if isinstance(step.get("pages"), list):
                    pages(step["pages"], npc, 0, f"quests.{qid}.steps.{n}.pages")
                for vi, x in enumerate(step.get("variants") or []):
                    if isinstance(x, dict) and isinstance(x.get("pages"), list):
                        pages(x["pages"], npc, 0, f"quests.{qid}.steps.{n}.variants[{vi}].pages")
                if step.get("received"):
                    check(step["received"], None, False, 0, f"quests.{qid}.steps.{n}.received")
            for f, v in qm["set"]:
                if f in ("before", "found_all") and isinstance(v, str):
                    check(v, None, False, 0, f"quests.{qid}.set.{f}")


# --- inputs and outputs --------------------------------------------------------------------------------------------

# --- inputs and outputs ------------------------------------------------------------------------------------------------

def load_script(root, sh):
    """The chapter's script as quotable text, with the sheet's further quotable texts (story/BOOKS.md) added. Every one of
    them is under the game sources: a path that leaves --root stops the compile."""
    with open(inside(root, sh["script"], "the sheet's script"), encoding="utf-8") as f:
        script = quote.Script(f.read())
    for src in sh.get("quotable") or []:
        with open(inside(root, src, "the sheet's quotable"), encoding="utf-8") as f:
            raw = f.read()
        if src.endswith(".json"):
            # a data file: every string in it is one quotable paragraph, so a quote never runs across two strings or the
            # JSON around them
            raw = "\n\n".join(_json_strings(json.loads(raw)))
        script.add(quote.Script(raw), src)
    return script


def inside(root, rel, what):
    """The path of *rel* under the game sources; a path that leaves them (~, an absolute path, ..) stops the compile."""
    path = os.path.normpath(os.path.join(root, rel))
    base = os.path.normpath(root)
    if rel.startswith("~") or os.path.isabs(rel) or not (path == base or path.startswith(base + os.sep)):
        raise SystemExit(f"compile: {what} \"{rel}\" is outside the game sources ({base}): the compiler reads no folder "
                         f"outside --root and --content. Copy the approved text into story/ and name that file")
    return path


def _json_strings(v):
    if isinstance(v, str):
        return [v.replace("*", "")] if v.strip() else []
    if isinstance(v, dict):
        return [s for x in v.values() for s in _json_strings(x)]
    if isinstance(v, list):
        return [s for x in v for s in _json_strings(x)]
    return []


def lost_ids(chapter, pack, others, saves_dir):
    """The lost-id check (design compiler-any-game, "Ids"; RD3, D15): every id a kept save holds must still be in the pack being
    written or in another listed pack. (errors, note): an error names the save, the list and the id; the note is the report's
    line. A save's `asked` holds reply ids, its `used` the ids of things and triggers, its `flags` flags."""
    if not saves_dir or not os.path.isdir(saves_dir):
        return [], "no save was checked: the game has no kept-saves folder" + (f" ({saves_dir})" if saves_dir else "")
    files = sorted(f for f in os.listdir(saves_dir) if f.endswith(".json"))
    if not files:
        return [], f"no save was checked: {saves_dir} holds no save"
    asked, used, flags = set(), set(), set()

    def replies(reps):
        for r in reps or []:
            if r.get("id"):
                asked.add(r["id"])
            if isinstance(r.get("then"), dict):
                replies(r["then"].get("replies"))
    for p in [pack] + [x["pack"] for x in others]:
        for lst in (p.get("talks") or {}).values():
            for t in lst:
                replies(t.get("replies"))
        used.update(x["id"] for key in ("things", "triggers") for x in p.get(key) or [] if x.get("id"))
        flags.update(p.get("flags") or [])
    errors, n = [], 0
    where = ", ".join([f"{chapter} (this compile)"] + [f"{x['chapter']} ({x['file']})" for x in others])
    for name in files:
        save = load_json(os.path.join(saves_dir, name)) or {}
        for key, have, what in (("asked", asked, "no reply has this id"), ("used", used, "no thing or trigger has this id"),
                                ("flags", flags, "no pack lists this flag")):
            held = save.get(key) or []
            for i in (held if isinstance(held, list) else list(held)):
                n += 1
                if i not in have:
                    errors.append(f"lost id: the kept save {name} holds \"{i}\" in `{key}`, and {what} any more (packs searched: "
                                  f"{where}). Put the id back; or, if the author says it may go, make the kept save again")
    return errors, f"{len(files)} kept save(s) of {saves_dir} checked against the packs {where}: {n} ids, {len(errors)} lost"


def main(argv=None):
    ap = argparse.ArgumentParser(description="Compile a chapter's story sheet into its story pack.")
    ap.add_argument("chapter")
    ap.add_argument("--emit", choices=["phaser", "engine"], default="engine",
                    help="engine (the default; accepted so that old commands still run). phaser is retired")
    ap.add_argument("--build", help="retired with the old emitter: no old build is read")
    ap.add_argument("--maps", action="append", default=[], help="a folder of exported .tmj maps (repeatable)")
    ap.add_argument("--out", required=True, help="where to write the outputs")
    ap.add_argument("--root", default=ROOT, help="the game sources: the folder that holds story/ (default: this repository)")
    ap.add_argument("--content", required=True,
                    help="the game folder: the one that holds data/ and assets/")
    ap.add_argument("--saves", help="the kept saves the lost-id check reads; default: <root>/tests/saves when it exists")
    ap.add_argument("--sheet", help="default: <root>/story/sheets/<chapter>.json")
    a = ap.parse_args(argv)
    if a.emit == "phaser" or a.build is not None:
        print(f"compile: {'--emit phaser' if a.emit == 'phaser' else '--build'} is retired: the old emitter and the old builds "
              f"it wrote into are on the branch `prologue-frozen`. This compiler writes the engine's story pack from the "
              f"repository alone.", file=sys.stderr)
        return 1
    sheet_path = a.sheet or os.path.join(a.root, "story", "sheets", f"{a.chapter}.json")
    sh = sheet.load(sheet_path)
    decl = load_json(os.path.join(a.root, "story", "quests.json"))
    src = sources.Sources(a.content, (decl or {}).get("list") if isinstance((decl or {}).get("list"), dict) else {})
    if src.place_of(a.chapter) is None:
        import emit_engine
        print("compile: " + emit_engine.unlisted(a.chapter, src), file=sys.stderr)
        return 1
    errs = sheet.validate(sh) + sheet.validate_quests(decl, [p["chapter"] for p in src.packs])
    if errs:
        for e in errs:
            print(e, file=sys.stderr)
        return 1
    script = load_script(a.root, sh)
    titles = [t["title"] for t in (load_json(os.path.join(a.root, "story", "titles.json"), {}) or {}).get("titles", [])]
    flags = (load_json(os.path.join(a.root, "story", "flags.json"), {}) or {}).get("flags", {})
    c = Compiler(sh, script, titles, flags, src)
    c.sheet_path = os.path.relpath(sheet_path, a.root)
    c.root = a.root
    c.run()
    return write_engine(c, sh, script, flags, src, a)


def write_engine(c, sh, script, flags, src, a):
    import emit_engine
    os.makedirs(a.out, exist_ok=True)
    rpath = os.path.join(a.out, "emit-engine-report.md")
    vocab, vocab_src = emit_engine.load_schema()
    if c.errors or c.holds:
        with open(rpath, "w", encoding="utf-8") as f:
            f.write(f"# Engine emit of chapter {a.chapter}\n\n**Result: FAILED at the compile.** No pack written.\n\n"
                    + "\n".join(f"- {e}" for e in c.errors + c.holds) + "\n")
        for e in c.errors + c.holds:
            print(e, file=sys.stderr)
        print(f"FAILED: {len(c.errors)} error(s), {len(c.holds)} hold(s); see {rpath}")
        return 1
    maps = emit_engine.load_maps(a.content, [os.path.abspath(m) for m in a.maps], vocab["objects"])
    pack, items, res = emit_engine.emit(c, sh, a.chapter, src, maps, list(flags), script, a.root)
    res["warnings"] = c.warnings + res["warnings"]
    res["fit"] = c.fit + res["fit"]
    # the lost-id check: an id a kept save holds must still be in this pack or in another listed one
    others = src.others(a.chapter)
    lost, said = lost_ids(a.chapter, pack, others, a.saves or os.path.join(a.root, "tests", "saves"))
    res["errors"] += lost
    res["saves"] = [said] + [f"the pack of chapter {ch} ({f}) is listed in data/game.json and not there yet: left out of the "
                             f"lost-id check" for ch, f in src.left_out]
    ok = not res["errors"]
    if ok:
        with open(os.path.join(a.out, f"{a.chapter}.json"), "w", encoding="utf-8") as f:
            f.write(emit_engine.dumps(pack))
        with open(os.path.join(a.out, f"items.{a.chapter}.json"), "w", encoding="utf-8") as f:
            f.write(emit_engine.dumps(items))
        # no data/books.json any more (29 Nov, design systems-before-ch1 piece 1): the game reads the books from the pack's texts
        # the story tree, read from the pack just written (tools/story/storytree.py; the author, 29 Nov: "always reflect it");
        # it never fails the compile, it says so
        import subprocess
        tree = os.path.join(a.out, f"story-tree-{a.chapter}.html")
        r = subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "storytree.py"),
                            os.path.join(a.out, f"{a.chapter}.json"), "--out", tree, "--content", a.content],
                           capture_output=True, text=True)
        print((r.stdout or r.stderr).strip().splitlines()[-1] if (r.stdout or r.stderr).strip() else "story tree: no output",
              f"({tree})" if r.returncode == 0 else "(the story tree failed)")
    with open(rpath, "w", encoding="utf-8") as f:
        f.write(emit_engine.report(a.chapter, pack, items, res, c, vocab_src, a.root))
    for e in res["errors"]:
        print(e, file=sys.stderr)
    print(f"{'emitted' if ok else 'FAILED'}: {len(res['errors'])} error(s), {len(res['gaps'])} gap(s), "
          f"{len(res['warnings'])} warning(s), {len(res['fit'])} {OLD_BOX}; see {rpath}")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
