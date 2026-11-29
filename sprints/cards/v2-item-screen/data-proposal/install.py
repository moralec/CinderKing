# Install the card's data into a build (run from the build folder, BEFORE the card is queued, so the runner's copy has it):
#   python3 <card>/data-proposal/install.py
# It adds layouts.itemscreen and texts.itemscreen (data/layouts.json, data/texts.json), keeping every other key and the files' format.
import json, os, sys
here = os.path.dirname(os.path.abspath(__file__))
for key, src, dst in (("itemscreen", "layouts.itemscreen.json", "data/layouts.json"), ("itemscreen", "texts.itemscreen.json", "data/texts.json")):
    raw = open(dst).read()
    second = raw.split("\n")[1] if "\n" in raw else ""
    indent = len(second) - len(second.lstrip(" ")) or 1          # keep the file's own indent
    d = json.loads(raw)
    d[key] = json.load(open(os.path.join(here, src)))
    with open(dst, "w") as f:
        json.dump(d, f, indent=indent, ensure_ascii=False); f.write("\n")
    print("set", dst, key)
