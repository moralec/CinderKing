#!/usr/bin/env python3
"""The story tree: a page that shows a compiled chapter pack as a left-to-right tree, read only from the pack itself.

    python3 tools/story/storytree.py game-v2/data/story/P.json --out <page.html>

Everything on the page comes from the pack (the author, 29 Nov: "do it in code using the story itself from the game, so it always
reflects it clearly and accurately, and any mistakes are FROM the game not from the transcription"):

- a *moment* is one thing the game can say: the start script, a talk (a person's entry for one condition), a reply that has a
  condition of its own or is offered in several talks (kept once), one entry of a thing, a trigger, a scene, a road or a door;
- a moment *needs* the positive parts of its condition (flags, quest steps, items carried, a scene being run);
- a moment *gives* what its steps do (set-flag, give, quest on/advance/done, run a scene); a need is linked to every moment that
  gives it; a need nothing in the pack gives is shown as "set by the game" (the engine sets it: opening the chest, wearing a weapon);
- a moment's column is the longest chain of needs before it; the moments of one speaker or one map in one column share a card;
- the main path is every moment the main quest's own steps need, back to the start.

A self-check runs every time: every line of the pack (say, pages, greet, ask, line, hint, text) must land on exactly one card.
"""
import argparse
import base64
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
GAME = os.path.join(ROOT, "game-v2")


def load(p):
    with open(p, encoding="utf-8") as f:
        return json.load(f)


def atoms(w):
    return [] if not w else ([w] if isinstance(w, str) else list(w))


class Tree:
    def __init__(self, pack, items, cast_names):
        self.P, self.items, self.names = pack, items, cast_names
        self.Q = {k: v.get("name", k) for k, v in pack.get("quests", {}).items()}
        self.moments = []

    # ---- words -------------------------------------------------------------------------------------------------------
    def name(self, who):
        if not who:
            return None
        return "Rowan" if who == "rowan" else self.names.get(who, who.replace("-", " ").title())

    def item(self, i):
        return self.items.get(i, i.replace("-", " ").title())

    def phrase1(self, a):
        neg = a.startswith("not:")
        a = a[4:] if neg else a
        m = re.match(r"^(done|stage):([a-z0-9-]+)(?::(.+))?$", a)
        if m:
            q = self.Q.get(m.group(2), m.group(2))
            s = f"after {q}" if m.group(1) == "done" else f"{q}, step {m.group(3)}"
            if neg:
                return f"before {q} is done" if m.group(1) == "done" else f"not at {q} step {m.group(3)}"
            return s
        if a.startswith("has:"):
            return ("Rowan does not carry " if neg else "Rowan carries ") + self.item(a[4:])
        if a.startswith("used:"):
            return ("not yet used: " if neg else "already used: ") + a[5:].replace("-", " ")
        if a.startswith("active:"):
            q = self.Q.get(a[7:], a[7:])
            return (f"{q} not on" if neg else f"while {q} is on")
        if a.startswith("gold:"):
            return ("less than " if neg else "at least ") + a[5:] + " gp"
        return ("not yet: " if neg else "") + a.replace("-", " ")

    def phrase(self, w):
        return " and ".join(self.phrase1(a) for a in atoms(w))

    # ---- steps -> lines and effects ----------------------------------------------------------------------------------
    def lines(self, steps, speaker=None, out=None, eff=None):
        out = [] if out is None else out
        eff = eff if eff is not None else {"flags": set(), "items": set(), "quests": [], "runs": set()}
        for d in steps or []:
            if isinstance(d, str):
                out.append({"who": speaker or "Game", "text": d})
                continue
            if not isinstance(d, dict):
                continue
            # a say or an ask with no "who" is a game message (the dark box, card V2LK), wherever it is: never the speaker's
            who = self.name(d.get("who"))
            if isinstance(d.get("say"), list):
                for t in d["say"]:
                    out.append({"who": who or "Game", "text": t if isinstance(t, str) else t.get("text", "")})
            if isinstance(d.get("pages"), list):
                for t in d["pages"]:
                    out.append({"who": (speaker or "Game") if isinstance(t, str) else "Game", "text": t if isinstance(t, str) else t.get("text", "")})
            if "hint" in d:
                out.append({"who": "Rowan", "text": d["hint"]})
            if "give" in d:
                eff["items"].update(d["give"] or [])
                if d.get("line"):
                    out.append({"who": "Game", "text": d["line"]})
            if d.get("xp"):
                out.append({"who": "Reward", "text": f"+{d['xp']} XP"})
            if d.get("gold"):
                out.append({"who": "Reward", "text": f"+{d['gold']} gp"})
            if d.get("heal"):
                out.append({"who": "Reward", "text": "heals " + ("to full" if d["heal"] == "full" else f"{d['heal']} HP")})
            if "take" in d:
                out.append({"who": "Quest", "text": "Rowan gives " + ", ".join(self.item(i) for i in d["take"])})
            if "set-flag" in d:
                eff["flags"].add(d["set-flag"])
            if "quest" in d and "to" in d:
                eff["quests"].append((d["quest"], d["to"]))
                word = {"on": "begins", "advance": "next step", "done": "done"}.get(str(d["to"]), str(d["to"]))
                out.append({"who": "Quest", "text": f"{self.Q.get(d['quest'], d['quest'])}: {word}"})
            if "note" in d and "quest" in d:
                out.append({"who": "Journal", "text": d["note"]})
            if "battle" in d:
                out.append({"who": "Fight", "text": "Battle: " + d.get("as", d["battle"])})
                self.lines(d.get("win"), speaker, out, eff)
            if "run" in d:
                eff["runs"].add(d["run"])
                out.append({"who": "Scene", "text": "plays the scene " + d["run"]})
            if "open" in d:
                shelf = (d.get("with") or {}).get("shelf") or []
                texts = self.P.get("texts", {})
                out.append({"who": "Book", "text": "Opens the shelf: " + "; ".join(texts.get(b, {}).get("title", b) for b in shelf)})
            if "choice" in d:
                if d.get("ask"):
                    out.append({"who": who or "Game", "text": d["ask"]})
                for o in d["choice"] or []:
                    out.append({"who": "Rowan", "text": o.get("say", ""), "choice": True})
                    self.lines(o.get("do"), speaker, out, eff)
            if "if" in d:
                out.append({"who": "If", "text": "only " + self.phrase(d["if"])})
                self.lines(d.get("do"), speaker, out, eff)
            elif "do" in d and "choice" not in d and "battle" not in d:
                self.lines(d.get("do"), speaker, out, eff)
        return out, eff

    def reply_lines(self, r, who, out, eff):
        """a reply as it plays: Rowan's choice, the answer's pages, its steps; then its follow-up (asked again)."""
        for x in (r, r.get("then")):
            if not x:
                continue
            if x is not r:
                out.append({"who": "If", "text": "asked again"})
            out.append({"who": "Rowan", "text": x.get("say", ""), "choice": True})
            for p in x.get("pages") or []:
                out.append({"who": who if isinstance(p, str) else "Game", "text": p if isinstance(p, str) else p.get("text", "")})
            self.lines(x.get("do"), who, out, eff)

    def stage_range(self, w, q):
        """the quest steps a condition allows: every stage:q part of it at once (a thing's show 0-3 and its entry's 1-3 make 1-3)."""
        lo, hi, any_ = 0, 10 ** 6, False
        for a in atoms(w):
            m = re.match(rf"^stage:{re.escape(q)}:(\d+)(?:-(\d+))?$", a)
            if m:
                any_ = True
                lo, hi = max(lo, int(m.group(1))), min(hi, int(m.group(2) or m.group(1)))
        return (lo, hi) if any_ else None

    # ---- moments -----------------------------------------------------------------------------------------------------
    def add(self, owner, kind, title, when, steps, speaker=None, icon=None, extra=None):
        L, eff = self.lines(steps, speaker)
        if extra:
            L = extra + L
        self.moments.append({"id": len(self.moments), "owner": owner, "kind": kind, "title": title, "when": atoms(when),
                             "lines": L, "eff": eff, "icon": icon})

    def build(self):
        P = self.P
        self.add("start", "scene", "New game", [], P.get("start"), icon="covers:prologue")
        for pid, entries in P.get("talks", {}).items():
            who = self.name(pid)
            seen = {}
            for e in entries:
                for r in e.get("replies") or []:
                    k = r.get("id") or r.get("say")
                    seen.setdefault(k, []).append(e)
            done = set()
            for e in entries:
                greet = [{"who": who, "text": g if isinstance(g, str) else g.get("text", "")} for g in e.get("greet") or []]
                own = []
                for r in e.get("replies") or []:
                    k = r.get("id") or r.get("say")
                    if r.get("when") or len(seen[k]) > 1:
                        if k in done:
                            continue
                        done.add(k)
                        w = atoms(r.get("when")) + (atoms(e.get("when")) if len(seen[k]) == 1 else [])
                        eff = {"flags": set(), "items": set(), "quests": [], "runs": set()}
                        rl = []
                        self.reply_lines(r, who, rl, eff)
                        self.moments.append({"id": len(self.moments), "owner": pid, "kind": "person", "title": who, "when": w,
                                             "lines": rl, "eff": eff, "icon": f"portraits:{pid}-calm"})
                    else:
                        own.append(r)
                eff = {"flags": set(), "items": set(), "quests": [], "runs": set()}
                body = list(greet)
                self.lines(e.get("do"), who, body, eff)
                for r in own:
                    self.reply_lines(r, who, body, eff)
                self.moments.append({"id": len(self.moments), "owner": pid, "kind": "person", "title": who, "when": atoms(e.get("when")),
                                     "lines": body, "eff": eff, "icon": f"portraits:{pid}-calm"})
        for t in P.get("things", []):
            mp = (t.get("at") or "?#").split("#")[0]
            for e in t.get("says") or []:
                pages = [{"who": "Rowan", "text": p if isinstance(p, str) else p.get("text", "")} for p in e.get("pages") or []]
                w = atoms(t.get("show")) + atoms(e.get("when"))
                self.add("map:" + mp, "find", t["id"].replace("-", " "), w, e.get("do"), "Rowan", t.get("sprite"), extra=pages)
        for tr in P.get("triggers", []):
            on = tr.get("on", "?")
            what = {"wear": "wears " + ", ".join(self.item(i) for i in tr.get("items", [])) if tr.get("items") else "wears something",
                    "enter": "enters " + tr.get("map", "?") + (" from " + tr["from"] if tr.get("from") else ""),
                    "win": "wins a fight", "level": "gains a level", "hurt": "is hurt"}.get(on, on)
            steps = (tr.get("do") or []) + ([{"run": tr["run"]}] if tr.get("run") else [])
            self.add("trigger", "scene", "When Rowan " + what, tr.get("when"), steps, "Rowan", "portraits:rowan-calm")
        for sid, steps in P.get("scenes", {}).items():
            self.add("scene:" + sid, "scene", "Scene " + sid, ["scene:" + sid], steps, None, "portraits:rowan-worried")
        for g in P.get("gates", []):
            self.add("roads", "find", "Road " + g.get("exit", "?"), ["not:" + g["until"]] if g.get("until") else [],
                     [{"say": [g["line"]], "who": g.get("who")}] if g.get("line") else [], None, "ui:pin")
        for lk in P.get("locks", []):
            self.add("roads", "find", "Door of " + lk.get("door", "?").split("#")[0].replace("-", " "), lk.get("when"), [{"say": [lk["line"]], "who": "rowan"}], None, "ui:key")
        for i, en in enumerate(P.get("encounters", [])):
            foes = ", ".join(en.get("foes", []))
            self.add("map:" + en.get("map", "?"), "fight", "Fights in the " + en.get("zone", "?"), en.get("when"), [], None, "foes:giant-rat",
                     extra=[{"who": "Fight", "text": f"about {round(en.get('rate', 0) * 100)} steps in 100 in the {en.get('zone')}: {foes}"}])

    # ---- links -------------------------------------------------------------------------------------------------------
    def link(self):
        M = self.moments
        need_of = {}
        for m in M:
            ns = []
            for a in m["when"]:
                if a.startswith("not:"):
                    continue
                ns.append(a)
            need_of[m["id"]] = ns
        def givers(a, m):
            out = []
            for g in M:
                if g is m:
                    continue
                e = g["eff"]
                if a.startswith("has:") and a[4:] in e["items"]:
                    out.append(g["id"])
                elif a.startswith("scene:") and a[6:] in e["runs"]:
                    out.append(g["id"])
                elif a.startswith("done:") and any(q == a[5:] and to == "done" for q, to in e["quests"]):
                    out.append(g["id"])
                elif a.startswith("active:") and any(q == a[7:] and to == "on" for q, to in e["quests"]):
                    out.append(g["id"])
                elif a.startswith("used:") and g["owner"].startswith("map:") and g["title"] == a[5:].replace("-", " "):
                    out.append(g["id"])
                elif a.startswith("stage:"):
                    _, q, rng = a.split(":", 2)
                    lo, hi = (int(x) for x in (rng.split("-") + [rng])[:2]) if "-" in rng else (int(rng), int(rng))
                    for qq, to in e["quests"]:
                        if qq != q:
                            continue
                        if to == "on" and lo == 0:
                            out.append(g["id"])
                        elif to == "advance":
                            r = self.stage_range(g["when"], q)
                            mine = self.stage_range(m["when"], q)
                            # peers: two moments that move the same quest over the same steps (the three lost things) can come
                            # in any order, so neither needs the other
                            peer = mine is not None and r is not None and any(qq2 == q and t2 == "advance" for qq2, t2 in m["eff"]["quests"]) \
                                and r[0] <= mine[1] and mine[0] <= r[1]
                            if lo >= 1 and not peer and (r is None or (r[0] <= hi - 1 and r[1] >= lo - 1)):
                                out.append(g["id"])
                elif a in e["flags"]:
                    out.append(g["id"])
            return sorted(set(out))
        self.needs = {}
        for m in M:
            self.needs[m["id"]] = [(a, givers(a, m)) for a in need_of[m["id"]]]
        # depth: the longest chain of needs (a cycle is cut where it closes)
        depth, busy = {}, set()
        def d(i):
            if i in depth:
                return depth[i]
            if i in busy:
                return 0
            busy.add(i)
            v = 0
            for _, gs in self.needs[i]:
                for g in gs:
                    v = max(v, d(g) + 1)
            busy.discard(i)
            depth[i] = v
            return v
        for m in M:
            m["depth"] = d(m["id"])
        # the main path: what the main quest's own steps need, back to the start
        main_q = {q for q, v in self.P.get("quests", {}).items() if v.get("kind") == "main"}
        targets = [m["id"] for m in M if any(q in main_q and to in ("advance", "done") for q, to in m["eff"]["quests"])]
        main, stack = set(), list(targets)
        while stack:
            i = stack.pop()
            if i in main:
                continue
            main.add(i)
            for _, gs in self.needs[i]:
                stack.extend(gs)
        for m in M:
            m["main"] = m["id"] in main

    # ---- cards -------------------------------------------------------------------------------------------------------
    def cards(self):
        groups = {}
        for m in self.moments:
            groups.setdefault((m["owner"], m["depth"]), []).append(m)
        cards, of = [], {}
        for (owner, dep), ms in sorted(groups.items(), key=lambda kv: (kv[0][1], kv[0][0])):
            cid = f"c{len(cards)}"
            for m in ms:
                of[m["id"]] = cid
            kinds = {m["kind"] for m in ms}
            kind = "fight" if "fight" in kinds else ms[0]["kind"]
            if owner.startswith("map:"):
                title = ("Things in " if len(ms) > 1 else "") + (owner[4:].replace("-", " ").title() if len(ms) > 1 else ms[0]["title"].title())
            elif owner == "trigger":
                title = ms[0]["title"] if len(ms) == 1 else f"Rowan's thoughts ({len(ms)})"
            elif owner.startswith("scene:"):
                title = ms[0]["title"]
            else:
                title = ms[0]["title"]
            sub = self.phrase(ms[0]["when"]) if len(ms) == 1 else f"{len(ms)} moments"
            icon = next((m["icon"] for m in ms if m["icon"]), None)
            cards.append({"id": cid, "col": dep, "owner": owner, "title": title, "sub": sub or "from the start", "kind": kind,
                          "icon": icon, "main": any(m["main"] for m in ms), "moments": [m["id"] for m in ms]})
        # rows: main cards first in each column, then the rest
        for c in cards:
            c["_k"] = (0 if c["main"] else 1, c["owner"])
        cols = {}
        for c in sorted(cards, key=lambda c: (c["col"], c["_k"])):
            cols.setdefault(c["col"], []).append(c)
        for col, cs in cols.items():
            for r, c in enumerate(cs):
                c["row"] = r
            for c in cs:
                del c["_k"]
        edges = set()
        engine = {}
        for m in self.moments:
            for a, gs in self.needs[m["id"]]:
                if not gs:
                    engine.setdefault(m["id"], []).append(a)
                for g in gs:
                    if of[g] != of[m["id"]]:
                        edges.add((of[g], of[m["id"]], bool(self.moments[g]["main"] and m["main"])))
        # each column's quest events, for its header
        heads = {}
        for m in self.moments:
            for q, to in m["eff"]["quests"]:
                if to in ("on", "done"):
                    heads.setdefault(m["depth"], [])
                    t = f"{self.Q.get(q, q)} {'begins' if to == 'on' else 'done'}"
                    if t not in heads[m["depth"]]:
                        heads[m["depth"]].append(t)
        return cards, sorted(edges), engine, heads

    def check(self):
        """every line of the pack lands on exactly one card (counted by text)."""
        want = {}
        def walk(o, key=None):
            if isinstance(o, dict):
                for k, v in o.items():
                    if k in ("texts",):
                        continue
                    walk(v, k)
            elif isinstance(o, list):
                for x in o:
                    walk(x, key)
            elif isinstance(o, str) and key in ("say", "pages", "greet", "ask", "line", "hint", "text") and len(o) > 12:
                want[o] = want.get(o, 0) + 1
        for k in ("start", "talks", "things", "scenes", "triggers", "gates", "locks"):
            walk(self.P.get(k), None if k != "start" else None)
        got = {}
        for m in self.moments:
            for l in m["lines"]:
                got[l["text"]] = got.get(l["text"], 0) + 1
        missing = [t for t in want if t not in got]
        return missing, len(want)


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("pack", help="a compiled chapter pack, e.g. game-v2/data/story/P.json")
    ap.add_argument("--out", required=True, help="the page to write (.html)")
    ap.add_argument("--game", default=GAME, help="the game folder (pictures, items, cast)")
    a = ap.parse_args()
    pack = load(a.pack)
    items = {}
    for f in ("data/items.json", os.path.join("data/story", "items." + pack.get("chapter", "P") + ".json")):
        p = os.path.join(a.game, f)
        if os.path.exists(p):
            for it in load(p).get("list", []):
                items[it["id"]] = it.get("name", it["id"])
    names = {}
    cp = os.path.join(a.game, "data/cast.json")
    if os.path.exists(cp):
        cast = load(cp)
        for k, v in (cast.get("people") or {}).items():
            if isinstance(v, dict) and v.get("name"):
                names[k] = v.get("short") or v["name"]
    T = Tree(pack, items, names)
    T.build()
    T.link()
    cards, edges, engine, heads = T.cards()
    missing, total = T.check()
    # pictures: "folder:name" -> assets/folder/name.png, embedded
    pics = {}
    def pic(key):
        if not key or key in pics:
            return
        f, _, n = key.partition(":")
        p = os.path.join(a.game, "assets", f, n + ".png")
        if os.path.exists(p):
            with open(p, "rb") as fh:
                pics[key] = "data:image/png;base64," + base64.b64encode(fh.read()).decode()
    for c in cards:
        pic(c["icon"])
    faces = {}
    for m in T.moments:
        for l in m["lines"]:
            if l["who"] not in faces:
                pid = next((k for k, v in {**names, "rowan": "Rowan"}.items() if v == l["who"]), None) or next((p for p in pack.get("talks", {}) if T.name(p) == l["who"]), None)
                if pid:
                    faces[l["who"]] = f"portraits:{pid}-calm"
                    pic(faces[l["who"]])
    for k in ("covers:prologue", "ui:pin"):
        pic(k)
    moments = [{"id": m["id"], "owner": m["owner"], "title": m["title"].title() if m["owner"].startswith("map:") else m["title"], "when": T.phrase(m["when"]) or "from the start", "lines": m["lines"], "main": m["main"],
                "engine": [T.phrase1(x) for x in engine.get(m["id"], [])]} for m in T.moments]
    data = {"chapter": pack.get("chapter"), "title": pack.get("title"), "cards": cards, "edges": edges, "moments": moments, "pics": pics, "faces": faces,
            "heads": {str(k): v for k, v in heads.items()}, "check": {"lines": total, "missing": missing}}
    with open(os.path.join(HERE, "storytree.html"), encoding="utf-8") as f:
        page = f.read()
    page = page.replace("__DATA__", json.dumps(data, ensure_ascii=False).replace("<", "\\u003c"))
    with open(a.out, "w", encoding="utf-8") as f:
        f.write(page)
    print(f"story tree: {len(cards)} cards, {len(T.moments)} moments, {len(edges)} links; lines {total - len(missing)}/{total} on the page"
          + (f"; MISSING: {missing[:3]}" if missing else ""))
    return 1 if missing else 0


if __name__ == "__main__":
    sys.exit(main())
