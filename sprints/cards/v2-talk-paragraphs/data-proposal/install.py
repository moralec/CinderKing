# Card V2PG's data (run from the build folder, BEFORE the card is queued):  python3 <card>/data-proposal/install.py
# Adds layouts.talk.measure.gap = 5: the pixels between a talk page's two paragraphs (about half a row of 11; the author, 29 Nov,
# option D "Flush, with a gap"). An existing gap is left as it is. Keeps the file's indent. Harmless before the card lands: today's
# engine never reads it.
import json, sys
def rw(dst, change):
    raw = open(dst).read(); second = raw.split("\n")[1] if "\n" in raw else ""
    indent = len(second) - len(second.lstrip(" ")) or 2
    d = json.loads(raw); msg = change(d)
    with open(dst, "w") as f:
        json.dump(d, f, indent=indent, ensure_ascii=False); f.write("\n")
    print(dst, msg)
def layouts(d):
    m = d["talk"]["measure"]
    if "gap" in m: return "talk.measure.gap left as it is (%s)" % m["gap"]
    m["gap"] = int(sys.argv[1]) if len(sys.argv) > 1 and sys.argv[1].isdigit() else 5
    return "added talk.measure.gap = %d" % m["gap"]
rw("data/layouts.json", layouts)
