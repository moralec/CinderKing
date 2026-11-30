# Card V2CB's data (run from the build folder, BEFORE the card is queued):  python3 <card>/data-proposal/install.py
# The author, 29 Nov ("1 OK perfect", board mock https://claude.ai/artifact/8pMACWZq1FB8FSdbZVwvyG): A always selects, B always goes
# back, so no screen prints a "B ..." hint.
#   layouts.itemscreen.choices   where the box of choices sits (its bottom right corner, as the battle menu) and its padding
#   texts.itemscreen.look_choice "Look", the box's first choice
# Data-only removals of the "B ..." words (pages that draw these strings as they are; an empty string draws nothing):
#   texts.journal.back, texts.sheet.foot -> "";  texts.card.keys_back -> "";  texts.card.keys_do/keys_buy/keys_poor/keys_sell lose
#   their "  B back";  texts.shop.keys loses "  B: leave";  texts.book.hint loses "B: close   ".
# Existing keys are changed only from their known old value (a key already changed by hand is left alone). Keeps the 2-space indent.
import json, os, sys
def rw(dst, change):
    raw = open(dst).read(); second = raw.split("\n")[1] if "\n" in raw else ""
    indent = len(second) - len(second.lstrip(" ")) or 2
    d = json.loads(raw); msg = change(d)
    with open(dst, "w") as f:
        json.dump(d, f, indent=indent, ensure_ascii=False); f.write("\n")
    print(dst, msg)
CHOICES = {"note": "the box of choices (step 893): anchored at its bottom right corner (right, bottom), whatever thing it is for; rows `row` apart, as the battle menu (layouts.battle.menu)", "right": 306, "bottom": 166, "pad_x": 6, "pad_top": 6, "pad_bottom": 4, "row": 14}
OLD_NEW = [
    (("journal", "back"), "B: back", ""),
    (("sheet", "foot"), "B: back", ""),
    (("card", "keys_back"), "B back", ""),
    (("card", "keys_do"), "A {act}  B back", "A {act}"),
    (("card", "keys_buy"), "A buy {price} gp  B back", "A buy {price} gp"),
    (("card", "keys_poor"), "Not enough gold.  B back", "Not enough gold."),
    (("card", "keys_sell"), "A sell for {price} gp  B back", "A sell for {price} gp"),
    (("shop", "keys"), "Right: sell  Left: buy  B: leave", "Right: sell  Left: buy"),
    (("book", "hint"), "B: close   </>: turn", "</>: turn"),
]
def texts(d):
    done = []
    it = d.setdefault("itemscreen", {})
    if "look_choice" not in it: it["look_choice"] = "Look"; done.append("itemscreen.look_choice")
    for (a, b), old, new in OLD_NEW:
        if d.get(a, {}).get(b) == old: d[a][b] = new; done.append(f"{a}.{b}")
    return "changed " + (", ".join(done) or "nothing")
def layouts(d):
    if "choices" in d["itemscreen"]: return "itemscreen.choices left as it is"
    d["itemscreen"]["choices"] = CHOICES; return "added itemscreen.choices"
rw("data/texts.json", texts)
rw("data/layouts.json", layouts)
