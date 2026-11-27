"""The Phaser emitter (design D7): today's data layout, written as line edits.

data/world.json keeps its layout: one person a line under "npcs"; quests as lists under quests.main / quests.side
(found by id), each a header line, one line per step, a closing line; quest_items one per line; "closed" on one line.
data/journal.json: quests.<id> is a block of one page a line. Each edit is the file, the exact old lines and the exact
new lines, so a card's data step can say "replace these lines by these". The patched copies are loaded to prove they
are valid JSON.

Merging a person's lists (D4): the chapter's entries come first (already ordered by the compiler: later scene first),
then the build's entries the chapter does not own, kept in their order; an entry with no "when" goes last. A build entry
the chapter owns (listed in story/sheets/<chapter>.owned.json) or one with the same condition as an emitted entry is
replaced. Ownership is kept in that sidecar, not in the entries: CK-148's data carries no "chapter" key.
"""
import difflib
import json
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
DELETE = object()      # a sheet null: remove the field


def dumps(obj, ascii_):
    return json.dumps(obj, ensure_ascii=ascii_)


# --- the build ---------------------------------------------------------------------------------------------------

class Build:
    def __init__(self, folder):
        self.folder = folder
        self.world_text = self._read("data/world.json")
        self.journal_text = self._read("data/journal.json")
        self.world = json.loads(self.world_text)
        self.journal = json.loads(self.journal_text)
        try:
            self.portraits = set(json.loads(self._read("data/portraits.json")).get("people", []))
        except (OSError, ValueError):
            self.portraits = set()
        self.ascii = '\\u' in self.world_text          # keep the build's escaping
        self.check_schema()

    def _read(self, rel):
        with open(os.path.join(self.folder, rel), encoding="utf-8") as f:
            return f.read()

    def js(self, rel):
        try:
            return self._read(rel)
        except OSError:
            return ""

    def check_schema(self):
        """Refuse a build older than this emitter supports: it needs npcs, quest_items, quests.main/side and the
        conversation box of CK-96 (js/talkbox.js with Talk.tree)."""
        w = self.world
        missing = [k for k in ("npcs", "quest_items", "quests") if k not in w]
        if missing or not isinstance(w.get("quests"), dict) or "main" not in w["quests"]:
            raise SystemExit(f"build {self.folder}: data/world.json lacks {missing or ['quests.main']}; "
                             "this emitter supports builds from CK-96 on")
        if "tree(" not in self.js("js/talkbox.js"):
            raise SystemExit(f"build {self.folder}: no conversation box (js/talkbox.js Talk.tree); "
                             "this emitter supports builds from CK-96 on")
        if "quests" not in self.journal:
            raise SystemExit(f"build {self.folder}: data/journal.json has no \"quests\"")

    def talk_schema(self):
        """'list' when some person's talk is already a list (CK-148 on), else 'object'."""
        return "list" if any(isinstance(n.get("talk"), list) for n in self.world["npcs"]) else "object"

    def npc(self, pid):
        return next((n for n in self.world["npcs"] if n["id"] == pid), None)

    def quest(self, qid):
        for lst in self.world["quests"].values():
            for q in lst:
                if q["id"] == qid:
                    return q
        return None

    def quest_lengths(self):
        return {q["id"]: len(q.get("steps", [])) for lst in self.world["quests"].values() for q in lst}

    def item(self, iid):
        return next((i for i in self.world["quest_items"] if i["id"] == iid), None)

    def speakers(self):
        out = set()
        for n in self.world["npcs"]:
            out.add(n["name"])
            if n.get("short"):
                out.add(n["short"])
        return out


def detect(build, path=None):
    """Which capabilities.json features the build has: {feature: True/False}, plus the 'does' texts."""
    with open(path or os.path.join(HERE, "capabilities.json"), encoding="utf-8") as f:
        caps = json.load(f)["features"]
    have = {}
    for name, c in caps.items():
        d = c.get("detect")
        have[name] = bool(d and re.search(d["regex"], build.js(d["file"])))
    return have, {k: v["does"] for k, v in caps.items()}


# --- merging -----------------------------------------------------------------------------------------------------

def ordered_merge(base, changes):
    """base: a dict (the build's); changes: an ordered list of (key, value or DELETE).
    Existing keys keep their place; a new key goes just before the next key of `changes` (in its order) that the
    build has, or at the end. Removed keys go. (CK-148: "before" lands before "found_all"; "received" before "pages".)"""
    keys = list(base.keys())
    vals = dict(base)
    order = [k for k, _ in changes]
    for i, (k, v) in enumerate(changes):
        if v is DELETE:
            continue
        if k not in vals:
            nxt = next((n for n in order[i + 1:] if n in vals and n in keys), None)
            keys.insert(keys.index(nxt) if nxt else len(keys), k)
        vals[k] = v
    for k, v in changes:
        if v is DELETE and k in vals:
            keys.remove(k)
            del vals[k]
    return {k: vals[k] for k in keys}


def cond_of(entry):
    """The condition of a talk or after entry: its "when", or "done:<q>" for the old "done" form, or None."""
    if "when" in entry:
        return entry["when"]
    if "done" in entry:
        return "done:" + entry["done"]
    return None


def merge_entries(chapter, build_entries, owned_conds):
    """D4: chapter entries (ordered), then the build's entries it does not own; an entry with no condition last."""
    emitted = {cond_of(e) for e in chapter}
    kept = [e for e in build_entries if cond_of(e) not in emitted and cond_of(e) not in owned_conds]
    with_cond = [e for e in chapter if cond_of(e) is not None] + [e for e in kept if cond_of(e) is not None]
    without = [e for e in chapter if cond_of(e) is None] or [e for e in kept if cond_of(e) is None]
    replaced = [e for e in build_entries if e not in kept]
    return with_cond + without, kept, replaced


# --- the line model ----------------------------------------------------------------------------------------------

class Lines:
    """A data file as lines, with the edits made to it (old and new lines, 1-based line numbers of the build)."""
    def __init__(self, name, text):
        self.name, self.lines, self.edits = name, text.split('\n'), []

    def section(self, header):
        """The line indexes of a top-level list: from the line after `header` to before its closing line."""
        # any indentation (the model's builds re-indent data/world.json; 27 Nov): the header found by its text, closed at the next line
        # that is only a ']' at the header's own indentation
        i = next(k for k, l in enumerate(self.lines) if l.strip() == header.strip())
        ind = len(self.lines[i]) - len(self.lines[i].lstrip())
        j = i + 1
        while not re.match(r'^\s{%d,%d}\][,]?$' % (max(1, ind - 1), ind + 1), self.lines[j]):
            j += 1
        return i + 1, j

    def edit(self, start, old_count, new_lines, what):
        old = self.lines[start:start + old_count]
        if old != new_lines:
            self.edits.append({"file": self.name, "what": what, "line": start + 1, "old": old, "new": new_lines})

    def sorted_edits(self):
        return sorted(self.edits, key=lambda e: e["line"])

    def patched(self):
        out = list(self.lines)
        for e in sorted(self.edits, key=lambda e: e["line"], reverse=True):
            out[e["line"] - 1:e["line"] - 1 + len(e["old"])] = e["new"]
        return '\n'.join(out)


def _split_comma(line):
    s = line.rstrip()
    return (s[:-1], ',') if s.endswith(',') else (s, '')


def _obj_line(line):
    indent = line[:len(line) - len(line.lstrip())]
    body, comma = _split_comma(line.strip())
    return indent, json.loads(body), comma


# --- the emitter -------------------------------------------------------------------------------------------------

TALK_ORDER = ["when", "greet", "mood", "replies"]
REPLY_ORDER = ["say", "mood", "when", "leave", "pages"]
AFTER_ORDER = ["when", "lines"]


def canonical(d, order):
    """Emitted entries take a fixed key order (the order of CK-148's hand-made data)."""
    return {k: d[k] for k in order if k in d}


def emit(build, model, owned=None):
    """Apply the compiled chapter `model` to the build. Returns (world Lines, journal Lines, owned list, notes)."""
    W = Lines("data/world.json", build.world_text)
    J = Lines("data/journal.json", build.journal_text)
    A = build.ascii
    owned = owned or []
    owned_out, notes = [], []

    # people: one line each
    a, b = W.section(' "npcs": [')
    for pid, ch in model.get("people", {}).items():
        idx = next((k for k in range(a, b) if W.lines[k].startswith(f'   {{"id": "{pid}"')), None)
        if ch.get("new") is not None and idx is None:
            prev_i, prev = b - 1, W.lines[b - 1]
            newp = {"id": pid}
            newp.update(ch["new"])
            for f, k in (("talk", "talk"), ("after", "after"), ("lines", "lines")):
                if ch.get(f) is not None:
                    newp[k] = ch[f]
            W.edit(prev_i, 1, [prev.rstrip(',') + ',', '   ' + dumps(newp, A)], f"new person {pid}")
            continue
        if idx is None:
            raise SystemExit(f"person {pid} is not in the build's npcs")
        indent, obj, comma = _obj_line(W.lines[idx])
        changes = []
        if ch.get("lines") is not None:
            changes.append(("lines", ch["lines"]))
        for field in ("talk", "after"):
            entries = ch.get(field)
            if entries is None:
                continue
            order = TALK_ORDER if field == "talk" else AFTER_ORDER
            chap = []
            for e in entries:
                e = canonical(e, order)
                if field == "talk":
                    e["replies"] = [canonical(r, REPLY_ORDER) for r in e.get("replies", [])]
                chap.append(e)
            old = obj.get(field)
            old_list = [] if old is None else (old if isinstance(old, list) else [old])
            mine = {o["when"] for o in owned if o["npc"] == pid and o["field"] == field}
            merged, kept, replaced = merge_entries(chap, old_list, mine)
            if kept:
                notes.append(f"{pid}.{field}: {len(kept)} build entr{'y' if len(kept) == 1 else 'ies'} kept after the "
                             f"chapter's ({', '.join(str(cond_of(e)) for e in kept)})")
            if replaced:
                notes.append(f"{pid}.{field}: replaced build entr{'y' if len(replaced) == 1 else 'ies'} "
                             f"({', '.join(str(cond_of(e)) for e in replaced)})")
            changes.append((field, merged))
            owned_out += [{"npc": pid, "field": field, "when": cond_of(e)} for e in chap]
        new_obj = ordered_merge(obj, changes)
        W.edit(idx, 1, [indent + dumps(new_obj, A) + comma], f"person {pid}")

    # quests: header line, one line per step, closing line
    for qid, qc in model.get("quests", {}).items():
        _emit_quest(W, build, qid, qc, A)

    # quest items: one per line; new ones at the end of the list (the old last line gets its comma)
    a, b = W.section(' "quest_items": [')
    added = []
    for iid, fields in model.get("items", {}).items():
        idx = next((k for k in range(a, b) if W.lines[k].startswith(f'   {{"id": "{iid}"')), None)
        if idx is None:
            body = {"id": iid}
            body.update({k: v for k, v in fields if v is not DELETE})
            added.append('   ' + dumps(body, A))
        else:
            indent, obj, comma = _obj_line(W.lines[idx])
            W.edit(idx, 1, [indent + dumps(ordered_merge(obj, fields), A) + comma], f"quest item {iid}")
    if added:
        last = W.lines[b - 1]
        new = [last.rstrip(',') + ','] + [l + ',' for l in added[:-1]] + added[-1:]
        W.edit(b - 1, 1, new, "new quest item(s) " + ", ".join(json.loads(l)["id"] for l in added))

    # gates: the "closed" list, one line
    if model.get("gates"):
        idx = next(k for k, l in enumerate(W.lines) if l.startswith(' "closed": ['))
        body, comma = _split_comma(W.lines[idx][len(' "closed": '):])
        closed = json.loads(body)
        for g in model["gates"]:
            e = next((c for c in closed if c.get("zone") == g["zone"] and c.get("until") == g["until"]), None)
            if e is None:
                e = {"zone": g["zone"], "until": g["until"], "exits": {}}
                closed.append(e)
            e["exits"] = ordered_merge(e.get("exits", {}), list(g["exits"].items()))
            if g.get("opens") is not None:
                e["opens"] = g["opens"]
        W.edit(idx, 1, [' "closed": ' + dumps(closed, A) + comma], "closed roads")

    # journal: quests.<id> blocks
    for qid, pages in model.get("journal", {}).items():
        start = next((k for k, l in enumerate(J.lines) if l == f'  "{qid}": ['), None)
        new = [f'  "{qid}": ['] + [f'   {dumps(p, A)}' + (',' if i < len(pages) - 1 else '') for i, p in enumerate(pages)]
        if start is None:                      # a new quest's journal: after the last block of "quests"
            end = max(k for k, l in enumerate(J.lines) if l == '  ]')
            J.edit(end, 1, ['  ],'] + new + ['  ]'], f"journal {qid} (new)")
            continue
        end = start + 1
        while not re.match(r'^  \],?$', J.lines[end]):
            end += 1
        J.edit(start, end - start + 1, new + [J.lines[end]], f"journal {qid}")

    return W, J, owned_out, notes


def _emit_quest(W, build, qid, qc, A):
    a = next(k for k, l in enumerate(W.lines) if l.startswith(f'   {{"id": "{qid}"') and l.rstrip().endswith('"steps": ['))
    b = a + 1
    while not W.lines[b].startswith('    ]'):
        b += 1
    head_line = W.lines[a].strip()
    header = json.loads(head_line[:head_line.rindex('"steps": [')].rstrip().rstrip(',') + '}')
    steps = [json.loads(_split_comma(W.lines[k].strip())[0]) for k in range(a + 1, b)]
    close_body, close_comma = _split_comma(W.lines[b].strip())
    rest = close_body[1:].lstrip().lstrip(',').strip()          # after "]": , "reward": {...}}
    post = json.loads('{' + rest) if rest != '}' else {}
    header = ordered_merge(header, qc.get("set", []))
    for n, fields in sorted(qc.get("steps", {}).items()):
        if n < len(steps):
            steps[n] = ordered_merge(steps[n], fields)
        elif n == len(steps):
            steps.append({k: v for k, v in fields if v is not DELETE})
        else:
            raise SystemExit(f"quest {qid}: step {n} after the last step {len(steps) - 1}")
    new = ['   ' + dumps(header, A)[:-1] + ', "steps": [']
    new += ['     ' + dumps(s, A) + (',' if i < len(steps) - 1 else '') for i, s in enumerate(steps)]
    new.append('    ]' + (', ' + dumps(post, A)[1:] if post else '}') + close_comma)
    W.edit(a, b - a + 1, new, f"quest {qid}")


def diff_text(build, W, J):
    out = []
    for name, old, new in (("data/world.json", build.world_text, W.patched()), ("data/journal.json", build.journal_text, J.patched())):
        out += difflib.unified_diff(old.split('\n'), new.split('\n'), "build/" + name, "out/" + name, lineterm='')
    return '\n'.join(out) + '\n'
