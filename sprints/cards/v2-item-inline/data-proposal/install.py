# Add card V2IN's keys to texts.itemscreen and layouts.itemscreen (run from the build folder, BEFORE the card is queued):
#   python3 <card>/data-proposal/install.py
# Only adds keys (an existing key is left as it is); keeps the files' 2-space indent and the rest of each file.
import json, os
here = os.path.dirname(os.path.abspath(__file__))
for src, dst in (("texts.itemscreen.add.json", "data/texts.json"), ("layouts.itemscreen.add.json", "data/layouts.json")):
    raw = open(dst).read()
    second = raw.split("\n")[1] if "\n" in raw else ""
    indent = len(second) - len(second.lstrip(" ")) or 2
    d = json.loads(raw)
    add = json.load(open(os.path.join(here, src)))
    tgt = d.setdefault("itemscreen", {})
    new = [k for k in add if k not in tgt]
    for k in new:
        tgt[k] = add[k]
    with open(dst, "w") as f:
        json.dump(d, f, indent=indent, ensure_ascii=False); f.write("\n")
    print(dst, "itemscreen: added", new or "nothing")
