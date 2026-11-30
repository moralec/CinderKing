#!/usr/bin/env python3
"""Card V2C3 (item card v3): adds layouts.card3 and texts.card3. Run from game-v2/. layouts.json round-trips through json.dumps(indent=2);
texts.json does not, so its block is inserted as text after the "card" block's end."""
import json, re, sys

L = {"note": "item card v3 (pages/itemcard.js, card V2C3; board/designs/item-card-v2, approved 28 Nov): white boxes floating on ochre parchment, the item books' reds for the name and the headings; a header (picture, name, kind), then Story (scrolls), Characteristics, Special features (only when the item has one), stacked from `bottom` up; the money line only in a shop",
     "ground": "#e3cf9f", "header": [5, 5, 310, 40], "icon": [13, 9], "icon_scale": 2, "name": [54, 13], "line": [54, 27],
     "x": 5, "w": 310, "story_y": 49, "bottom": 219, "between": 4, "pad_x": 9, "head_y": 7, "rule_y": 17, "first_row": 22, "row": 11,
     "box_pad": 26, "foot_pad": 12, "more_x": 298, "money": [14, 226], "cols": 36,
     "box": {"fill": "#f8f8e8", "edge": "#203020", "alpha": 1, "radius": 0},
     "name_ink": "#8a2a1c", "head_ink": "#8a2a1c", "rule_ink": "#c0604a", "ink": "#203020", "soft": "#587058", "short_ink": "#c03828"}
T = {"note": "item card v3 (card V2C3): the three headings; `reads` puts a letter's written words into its story until it has its own; a quest item with no special line of its own",
     "story": "Story", "chars": "Characteristics", "special": "Special features", "quest_special": "Quest item: it cannot be sold.",
     "reads": "It reads: \"{text}\""}

lp = 'data/layouts.json'; d = json.load(open(lp, encoding='utf-8')); d['card3'] = L
open(lp, 'w', encoding='utf-8').write(json.dumps(d, indent=2, ensure_ascii=False) + '\n')

tp = 'data/texts.json'; s = open(tp, encoding='utf-8').read(); t = json.loads(s)
if 'card3' in t:
    t_new = s
    print('texts.card3 already there'); sys.exit(0)
# append before the final closing brace, matching the file's own indent
m = re.search(r'\n(\s*)"[^"]+":', s); ind = m.group(1) if m else '  '
body = json.dumps(T, ensure_ascii=False)
s2 = s.rstrip()
assert s2.endswith('}')
s2 = s2[:-1].rstrip() + ',\n' + ind + '"card3": ' + body + '\n}\n'
json.loads(s2)
open(tp, 'w', encoding='utf-8').write(s2)
print('layouts.card3 and texts.card3 set')
