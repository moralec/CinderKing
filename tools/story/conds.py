"""Conditions (design D3; engine v2 DESIGN 5.1): a fixed vocabulary plus a flag registry.

Forms: chapter-N, done:<quest>, active:<quest>, stage:<quest>:<n>, stage:<quest>:<a>-<b>, and plain flags; engine v2
adds not:<condition>, has:<item>, used:<id>, armed and gold:<n>. A plain flag must be in story/flags.json (with what
sets it) or be set by an events.set-flag in the sheet, so a typo fails. evaluate() answers a condition against an engine
state exactly as engine/core/cond.js does; tools/story/tests/cond-vectors.json holds the cases both must pass.
"""
import difflib
import itertools
import re

_FORMS = [
    ("chapter", re.compile(r'^chapter-(\d+)$')),
    ("done", re.compile(r'^done:([a-z0-9.-]+)$')),
    ("active", re.compile(r'^active:([a-z0-9.-]+)$')),
    ("stage", re.compile(r'^stage:([a-z0-9.-]+):(\d+)(?:-(\d+))?$')),
    ("has", re.compile(r'^has:([a-z0-9.-]+)$')),
    ("used", re.compile(r'^used:([a-z0-9.-]+)$')),
    # what the game has shown (state.seen.ids); a book chapter read to its end is book:<book>.<n> (card V2SE, play notes 9 Dec #4)
    ("seen", re.compile(r'^seen:([a-z0-9][a-z0-9:.-]*)$')),
    ("gold", re.compile(r'^gold:(\d+)$')),
]
# an id may hold dots: a reply's id does (orwyn.wardens), and a later condition may name one (design compiler-any-game, fixed ids)
QUEST_FORMS = ("done", "active", "stage")
_FLAG = re.compile(r'^[a-z0-9][a-z0-9-]*$')


def parse(cond):
    """('chapter', n) | ('done', q) | ('active', q) | ('stage', q, a, b) | ('flag', name) | ('not', inner) |
    ('has', item) | ('used', id) | ('armed',) | ('gold', n); ValueError for a bad form."""
    if not isinstance(cond, str):
        raise ValueError(f'{cond!r} is not a condition (a condition is a string)')
    s = cond
    if s == "armed":
        return ("armed",)
    if s == "hurt":         # below full HP (card V2HC; Pella's cider, the author 30 Nov)
        return ("hurt",)
    if s.startswith("not:"):
        return ("not", parse(s[4:]))
    for kind, rx in _FORMS:
        m = rx.match(s)
        if m:
            if kind in ("chapter", "gold"):
                return (kind, int(m.group(1)))
            if kind == "stage":
                a = int(m.group(2))
                b = int(m.group(3)) if m.group(3) is not None else a
                return ("stage", m.group(1), a, b)
            return (kind, m.group(1))
    if ':' in s or not _FLAG.match(s):
        raise ValueError(f'"{s}" is not a condition (forms: chapter-N, done:<quest>, active:<quest>, '
                         f'stage:<quest>:<n>, stage:<quest>:<a>-<b>, not:<condition>, has:<item>, used:<id>, seen:<id>, '
                         f'armed, gold:<n>, or a flag in story/flags.json)')
    return ("flag", s)


def base(p):
    """The parsed condition under any not: wrappers."""
    while p[0] == "not":
        p = p[1]
    return p


def check(cond, quests, flags, items=None, used_ids=None):
    """Problems with a condition (empty list = fine). quests: {id: number of steps}; flags: set of registered flags;
    items / used_ids (optional): the known item ids for has:, and the ids of once-objects and once-triggers for used:.
    A list of conditions (all must hold, as the pack writes them) is checked one by one."""
    if isinstance(cond, list):
        if not cond:
            return ["an empty list is not a condition"]
        return [e for c in cond for e in check(c, quests, flags, items, used_ids)]
    try:
        p = base(parse(cond))
    except ValueError as e:
        return [str(e)]
    if p[0] == "has" and items is not None and p[1] not in items:
        return [f'"{cond}": no item "{p[1]}"']
    if p[0] == "used" and used_ids is not None and p[1] not in used_ids:
        return [f'"{cond}": no one-time object or trigger "{p[1]}"']
    if p[0] in QUEST_FORMS and p[1] not in quests:
        close = difflib.get_close_matches(p[1], list(quests), 1)
        return [f'"{cond}": no quest "{p[1]}"' + (f' (closest: "{close[0]}")' if close else '')]
    if p[0] == "stage":
        n = quests[p[1]]
        if not (0 <= p[2] <= p[3] < n):
            return [f'"{cond}": stages run 0-{n - 1} while "{p[1]}" is on ({n} steps), and a <= b']
    if p[0] == "flag" and p[1] not in flags:
        close = difflib.get_close_matches(p[1], sorted(flags), 1)
        return [f'"{cond}" is not a flag in story/flags.json' + (f' (closest: "{close[0]}")' if close else '')]
    return []


# --- states, for the worst case of replies shown at once (D5) and for reading the logic -----------------------------

def _holds(p, state):
    if p[0] == "not":
        b = base(p)
        if b[0] in QUEST_FORMS:
            neg = sum(1 for x in _nots(p)) % 2
            return _holds(b, state) != bool(neg)
        return True                        # worst case, as for flags
    if p[0] not in QUEST_FORMS:
        return True                        # worst case: every flag, chapter, item and gold reached
    st = state[p[1]]
    if p[0] == "done":
        return st == "done"
    if p[0] == "active":
        return isinstance(st, int)
    return isinstance(st, int) and p[2] <= st <= p[3]


def _nots(p):
    while p[0] == "not":
        yield p
        p = p[1]


def holds(cond, state):
    if isinstance(cond, list):
        return all(holds(c, state) for c in cond)
    return cond is None or _holds(parse(cond), state)


def flat(conds):
    """The single conditions of a list of `when`s, each None, a condition or a list of them (all must hold)."""
    out = []
    for c in conds:
        out += flat(c) if isinstance(c, list) else [c]
    return out


def states(conds, quests):
    """Every combination of the named quests' states: 'off' (not yet given), a stage 0..n-1 while on, 'done'."""
    names = sorted({base(parse(c))[1] for c in flat(conds) if c and base(parse(c))[0] in QUEST_FORMS})
    choices = [["off"] + list(range(quests.get(q, 1))) + ["done"] for q in names]
    for combo in itertools.product(*choices):
        yield dict(zip(names, combo))


def most_at_once(item_conds, quests, given=None):
    """The most items that can show together (items: their `when` or None), in states where `given` holds.
    Replies with stage:q:1-3 and stage:q:4 never show together, so they count once."""
    conds = [c for c in item_conds if c] + ([given] if given else [])
    best = None
    for st in states(conds, quests):
        if given and not holds(given, st):
            continue
        n = sum(1 for c in item_conds if holds(c, st))
        best = n if best is None else max(best, n)
    return len(item_conds) if best is None else best


def words(cond, quest_names=None, flags=None, hero="the hero"):
    """A condition in words, for the readable play (D10). hero: the hero's name, as the game folder gives it."""
    if cond is None:
        return "Otherwise (no condition)"
    if isinstance(cond, list):
        return "; and ".join(words(c, quest_names, flags, hero) for c in cond)
    p = parse(cond)
    qn = lambda q: (quest_names or {}).get(q, q)
    if p[0] == "not":
        return f"Unless: {words(cond[4:], quest_names, flags, hero)}"
    if p[0] == "has":
        return f"While {hero} has {p[1]} ({cond})"
    if p[0] == "used":
        return f"Once {p[1]} has been used ({cond})"
    if p[0] == "seen":
        return f"Once the game has shown {p[1]} ({cond})"
    if p[0] == "armed":
        return f"While {hero} wears a weapon (armed)"
    if p[0] == "hurt":
        return f"While {hero} is below full HP (hurt)"
    if p[0] == "gold":
        return f"While {hero} has at least {p[1]} gold ({cond})"
    if p[0] == "chapter":
        return f"Once Chapter {p[1]} has begun ({cond})"
    if p[0] == "done":
        return f"After {qn(p[1])} is done ({cond})"
    if p[0] == "active":
        return f"While {qn(p[1])} is on ({cond})"
    if p[0] == "stage":
        span = f"step {p[2]}" if p[2] == p[3] else f"steps {p[2]}-{p[3]}"
        return f"While {qn(p[1])} is at {span} ({cond})"
    what = ((flags or {}).get(p[1]) or {}).get("what")
    return f"Once {p[1]}" + (f": {what}" if what else "")


# --- the engine's answer (engine/core/cond.js), for the shared vectors ------------------------------------------

def evaluate(when, state, quests=None):
    """True when `when` (None, a condition, or a list that must all hold) holds in an engine state
    {flags, quests: {id: {stage, done}}, used, gold, bag, hero: {worn}}. quests: the pack's quests (for chapter-N)."""
    if when is None or when == []:
        return True
    if isinstance(when, list):
        return all(evaluate(c, state, quests) for c in when)
    return _eval(parse(when), state, quests)


def _eval(p, state, quests):
    kind = p[0]
    q = state["quests"].get(p[1]) if kind in QUEST_FORMS else None
    if kind == "flag":
        return p[1] in state["flags"]
    if kind == "done":
        return bool(q) and bool(q.get("done"))
    if kind == "active":
        return bool(q) and not q.get("done")
    if kind == "stage":
        return bool(q) and not q.get("done") and p[2] <= q["stage"] <= p[3]
    if kind == "chapter":
        if quests is None:
            raise ValueError(f'condition "chapter-{p[1]}" needs the pack\'s quests')
        for qid, d in quests.items():
            if d.get("kind") == "main" and d.get("chapter") == p[1]:
                st = state["quests"].get(qid)
                if st and (st["stage"] > 0 or st.get("done")):
                    return True
        return False
    if kind == "not":
        return not _eval(p[1], state, quests)
    if kind == "has":
        return state["bag"].get(p[1], 0) > 0 or p[1] in state["hero"]["worn"].values()
    if kind == "used":
        return p[1] in state["used"]
    if kind == "seen":
        return p[1] in ((state.get("seen") or {}).get("ids") or [])
    if kind == "armed":
        return bool(state["hero"]["worn"].get("weapon"))
    if kind == "hurt":
        return bool(state["hero"].get("hurt"))     # the simulator's hero is at full HP unless a test says otherwise
    if kind == "gold":
        return state["gold"] >= p[1]
    raise ValueError(f"unknown condition form {kind}")
