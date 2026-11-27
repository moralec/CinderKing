"""The box measure (design D5): does a page fit the conversation box?

Mirrors the LAST definitions of Talk.rows and Talk.draw in the build's js/talkbox.js (card CK-148's long-page block):
the name is row 1; the rows that start beside the 48 px face are ceil((48 - 1) / 11), the rest use the whole box;
22 letters beside the face, 29 below it or without one; a continuation row loses one letter (it is indented);
sentences split on .!? and a sentence that starts lowercase is joined back to the one before.
Box height: 6 + max(face, rows * 11) + 8 + replies * 14 + 2 (no replies: max(44, 6 + max(face, rows * 11) + 8)),
and the box top 140 - h must be >= 2; a page too tall with the face is drawn without it (the game drops the face).

Model "v1" is the build before CK-148 (no long-page block): narrow rows all the way down and no face drop. It is used
only to tell whether a build needs the long-page code (D6).
"""
import math
import re

# The numbers of js/talkbox.js (Talk.FACE, LH, GAP, IND, CW, BOTTOM); read_constants() takes them from a build.
DEFAULTS = {"FACE": 48, "LH": 11, "GAP": 14, "IND": 8, "CW": 8, "BOTTOM": 140}
MIN_TOP = 2          # Talk.draw redraws without the face when y0 < 2
REPLY_X = 16         # replies are drawn at x = 16 in a box 248 wide: 29 letters
FX = 9               # the face's left edge
WIDE = 232           # the width below the face or without one

_SENT = re.compile(r'[^.!?]+[.!?]+["\')]*|[^.!?]+$')


def read_constants(talkbox_js_text):
    """Talk's numbers from a build's js/talkbox.js, so a new box size changes the measure (design: 'Not in this design')."""
    k = dict(DEFAULTS)
    m = re.search(r'FACE:\s*(\d+),\s*LH:\s*(\d+),\s*GAP:\s*(\d+),\s*IND:\s*(\d+),\s*CW:\s*(\d+),\s*BOTTOM:\s*(\d+)', talkbox_js_text or '')
    if m:
        k.update(zip(["FACE", "LH", "GAP", "IND", "CW", "BOTTOM"], map(int, m.groups())))
    return k


def sentences(said):
    parts = _SENT.findall(str(said)) or [str(said)]
    out = []
    for p in parts:
        s = p.strip()
        if not s:
            continue
        if out and re.match(r'[a-z]', s):     # "On the house... this once." stays one sentence
            out[-1] += ' ' + s
        else:
            out.append(s)
    return out


def rows(said, width, wide=None, n=None, k=DEFAULTS):
    """Talk.rows(said, width, wide, n): the first n rows use `width`, the rest `wide`. Returns [(text, indent)]."""
    wide = wide or width
    n = 10 ** 9 if n is None else n
    out = []

    def lim(first):
        return math.floor((width if len(out) < n else wide) / k["CW"]) - (0 if first else k["IND"] // k["CW"])

    for sen in sentences(said):
        line, first = '', True
        for w in sen.split():
            if line and len(line + ' ' + w) > lim(first):
                out.append((line, not first))
                line, first = w, False
            else:
                line = line + ' ' + w if line else w
        out.append((line, not first))
    return out


def measure(said, name=None, face=False, replies=0, model="v2", k=DEFAULTS):
    """One drawing of a page: rows, box height, top. `name` is the speaker shown on row 1 (None: narration)."""
    F, LH = k["FACE"], k["LH"]
    tx = FX + F + 7 if face else 12
    if model == "v2":
        beside = math.ceil((F - 1) / LH) if face else 10 ** 9
        said_rows = rows(said, 244 - tx, WIDE, beside - (1 if name else 0), k)
    else:
        said_rows = rows(said, 244 - tx, None, None, k)
    all_rows = ([(name, False)] if name else []) + said_rows
    head = max(F if face else 0, len(all_rows) * LH)
    top = 6 + head + 8
    h = top + replies * k["GAP"] + 2 if replies else max(44, 6 + head + 8)
    return {"rows": [r[0] for r in all_rows], "h": h, "y0": k["BOTTOM"] - h, "face": face}


def fit(said, name=None, face=False, replies=0, model="v2", k=DEFAULTS):
    """'ok' (fits as drawn), 'face-dropped' (fits only without the face: a warning) or 'fail' (fits neither way).
    Returns (verdict, measure of the drawing the game would show)."""
    m = measure(said, name, face, replies, model, k)
    if m["y0"] >= MIN_TOP:
        return "ok", m
    if face and model == "v2":            # Talk.draw(ui, true): the game drops the face
        m2 = measure(said, name, False, replies, model, k)
        return ("face-dropped" if m2["y0"] >= MIN_TOP else "fail"), m2
    return "fail", m


def reply_fits(say, k=DEFAULTS):
    """A reply is one row at x = 16: at most 29 letters."""
    return len(say) <= (248 - REPLY_X) // k["CW"]


def suggest_split(said, name=None, face=False, replies=0, k=DEFAULTS):
    """The fewest pages, cut between sentences (the words are kept), that each fit with the face. Only the last page
    carries the replies, so pages are filled from the end: the last page takes as many closing sentences as fit with
    the replies, the pages before it as many as fit without. None when one sentence cannot fit."""
    sens = sentences(said)
    pages, cur, n = [], [], replies
    for s in reversed(sens):
        trial = [s] + cur
        if fit(' '.join(trial), name, face, n, "v2", k)[0] == "ok":
            cur = trial
            continue
        if not cur:
            return None
        pages.insert(0, ' '.join(cur))
        cur, n = [s], 0
        if fit(s, name, face, 0, "v2", k)[0] != "ok":
            return None
    if cur:
        pages.insert(0, ' '.join(cur))
    return pages
