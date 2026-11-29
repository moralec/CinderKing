# Card V2OP's data (run from the build folder, BEFORE the card is queued):  python3 <card>/data-proposal/install.py
# Adds texts.bag, texts.trade, texts.loot, texts.menu.bag and texts.menu_help.bag (an existing key is left as it is). Keeps the files'
# 2-space indent. AFTER the card lands (pages/bag.js exists), run it again with --after: it puts "bag" in place of "items" in
# layouts.menu.entries (the menu's Items entry opens My bag), to go with data-proposal/main.js.diff. Before landing, data-check would
# refuse that ("menu entry bag: no page exports openBag").
import json, os, sys
here = os.path.dirname(os.path.abspath(__file__))
def rw(dst, change):
    raw = open(dst).read(); second = raw.split("\n")[1] if "\n" in raw else ""
    indent = len(second) - len(second.lstrip(" ")) or 2
    d = json.loads(raw); msg = change(d)
    with open(dst, "w") as f:
        json.dump(d, f, indent=indent, ensure_ascii=False); f.write("\n")
    print(dst, msg)
def texts(d):
    add = json.load(open(os.path.join(here, "texts.add.json"))); new = [k for k in add if k not in d]
    for k in new: d[k] = add[k]
    if "bag" not in d.setdefault("menu", {}): d["menu"]["bag"] = d["menu"].get("items", "Items"); new.append("menu.bag")
    if "bag" not in d.setdefault("menu_help", {}): d["menu_help"]["bag"] = "What you carry."; new.append("menu_help.bag")
    return "added " + (", ".join(new) or "nothing")
def layouts(d):
    e = d["menu"]["entries"]
    if "items" in e and "bag" not in e: e[e.index("items")] = "bag"; return "menu.entries: items -> bag"
    return "menu.entries left as they are"
rw("data/texts.json", texts)
if "--after" in sys.argv: rw("data/layouts.json", layouts)
