#!/usr/bin/env python3
"""Card V2IP's data: the character sheet and the bookshelf in the inline frame (panel + bottom strip, board/designs/inline-all,
approved 29 Nov), and no "B back" words anywhere they are data (the author, 29 Nov: "Lets also remove any 'B: Back' messages as
this is universal").

Run from game-v2/ (or a copy) BEFORE queuing: python3 <this> . It adds layouts.character (the sheet) and layouts.book.bookshelf
(the shelf) with the inline values, leaving layouts.sheet and layouts.book.shelf as they are for today's code (a later tidy removes
them), adds texts.sheet's new words, sets texts.book.shelf to the capitals title, and empties the B words (texts.sheet.foot,
texts.book.open, texts.journal.back) and empties texts.book.hint ("B: close   </>: turn" on the open book's first spread). layouts.json and texts.json keep their own indent (read from the file).
Idempotent."""
import json, os, sys

root = sys.argv[1] if len(sys.argv) > 1 else '.'
lp, tp = os.path.join(root, 'data', 'layouts.json'), os.path.join(root, 'data', 'texts.json')
L, T = json.load(open(lp)), json.load(open(tp))
def indent_of(p):
    second = open(p).read().split("\n")[1]
    return len(second) - len(second.lstrip(" ")) or 2

L['character'] = {
  "note": "the character sheet inline (card V2IP, board/designs/inline-all 'Character', approved 29 Nov): the item screen's panel and strip (layouts.itemscreen), the capitals title, Rowan's face, level, HP and XP bars, the six scores and the four numbers; the strip says how far the next level is. No keys line (the author: B is universal)",
  "ground": "#d0d8c0", "panel": [4, 4, 312, 170], "strip": [4, 178, 312, 58], "title": [12, 12],
  "portrait": [14, 26], "portrait_back": "#3a3430", "frame": "#203020",
  "level": [92, 28], "bar_back": "#d0d4c4", "bar_edge": "#203020",
  "hp": {"label": [92, 44], "bar": [116, 45, 90, 6], "value": [214, 44], "ink": "#58a048", "low_ink": "#c84830", "low": 0.3},
  "xp": {"label": [92, 58], "bar": [116, 59, 90, 6], "value": [214, 58], "ink": "#e0b030"},
  "abilities": {"x": 14, "y": 100, "gap": 11, "order": ["str", "dex", "con", "int", "wis", "cha"]},
  "right": {"x": 150, "value_x": 246, "y": 100, "gap": 11, "order": ["attack", "damage", "ac", "speed"]},
  "lines": [[12, 186], [12, 200]]
}
L['book']['bookshelf'] = {
  "note": "the bookshelf inline (card V2IP, board/designs/inline-all 'The bookshelf'): the item screen's panel and strip, the capitals title, one row a book (cursor, its little cover, its title); the chosen book's line in the strip, up to three rows; no keys line",
  "ground": "#d0d8c0", "panel": [4, 4, 312, 170], "strip": [4, 178, 312, 58], "title": [12, 12],
  "cursor_x": 12, "icon_x": 24, "name_x": 38, "top": 34, "row": 16,
  "lines": [[12, 186], [12, 198], [12, 210]], "about_cols": 37
}
s = T['sheet']
s.setdefault('labels', {"attack": "Attack", "damage": "Damage", "ac": "Armor Class", "speed": "Speed"})
s.setdefault('speed_value', "{speed} ft")
s.setdefault('strip', "Level {level}. {left} XP to level {next}.")
s.setdefault('strip_max', "Level {level}.")
s['foot'] = ""
T['book']['shelf'] = "THE BOOKSHELF"
T['book']['open'] = ""
T['book']['hint'] = ""
T['journal']['back'] = ""
for p, d in ((lp, L), (tp, T)):
    ind = indent_of(p)
    with open(p, 'w') as f:
        json.dump(d, f, indent=ind, ensure_ascii=False)
        f.write('\n')
print('layouts.character, layouts.book.bookshelf set; texts.sheet (labels, speed_value, strip, strip_max), book.shelf/open/hint, journal.back, sheet.foot set')
