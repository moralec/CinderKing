#!/usr/bin/env python3
"""The script compiler (docs/designs/script-compiler/DESIGN.md, draft 2, approved 26 Nov 2026).

    python3 tools/story/compile.py <chapter> --build <build folder> --out <dir>
    python3 tools/story/compile.py <chapter> --emit engine --out <dir> [--build <old build>] [--maps <dir>]

Reads story/sheets/<chapter>.json (the sheet, written from the approved script), checks every string against the script
(quote / kept / new, D2), coverage of the scenes the sheet covers, conditions (D3), ids, capabilities (D6) and the box
measure (D5); orders and merges talks across scenes (D4); and writes into --out: data/world.json and data/journal.json
(the patched copies), world.edits.json and journal.edits.json (line edits), diff.txt, expect.json, report.md and
<chapter>.owned.json (which entries the chapter owns). Nothing goes into a build by itself.
With --emit engine (engine v2, tools/story/emit_engine.py) the same checks run, and --out gets the whole story pack
<chapter>.json (APPENDIX-A A4), items.<chapter>.json (the chapter's new items, A5) and emit-engine-report.md; the books are
read from their drafts (story/drafts/BOOK-*.md, tools/story/bookdraft.py) into the pack's texts. The old
build is still read for kept text, quest names and step kinds and the box measure (default: $CK96A_BUILD or CK96A).
Exit 0: compiled (needs code is listed, not an error). Exit 1: errors or holds (report.md says which).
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
import emit_phaser  # noqa: E402
from emit_phaser import DELETE  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(HERE))
NONE = object()      # "the build has no value here" (for kept)


def load_json(path, default=None):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except FileNotFoundError:
        return default


class Compiler:
    def __init__(self, sh, script, titles, flags, build, owned=None):
        self.sh, self.script, self.build = sh, script, build
        self.titles = titles
        self.flags = dict(flags)                 # name -> {"set_by": ..., "what": ...}
        self.owned = owned or []
        self.errors, self.holds, self.warnings, self.notes = [], [], [], []
        self.quotes, self.new, self.kept = [], [], []
        self.placed = []                         # every script text the sheet places (quotes, generated, defer, omit)
        self.defers, self.omits, self.generated = [], [], []
        self.uses = {}                           # feature -> [where]
        self.conds = []                          # (path, cond)
        self.unplaced = []
        self.long_page_needed = []
        self.k = fit.read_constants(build.js("js/talkbox.js"))
        self.moods = ["calm", "happy", "worried"]

    # --- strings (D2) -------------------------------------------------------------------------------------------

    # the words inside the code-only sections (things, events, locks, gives_quest) are the player's words too: each is checked as a
    # quote (or kept/new) and counts as placed, though the emitter cannot write the section itself (27 Nov, Scenes 4-7)
    CODE_TEXT = {"pages", "text", "line", "say", "lines", "ask", "read"}

    def code_text(self, v, path, key=None):
        if isinstance(v, dict):
            if set(v) <= {"kept"} or "new" in v:
                if key in self.CODE_TEXT: self.text(v, path)
                return
            for k, x in v.items(): self.code_text(x, f"{path}.{k}", k)
        elif isinstance(v, list):
            for i, x in enumerate(v): self.code_text(x, f"{path}[{i}]", key)
        elif isinstance(v, str) and key in self.CODE_TEXT and v:
            self.text(v, path)

    def use(self, feature, where):
        self.uses.setdefault(feature, []).append(where)

    def text(self, v, path, build_value=lambda: NONE, empty_ok=False, scene=None):
        """Resolve one string value of the sheet: a quote, {"kept": true} or {"new": ...}."""
        if isinstance(v, str):
            if v == "" and empty_ok:
                return ""
            status, where = self.script.find(v)
            if status == "quote":
                self.quotes.append((path, v, where))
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
        if isinstance(v, dict) and "kept" in v:
            bv = build_value()
            if bv is NONE:
                self.errors.append(f"{path}: kept, but the build has no value here")
                return ""
            self.kept.append((path, bv))
            return bv
        if isinstance(v, dict) and "new" in v:
            self.new.append((path, v["new"], v.get("from")))
            if v.get("from"):
                self.text(v["from"], path + ".from")
            return v["new"]
        self.errors.append(f"{path}: not a string value")
        return ""

    def page(self, p, path, build_value=lambda: NONE):
        if isinstance(p, dict) and "text" in p:
            return {"text": self.text(p["text"], path + ".text", build_value)}
        return self.text(p, path, build_value)

    def cond(self, c, path):
        self.conds.append((path, c))
        return c

    # --- the sheet -> the chapter model ---------------------------------------------------------------------------

    def run(self):
        sh, b = self.sh, self.build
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
                    self.errors.append(f"{PP}: no person \"{pid}\" in the build or the sheet's new people")
                    continue
                if person.get("place"):
                    self.use("place", PP + ".place")
                for ti, t in enumerate(person.get("talks") or []):
                    PT = f"{PP}.talks[{ti}]"
                    replies = [self.reply(r, f"{PT}.replies[{ri}]") for ri, r in enumerate(t.get("replies") or [])]
                    if "extend" in t:
                        extends.append((pid, t["extend"], replies, t.get("before"), PT, sn))
                        continue
                    e = {"greet": [self.page(p, f"{PT}.greet[{k}]") for k, p in enumerate(t["greet"])], "replies": replies}
                    if t.get("when"):
                        e["when"] = self.cond(t["when"], PT + ".when")
                    if t.get("mood"):
                        e["mood"] = self.mood(t["mood"], PT)
                    talks.setdefault(pid, []).append((sn, ti, e, PT))
                    self.use("talk-list", PT)
                for li, entry in enumerate(person.get("lines") or []):
                    PL = f"{PP}.lines[{li}]"
                    base = (npc or {}).get("lines") or []
                    ls = [self.text(s, f"{PL}.lines[{k}]", (lambda k=k: base[k] if k < len(base) else NONE))
                          for k, s in enumerate(entry["lines"])]
                    if entry.get("when"):
                        after.setdefault(pid, []).append((sn, li, {"when": self.cond(entry["when"], PL + ".when"), "lines": ls}, PL))
                        self.use("lines-when", PL)
                    else:
                        if pid in base_lines and base_lines[pid][0] != ls:
                            self.warnings.append(f"{PL}: {pid}'s lines set again (the later scene wins)")
                        base_lines[pid] = (ls, PL)
            for qid, q in (sc.get("quests") or {}).items():
                PQ = f"{P}.quests.{qid}"
                bq = b.quest(qid)
                if bq is None and not q.get("new"):
                    self.errors.append(f"{PQ}: no quest \"{qid}\" in the build")
                    continue
                qm = quests.setdefault(qid, {"set": [], "steps": {}, "paths": []})
                qm["paths"].append(PQ)
                if q.get("new"):
                    self.errors.append(f"{PQ}.new: a whole new quest is not written by this emitter yet")
                for field, v in (q.get("set") or {}).items():
                    val = self.field(field, v, f"{PQ}.set.{field}", lambda f=field: (bq or {}).get(f, NONE))
                    qm["set"].append((field, val))
                    self.field_feature(field, f"{PQ}.set.{field}")
                for n, fields in (q.get("steps") or {}).items():
                    n = int(n)
                    bstep = ((bq or {}).get("steps") or [])[n] if bq and n < len(bq.get("steps", [])) else {}
                    lst = qm["steps"].setdefault(n, [])
                    for field, v in fields.items():
                        PS = f"{PQ}.steps.{n}.{field}"
                        val = self.field(field, v, PS, lambda f=field, s=bstep: s.get(f, NONE))
                        lst.append((field, val))
                        self.field_feature(field, PS)
                        if field in ("gives", "takes") and isinstance(v, list):
                            gives_checks.append((PS, v))
            for iid, fields in (sc.get("items") or {}).items():
                bi = b.item(iid) or {}
                lst = items.setdefault(iid, [])
                for field, v in fields.items():
                    lst.append((field, self.field(field, v, f"{P}.items.{iid}.{field}", lambda f=field: bi.get(f, NONE))))
            for qid, pmap in (sc.get("journal") or {}).items():
                bj = b.journal["quests"].get(qid) or []
                jm = journal.setdefault(qid, {})
                for key, v in pmap.items():
                    lo, _, hi = str(key).partition('-')
                    for n in range(int(lo), int(hi or lo) + 1):
                        val = self.text(v, f"{P}.journal.{qid}.{key}", (lambda n=n: bj[n] if n < len(bj) else NONE), empty_ok=True)
                        if n in jm and jm[n] != val:
                            self.errors.append(f"{P}.journal.{qid}.{key}: page {n} given twice, differently")
                        jm[n] = val
            for gi, g in enumerate(sc.get("gates") or []):
                PG = f"{P}.gates[{gi}]"
                self.use("gates", PG)
                closed = next((c for c in b.world.get("closed", []) if c.get("zone") == g.get("zone") and c.get("until") == g.get("until")), {})
                ex = {side: self.text(v, f"{PG}.exits.{side}", lambda s=side: closed.get("exits", {}).get(s, NONE))
                      for side, v in (g.get("exits") or {}).items()}
                gate = {"zone": g["zone"], "until": self.cond(g["until"], PG + ".until"), "exits": ex}
                if g.get("opens"):
                    gate["opens"] = self.text(g["opens"], PG + ".opens")
                gates.append(gate)
            for i, d in enumerate(sc.get("generated") or []):
                self.text(d["text"], f"{P}.generated[{i}]")
                self.generated.append((sn, d["text"], d.get("by")))
                if d.get("by"):
                    self.use(d["by"], f"{P}.generated[{i}]")
            for i, d in enumerate(sc.get("defer") or []):
                self.text(d["quote"], f"{P}.defer[{i}]")
                self.defers.append((sn, d["quote"], d["card"] + (f" ({d['note']})" if d.get("note") else "")))
            for i, d in enumerate(sc.get("omit") or []):
                self.text(d["quote"], f"{P}.omit[{i}]")
                self.omits.append((sn, d["quote"], d["why"]))
            for sec in sorted(sheet.CODE_ONLY):
                if sc.get(sec):
                    self.use(sec, f"{P}.{sec}")
                    self.warnings.append(f"{P}.{sec}: not written into the data by this emitter (needs code)")
                    self.code_text(sc[sec], f"{P}.{sec}")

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
        for PS, ids in gives_checks:             # items a step gives must exist (in the build or the sheet)
            for iid in ids:
                if b.item(iid) is None and iid not in items:
                    self.errors.append(f'{PS}: no quest item "{iid}"')
        qmodel = {}
        lengths = b.quest_lengths()
        for qid, qm in quests.items():
            qmodel[qid] = {"set": self.dedupe(qm["set"], qm["paths"][0] + ".set"),
                           "steps": {n: self.dedupe(v, f"{qm['paths'][0]}.steps.{n}") for n, v in qm["steps"].items()}}
        # a giver of a fetch quest is answered by js/treasures.js, which must hand a person with talks to the talk list
        for pid in talks:
            for lst in b.world["quests"].values():
                for q in lst:
                    if q.get("giver") == pid and any(s.get("type") == "fetch" for s in q.get("steps", [])):
                        self.use("giver-talks", f"people.{pid} (gives the fetch quest {q['id']})")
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
            self.use("reply-when", PR)
        if r.get("leave"):
            out["leave"] = True
        out["pages"] = [self.page(p, f"{PR}.pages[{k}]") for k, p in enumerate(r["pages"])]
        # what picking it does once its pages are read (Old Hollis's tale sets hollis-tale): the things' effect words
        if r.get("effect"):
            bad = sorted(set(r["effect"]) - {"take", "give", "set-flag", "heal"})
            if bad:
                self.errors.append(f"{PR}.effect: unknown effect {bad} (take, give, set-flag, heal)")
            if r["effect"].get("set-flag") and r["effect"]["set-flag"] not in self.flags:
                self.errors.append(f'{PR}.effect.set-flag: "{r["effect"]["set-flag"]}" is not a flag in story/flags.json')
            out["effect"] = dict(r["effect"])
            self.use("reply-effect", PR)
        # B leaves at any page of its pages (the script, Scene 0: Hollis's tale); the effect is then not done
        if r.get("skip"):
            if not r.get("leave"):
                self.errors.append(f"{PR}.skip: only a reply that ends the talk (leave) may be left with B")
            out["skip"] = True
            self.use("reply-skip", PR)
        if not fit.reply_fits(out["say"], self.k):
            room = (248 - fit.REPLY_X) // self.k["CW"]
            msg = f'{PR}: the reply "{out["say"]}" is {len(out["say"])} letters, the box holds {room}'
            if r.get("wide"):        # let through by the sheet, with its reason: a warning the author sees
                self.warnings.append(msg + f' (let through: {r["wide"]})')
            else:
                self.errors.append(msg)
        return out

    def mood(self, m, path):
        if m not in self.moods:
            self.errors.append(f'{path}: mood "{m}" (moods: {", ".join(self.moods)})')
        return m

    def field(self, field, v, path, build_value):
        if v is None:
            return DELETE
        if not sheet.field_is_text(field):
            return v
        if field == "pages":
            bp = build_value()
            bp = bp if isinstance(bp, list) else []
            return [self.page(p, f"{path}[{k}]", (lambda k=k: bp[k] if k < len(bp) else NONE)) for k, p in enumerate(v)]
        if isinstance(v, list):
            return [self.text(s, f"{path}[{k}]") for k, s in enumerate(v)]
        return self.text(v, path, build_value)

    def field_feature(self, field, path):
        f = {"before": "quest-before", "found_all": "found-all", "journal": "step-journal", "received": "step-received"}.get(field)
        if f:
            self.use(f, path)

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
            try:
                self.use(conds.feature(c), path)
            except ValueError:
                pass

    def check_coverage(self):
        speakers = self.build.speakers()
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
        b, k = self.build, self.k
        have_long = emit_phaser.detect(b)[0].get("long-page")

        def check(said, name, face, replies, path):
            verdict, m = fit.fit(said, name, face, replies, "v2", k)
            if verdict == "face-dropped":
                self.warnings.append(f'{path}: fits only without the face (the game drops it): "{said}"')
            elif verdict == "fail":
                split = fit.suggest_split(said, name, face, replies, k)
                self.errors.append(f'{path}: too tall for the box even without the face ({len(m["rows"])} rows, '
                                   f'{replies} replies): "{said}"' + (f'; split: {split}' if split else ''))
            if not have_long and fit.fit(said, name, face, replies, "v1", k)[0] != "ok":
                self.long_page_needed.append(path)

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
                step = dict(((bq or {}).get("steps") or [{}] * (n + 1))[n]) if bq and n < len(bq["steps"]) else {}
                step.update({f: v for f, v in fields if v is not DELETE})
                npc = b.npc(step.get("npc")) if step.get("type") == "talk" else None
                if isinstance(step.get("pages"), list):
                    pages(step["pages"], npc, 0, f"quests.{qid}.steps.{n}.pages")
                if step.get("received"):
                    check(step["received"], None, False, 0, f"quests.{qid}.steps.{n}.received")
            for f, v in qm["set"]:
                if f in ("before", "found_all") and isinstance(v, str):
                    check(v, None, False, 0, f"quests.{qid}.set.{f}")
        if self.long_page_needed:
            self.use("long-page", "; ".join(self.long_page_needed))

    # --- needs code ----------------------------------------------------------------------------------------------

    def needs_code(self):
        have, does = emit_phaser.detect(self.build)
        out = []
        for f, where in sorted(self.uses.items()):
            if not have.get(f, False):
                out.append({"feature": f, "does": does.get(f, "(not in capabilities.json)"), "where": where})
        return out


# --- outputs -----------------------------------------------------------------------------------------------------

def shadowed(entries):
    """Warnings for entries that can never be reached: after one with no condition, or a repeated condition."""
    out, seen, open_ = [], set(), False
    for e in entries:
        c = emit_phaser.cond_of(e)
        if open_:
            out.append(f"{c} comes after an entry with no condition and is never reached")
        elif c in seen:
            out.append(f"{c} repeats an earlier entry and is never reached")
        seen.add(c)
        if c is None:
            open_ = True
    return out


def plays(world, model, flags):
    """expect.json's plays: what a player sees, by condition (D10)."""
    qn = {q["id"]: q["name"] for lst in world["quests"].values() for q in lst}
    out = []
    npcs = {n["id"]: n for n in world["npcs"]}
    for pid in model["people"]:
        n = npcs.get(pid)
        if not n:
            continue
        shown = n.get("short") or n["name"]          # Talk.who shows the short name
        P = lambda p: p["text"] if isinstance(p, dict) else f"{shown}: {p}"
        has_open_talk = any(not t.get("when") for t in (n["talk"] if isinstance(n.get("talk"), list) else [n["talk"]] if n.get("talk") else []))
        lines_note = " (lines: never shown while a talk with no condition answers first)" if has_open_talk else " (lines)"
        for t in (n.get("talk") if isinstance(n.get("talk"), list) else ([n["talk"]] if n.get("talk") else [])):
            out.append({"npc": pid, "press": "A", "when": t.get("when"), "words": conds.words(t.get("when"), qn, flags),
                        "see": [P(p) for p in t["greet"]],
                        "replies": [{"say": r["say"], "when": r.get("when"), "leave": bool(r.get("leave")),
                                     "see": [P(p) for p in r["pages"]]} for r in t["replies"]]})
        for a in n.get("after") or []:
            c = emit_phaser.cond_of(a)
            out.append({"npc": pid, "press": "A", "when": c, "words": conds.words(c, qn, flags) + lines_note,
                        "see": [P(l) for l in a["lines"]]})
        if n.get("lines"):
            out.append({"npc": pid, "press": "A", "when": None, "words": "Otherwise (no condition)" + lines_note,
                        "see": [P(l) for l in n["lines"]]})
    return out


def render_play(expect):
    out = []
    cur = None
    for p in expect["plays"]:
        if p["npc"] != cur:
            cur = p["npc"]
            out.append(f"\n### {expect['people'][cur]['name']}\n")
        out.append(f"{p['words']}, A on {expect['people'][cur]['name']}:")
        for s in p["see"]:
            out.append(f"    {s}")
        if p.get("replies"):
            out.append("    Replies: " + " ".join(f"[{r['say']}]" for r in p["replies"]))
            for r in p["replies"]:
                cond = f" (only {r['when']})" if r.get("when") else ""
                body = " / ".join(r["see"]) if r["see"] else "(the talk ends)"
                out.append(f"      [{r['say']}]{cond}{' (leaves)' if r['leave'] else ''} -> {body}")
        out.append("")
    for qid, q in expect["quests"].items():
        out.append(f"\n### Quest: {q['name']} ({qid})\n")
        if q.get("before"):
            out.append(f"Before step 0 is done, A on one of its things: {q['before']}")
        for i, s in enumerate(q["steps"]):
            who = f"A on {expect['names'].get(s.get('npc'), s.get('npc'))}" if s.get("type") == "talk" else f"A on {s.get('name', s.get('thing'))}"
            out.append(f"Step {i} ({s.get('type')}; stage:{qid}:{i}), {who}:")
            for pg in s.get("pages", []):
                out.append(f"    {pg['text'] if isinstance(pg, dict) else pg}")
            for f in ("journal", "received"):
                if s.get(f):
                    out.append(f"    {f}: {s[f]}")
            if s.get("gives"):
                out.append(f"    gives: {', '.join(s['gives'])}")
        if q.get("found_all"):
            out.append(f"After the last find: {q['found_all']}")
    for qid, pages in expect["journal"].items():
        out.append(f"\n### Journal: {qid}\n")
        for i, pg in enumerate(pages):
            label = "done" if i == len(pages) - 1 else f"stage {i}"
            out.append(f"- {label}: {pg or '(empty)'}")
    return "\n".join(out)


def write_outputs(c, out, chapter, build_dir):
    os.makedirs(out, exist_ok=True)
    res = {"errors": c.errors, "holds": c.holds}
    needs = c.needs_code()
    rep = [f"# Compile of chapter {chapter}", "",
           f"- Sheet: `{c.sheet_path}`", f"- Script: `{c.sh['script']}`", f"- Build: `{build_dir}`",
           f"- Talk schema in the build: {c.build.talk_schema()}",
           f"- Scenes covered: {', '.join(map(str, c.scenes))}", ""]
    failed = bool(c.errors or c.holds)
    expect = None
    if not failed:
        owned = load_json(c.owned_path, {}) if c.owned_path else {}
        W, J, owned_out, notes = emit_phaser.emit(c.build, c.model, (owned or {}).get("owned", []))
        c.notes += notes
        wtext, jtext = W.patched(), J.patched()
        world, journal = json.loads(wtext), json.loads(jtext)          # the patched copies must be valid JSON
        os.makedirs(os.path.join(out, "data"), exist_ok=True)
        with open(os.path.join(out, "data", "world.json"), "w", encoding="utf-8") as f:
            f.write(wtext)
        with open(os.path.join(out, "data", "journal.json"), "w", encoding="utf-8") as f:
            f.write(jtext)
        for name, L in (("world.edits.json", W), ("journal.edits.json", J)):
            with open(os.path.join(out, name), "w", encoding="utf-8") as f:
                json.dump(L.sorted_edits(), f, indent=1, ensure_ascii=False)
                f.write("\n")
        with open(os.path.join(out, "diff.txt"), "w", encoding="utf-8") as f:
            f.write(emit_phaser.diff_text(c.build, W, J))
        with open(os.path.join(out, f"{chapter}.owned.json"), "w", encoding="utf-8") as f:
            json.dump({"chapter": chapter, "note": "Design D4: the entries this chapter's compile emitted (person, field, "
                       "condition). A recompile replaces these and keeps the build's other entries. Kept here because "
                       "the game data carries no chapter tag.", "owned": owned_out}, f, indent=1, ensure_ascii=False)
            f.write("\n")
        npcs = {n["id"]: n for n in world["npcs"]}
        for pid in c.model["people"]:
            n = npcs.get(pid) or {}
            for field in ("talk", "after"):
                v = n.get(field)
                for w in shadowed(v if isinstance(v, list) else ([v] if v else [])):
                    c.warnings.append(f"people.{pid}.{field}: {w}")
        quests = {q["id"]: q for lst in world["quests"].values() for q in lst}
        expect = {"chapter": chapter, "build": build_dir,
                  "names": {pid: n["name"] for pid, n in npcs.items() if any(s.get("npc") == pid for q in c.model["quests"] for s in quests[q]["steps"])},
                  "people": {pid: {"name": npcs[pid]["name"], "face": pid in c.build.portraits,
                                   **{f: npcs[pid].get(f) for f in ("talk", "after", "lines")}}
                             for pid in c.model["people"] if pid in npcs},
                  "quests": {qid: quests[qid] for qid in c.model["quests"]},
                  "items": {iid: next(i for i in world["quest_items"] if i["id"] == iid) for iid in c.model["items"]},
                  "journal": {qid: journal["quests"][qid] for qid in c.model["journal"]},
                  "gates": c.model["gates"],
                  "generated": [{"scene": s, "text": t, "by": by} for s, t, by in c.generated],
                  "plays": plays(world, c.model, c.flags)}
        with open(os.path.join(out, "expect.json"), "w", encoding="utf-8") as f:
            json.dump(expect, f, indent=1, ensure_ascii=False)
            f.write("\n")
        c.W, c.J = W, J
        rep.append(f"**Result: compiled.** {len(W.edits)} edit(s) of data/world.json, {len(J.edits)} of data/journal.json; "
                   f"{len(needs)} feature(s) need code; {len(c.warnings)} warning(s).")
    else:
        rep.append(f"**Result: FAILED.** {len(c.errors)} error(s), {len(c.holds)} hold(s). No data written.")

    def section(title, lines):
        rep.extend(["", f"## {title}", ""])
        rep.extend(lines if lines else ["(none)"])

    section("Errors", [f"- {e}" for e in c.errors])
    section("Holds (undecided text)", [f"- {h}" for h in c.holds])
    section("Needs code", [f"- **{n['feature']}**: {n['does']}. Used by: {', '.join(n['where'][:6])}"
                           + (f" (+{len(n['where']) - 6} more)" if len(n['where']) > 6 else "") for n in needs])
    section("Warnings", [f"- {w}" for w in c.warnings])
    if expect:
        rep.extend(["", "## The play (read it against the approved script)", render_play(expect)])
        section("Changed", [f"- {e['file']} line {e['line']}: {e['what']} ({len(e['old'])} line(s) -> {len(e['new'])})"
                            for e in sorted(W.edits, key=lambda e: e["line"]) + sorted(J.edits, key=lambda e: e["line"])])
        section("Merging (D4)", [f"- {n}" for n in c.notes])
        carried = []
        for qid, qm in c.model["quests"].items():
            bq = c.build.quest(qid)
            for n, fields in sorted(qm["steps"].items()):
                set_ = {f for f, _ in fields}
                if bq and n < len(bq["steps"]):
                    rest = [k for k in bq["steps"][n] if k not in set_]
                    carried.append(f"- quests.{qid}.steps[{n}]: {', '.join(rest)}")
            if bq:
                carried.append(f"- quests.{qid}: {', '.join(k for k in bq if k not in {f for f, _ in qm['set']} and k != 'steps')}")
        section("Carried from the build (fields the sheet does not express)", carried)
    section("New text (for the author)", [f"- {p}: \"{t}\"" + (f" (from the script's \"{fr}\")" if fr else "") for p, t, fr in c.new])
    section("Kept from the build", [f"- {p}: \"{v}\"" for p, v in c.kept])
    by_scene = {}
    for p, t, s in c.quotes:
        by_scene.setdefault(s, []).append((p, t))
    q_lines = []
    for s in sorted(by_scene, key=lambda x: (x is None, x)):
        q_lines.append(f"- Scene {s}: {len(by_scene[s])} quote(s)")
        q_lines += [f"  - {p}: \"{t}\"" for p, t in by_scene[s]]
    section("Quotes by scene (the scene each is first found in)", q_lines)
    section("Unplaced spans", [f"- Scene {s.scene}, line {s.line}, {s.kind}: \"{s.text}\"" for s in c.unplaced])
    section("Deferred to other cards", [f"- Scene {s}: \"{q}\" -> {card}" for s, q, card in c.defers])
    section("Omitted", [f"- Scene {s}: \"{q}\" ({why})" for s, q, why in c.omits])
    section("Generated by code", [f"- Scene {s}: \"{t}\"" + (f" ({by})" if by else "") for s, t, by in c.generated])
    with open(os.path.join(out, "report.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(rep) + "\n")
    return not failed


def load_script(root, sh):
    """The chapter's script as quotable text, with the sheet's further quotable texts (story/BOOKS.md) added."""
    with open(os.path.join(root, sh["script"]), encoding="utf-8") as f:
        script = quote.Script(f.read())
    for src in sh.get("quotable") or []:
        with open(os.path.join(root, os.path.expanduser(src)), encoding="utf-8") as f:
            raw = f.read()
        if src.endswith(".json"):
            # an old build's data (its world.json, journal.json): every string in it is one quotable paragraph, so a quote
            # never runs across two strings or the JSON around them (27 Nov: Rats in the Kettle, quoted from the old game)
            raw = "\n\n".join(_json_strings(json.loads(raw)))
        script.add(quote.Script(raw), src)
    return script


def _json_strings(v):
    if isinstance(v, str):
        return [v.replace("*", "")] if v.strip() else []
    if isinstance(v, dict):
        return [s for x in v.values() for s in _json_strings(x)]
    if isinstance(v, list):
        return [s for x in v for s in _json_strings(x)]
    return []


def pack_list(content):
    """`packs` of <content>/data/game.json: [{"chapter", "file", "begins"?}], in the order the engine joins them
    (design compiler-any-game, D22)."""
    game = load_json(os.path.join(content, "data", "game.json"))
    if game is None:
        raise SystemExit(f"compile: {os.path.join(content, 'data', 'game.json')} does not exist (--content is the game folder)")
    return [dict(p) for p in game.get("packs") or []]


def other_packs(content, chapter):
    """Every other pack game.json lists, read from its committed file: ([(chapter, file, pack)], [note]). A listed pack whose
    file is not there yet is left out and noted: a chapter may be listed before its first compile."""
    out, notes = [], []
    for p in pack_list(content):
        if p.get("chapter") == chapter:
            continue
        pack = load_json(os.path.join(content, p["file"]))
        if pack is None:
            notes.append(f"the pack of chapter {p.get('chapter')} ({p['file']}) is listed in data/game.json and not there yet: "
                         f"left out of the lost-id check")
        else:
            out.append((p.get("chapter"), p["file"], pack))
    return out, notes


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
    for p in [pack] + [x[2] for x in others]:
        for lst in (p.get("talks") or {}).values():
            for t in lst:
                replies(t.get("replies"))
        used.update(x["id"] for key in ("things", "triggers") for x in p.get(key) or [] if x.get("id"))
        flags.update(p.get("flags") or [])
    errors, n = [], 0
    where = ", ".join([f"{chapter} (this compile)"] + [f"{ch} ({f})" for ch, f, _ in others])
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


CK96A = os.environ.get("CK96A_BUILD", os.path.expanduser("~/Work/localAI/bench/coding-semi/runs/CK96A/qwen3635ba3b/work"))


def main(argv=None):
    ap = argparse.ArgumentParser(description="Compile a chapter's story sheet against a build.")
    ap.add_argument("chapter")
    ap.add_argument("--emit", choices=["phaser", "engine"], default="phaser",
                    help="phaser: line edits of a build's data (default); engine: the engine v2 story pack")
    ap.add_argument("--build", help="a build folder (its data/ and js/); required for phaser, the old build for engine")
    ap.add_argument("--maps", action="append", default=[], help="engine: a folder of exported .tmj maps (repeatable)")
    ap.add_argument("--out", required=True, help="where to write the outputs")
    ap.add_argument("--books", help="ignored (kept so old commands still run): the books are in the pack's texts since 29 Nov")
    ap.add_argument("--root", default=ROOT, help="the CinderKing repo (story/ lives here)")
    ap.add_argument("--content", default=os.path.join(ROOT, "game-v2"),
                    help="the game folder (its data/game.json lists the packs); default: game-v2 beside this tool")
    ap.add_argument("--saves", help="the kept saves the lost-id check reads; default: <root>/tests/saves when it exists")
    ap.add_argument("--sheet", help="default: story/sheets/<chapter>.json")
    ap.add_argument("--owned", help="default: story/sheets/<chapter>.owned.json when it exists")
    a = ap.parse_args(argv)
    if a.build is None:
        if a.emit == "phaser":
            ap.error("--build is required with --emit phaser")
        a.build = CK96A
    sheet_path = a.sheet or os.path.join(a.root, "story", "sheets", f"{a.chapter}.json")
    sh = sheet.load(sheet_path)
    errs = sheet.validate(sh)
    if errs:
        for e in errs:
            print(e, file=sys.stderr)
        return 1
    script = load_script(a.root, sh)
    titles = [t["title"] for t in (load_json(os.path.join(a.root, "story", "titles.json"), {}) or {}).get("titles", [])]
    flags = (load_json(os.path.join(a.root, "story", "flags.json"), {}) or {}).get("flags", {})
    build = emit_phaser.Build(a.build)
    c = Compiler(sh, script, titles, flags, build)
    c.sheet_path = os.path.relpath(sheet_path, a.root)
    c.root = a.root
    owned = a.owned or os.path.join(a.root, "story", "sheets", f"{a.chapter}.owned.json")
    c.owned_path = owned if os.path.exists(owned) else None
    c.run()
    if a.emit == "engine":
        return write_engine(c, sh, script, flags, build, a)
    ok = write_outputs(c, a.out, a.chapter, a.build)
    for e in c.errors + c.holds:
        print(e, file=sys.stderr)
    print(f"{'compiled' if ok else 'FAILED'}: {len(c.errors)} error(s), {len(c.holds)} hold(s), "
          f"{len(c.needs_code())} needs code, {len(c.warnings)} warning(s); see {os.path.join(a.out, 'report.md')}")
    return 0 if ok else 1


def write_engine(c, sh, script, flags, build, a):
    import emit_engine
    os.makedirs(a.out, exist_ok=True)
    rpath = os.path.join(a.out, "emit-engine-report.md")
    vocab, vocab_src = emit_engine.load_vocab(a.root)
    if c.errors or c.holds:
        with open(rpath, "w", encoding="utf-8") as f:
            f.write(f"# Engine emit of chapter {a.chapter}\n\n**Result: FAILED at the compile.** No pack written.\n\n"
                    + "\n".join(f"- {e}" for e in c.errors + c.holds) + "\n")
        for e in c.errors + c.holds:
            print(e, file=sys.stderr)
        print(f"FAILED: {len(c.errors)} error(s), {len(c.holds)} hold(s); see {rpath}")
        return 1
    # the compile's warnings about sections the Phaser emitter cannot write do not apply here
    c.warnings = [w for w in c.warnings if "needs code" not in w]
    maps = emit_engine.load_maps(a.root, [os.path.abspath(m) for m in a.maps])
    pack, items, res = emit_engine.emit(c, sh, a.chapter, build, maps, list(flags), script, a.root)
    res["warnings"] = c.warnings + res["warnings"]
    # the lost-id check: an id a kept save holds must still be in this pack or in another listed one
    others, notes = other_packs(a.content, a.chapter)
    lost, said = lost_ids(a.chapter, pack, others, a.saves or os.path.join(a.root, "tests", "saves"))
    res["errors"] += lost
    res["saves"] = [said] + notes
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
                            os.path.join(a.out, f"{a.chapter}.json"), "--out", tree], capture_output=True, text=True)
        print((r.stdout or r.stderr).strip().splitlines()[-1] if (r.stdout or r.stderr).strip() else "story tree: no output",
              f"({tree})" if r.returncode == 0 else "(the story tree failed)")
    with open(rpath, "w", encoding="utf-8") as f:
        f.write(emit_engine.report(a.chapter, pack, items, res, c, vocab_src, a.build, a.root))
    for e in res["errors"]:
        print(e, file=sys.stderr)
    print(f"{'emitted' if ok else 'FAILED'}: {len(res['errors'])} error(s), {len(res['gaps'])} gap(s), "
          f"{len(res['warnings'])} warning(s); see {rpath}")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
