"""The script as quotable text, and coverage (design: "The script stays the author's", D2).

The compiler never parses the script's prose. It reads it only as the set of quotable text: markup removed
(**...**, *...*, **[...]**), hard line-wraps joined, and, for coverage, parentheticals at the end of a span dropped.
Two marks: [[OPEN: ...]] (undecided text: quoting it is a hold) and a line written twice is one line, owned by its
first scene.

Coverage: every speech span (opened by **<speaker>:** where the speaker is a person's name or short name, running to
the next marker, a reserved label or the end of the paragraph or list item) and every italic narration span (italics
that are not a title of story/titles.json) of the scenes a sheet covers must be quoted, generated, deferred or omitted.
"""
import difflib
import re

RESERVED = {"Journal", "Gates", "Choice", "Then", "Needs", "Needs, new in the game"}   # labels, never speakers
_OPEN = re.compile(r'\[\[OPEN:\s*(.*?)\]\]', re.S)
_TOKEN = re.compile(r'\*\*(.+?)\*\*|(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)')
_PLAIN_LABEL = re.compile(r'\b(Choice|Then):')     # plain-text labels that end a speech span ("... lad? Choice: [...]")
_SCENE = re.compile(r'^##\s+Scene\s+(\d+)\b')
O1, O2 = '', ''                         # private-use marks around open text while reading


def norm(s):
    return ' '.join(str(s).split())


class Segment:
    """A piece of quotable text: markup gone, its open ranges remembered."""
    def __init__(self, scene, line, raw):
        self.scene, self.line = scene, line
        text, opens = '', []
        start = None
        for ch in raw:
            if ch == O1:
                start = len(text)
            elif ch == O2:
                opens.append((start, len(text)))
            else:
                text += ch
        self.text, self.opens = text, opens


class Span:
    def __init__(self, scene, line, kind, text, speaker=None):
        self.scene, self.line, self.kind, self.text, self.speaker = scene, line, kind, text, speaker

    def __repr__(self):
        return f"Span(scene {self.scene}, line {self.line}, {self.kind}, {self.text!r})"


class Script:
    def __init__(self, text):
        text = _OPEN.sub(lambda m: O1 + m.group(1) + O2, text)
        self.logical = []           # (scene or None, first physical line, text with markup)
        scene, buf, first = None, [], 0

        def flush():
            if buf:
                self.logical.append((scene, first, ' '.join(buf)))
            buf.clear()

        for n, line in enumerate(text.split('\n'), 1):
            s = line.strip()
            m = _SCENE.match(s)
            if m:
                flush()
                scene = int(m.group(1))
            if not s:
                flush()
                continue
            if s.startswith('#') or s.startswith('- ') or s == '---':
                flush()                       # a heading, a list item: a new paragraph
            if not buf:
                first = n
            buf.append(s)
            if s.startswith('#') or s == '---':
                flush()
        flush()
        self.segments = []
        for sc, ln, t in self.logical:
            for kind, txt in self._tokens(t):
                for piece in _PLAIN_LABEL.split(txt) if kind == 'plain' else [txt]:
                    if piece in ('Choice', 'Then'):
                        continue
                    p = norm(piece)
                    if p:
                        self.segments.append(Segment(sc, ln, p))
        self.scenes = sorted({s for s, _, _ in self.logical if s is not None})
        self.sources = []           # further quotable texts (add): quotes only, never coverage

    def add(self, other, name):
        """Make another text quotable too (story/BOOKS.md beside the chapter's script). Its segments are searched after
        the script's own, with no scene; coverage (spans, scenes) stays the script's."""
        for seg in other.segments:
            seg.scene = None
            self.segments.append(seg)
        self.sources.append(name)
        return self

    @staticmethod
    def _tokens(t):
        """('bold' | 'italic' | 'plain', text) in order."""
        out, pos = [], 0
        for m in _TOKEN.finditer(t):
            if m.start() > pos:
                out.append(('plain', t[pos:m.start()]))
            if m.group(1) is not None:
                inner = m.group(1)
                if inner.startswith('[') and inner.endswith(']'):
                    inner = inner[1:-1]          # a choice: **[Seen anything of Orwyn's?]**
                out.append(('bold', inner))
            else:
                out.append(('italic', m.group(2)))
            pos = m.end()
        if pos < len(t):
            out.append(('plain', t[pos:]))
        return out

    # --- quotes -------------------------------------------------------------------------------------------------

    def find(self, quote):
        """('quote', scene) when the text is in the script; ('hold', scene) when it is only there through an
        [[OPEN: ...]] mark; ('missing', None) otherwise. The scene is the first one it is found in (its owner)."""
        q = norm(quote)
        held = None
        if not q:
            return ('missing', None)
        for seg in self.segments:
            i = seg.text.find(q)
            while i >= 0:
                j = i + len(q)
                if any(a < j and i < b for a, b in seg.opens):
                    held = held or ('hold', seg.scene)
                else:
                    return ('quote', seg.scene)
                i = seg.text.find(q, i + 1)
        return held or ('missing', None)

    def closest(self, quote):
        """The script text most like a wrong quote, and its scene, for the error line (D12)."""
        q = norm(quote)
        best, where, score = None, None, 0.0
        for seg in self.segments:
            sens = re.findall(r'[^.!?]+[.!?]+["\')]*|[^.!?]+$', seg.text) or [seg.text]
            sens = [s.strip() for s in sens if s.strip()]
            cands = {seg.text}
            for a in range(len(sens)):
                for b in range(a + 1, min(len(sens), a + 5) + 1):
                    cands.add(' '.join(sens[a:b]))
            for c in cands:
                r = difflib.SequenceMatcher(None, q, c).ratio()
                if r > score:
                    best, where, score = c, seg.scene, r
        return best, where

    # --- spans and coverage -------------------------------------------------------------------------------------

    def spans(self, scenes, speakers, titles):
        """The speech and narration spans of the given scenes."""
        out = []
        titles = {norm(t) for t in titles}
        for sc, ln, t in self.logical:
            if sc not in scenes:
                continue
            cur = None
            for kind, txt in self._tokens(t):
                clean = txt.replace(O1, '').replace(O2, '')
                if kind == 'bold':
                    if cur:
                        out.append(cur)
                        cur = None
                    m = re.match(r'^(.+):$', clean.strip())
                    if m and m.group(1) not in RESERVED and m.group(1) in speakers:
                        cur = Span(sc, ln, 'speech', '', m.group(1))
                    continue
                if kind == 'italic' and norm(clean) not in titles:
                    out.append(Span(sc, ln, 'narration', norm(clean)))
                if cur:
                    if kind == 'plain':
                        parts = _PLAIN_LABEL.split(clean)
                        cur.text = norm(cur.text + ' ' + parts[0])
                        if len(parts) > 1:           # "Choice:" ends the span
                            out.append(cur)
                            cur = None
                    else:
                        cur.text = norm(cur.text + ' ' + clean)
            if cur:
                out.append(cur)
        return [s for s in out if s.text]


def uncovered(span_text, placed):
    """What is left of a span once every placed string is taken out, with parentheticals at the end of each left
    piece dropped ("(kept)", "(the shield)"). Empty list = covered."""
    t = span_text
    covered = [False] * len(t)
    for p in placed:
        p = norm(p)
        if not p:
            continue
        i = t.find(p)
        while i >= 0:
            for k in range(i, i + len(p)):
                covered[k] = True
            i = t.find(p, i + 1)
    pieces, cur = [], ''
    for ch, c in zip(t, covered):
        if c:
            if cur:
                pieces.append(cur)
            cur = ''
        else:
            cur += ch
    if cur:
        pieces.append(cur)
    left = []
    for piece in pieces:
        s = piece.strip()
        while True:
            # a note at the end of a piece, or at its start (the end of the line just before it: "... dear. (kept) The")
            s2 = re.sub(r'\([^()]*\)[\s.,;:!?]*$', '', s).strip()
            s2 = re.sub(r'^[\s.,;:!?]*\([^()]*\)', '', s2).strip()
            s2 = s2.strip(' .,;:!?-')
            if s2 == s:
                break
            s = s2
        if re.search(r'[A-Za-z0-9]', s):
            left.append(s)
    return left
