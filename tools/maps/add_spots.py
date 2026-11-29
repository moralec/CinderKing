#!/usr/bin/env python3
"""Add a places file's new spots to an exported map, by text, leaving every other byte as it is.

    python3 -I tools/maps/add_spots.py tools/maps/places/<id>.json <game root>/data/maps/<id>.tmj [--only a,b] [--check]

export_tmj.py writes a map whole from its machine run; this adds only the story's spots that the places file names and the .tmj
does not have yet (point objects, type "spot", ids from nextobjectid), appended to the "places" object group in the file's own
spacing (the compact export or the spaced one). A spot already in the map is left alone, even when the places file moved it:
that is a re-export's job, and this says so. --check writes nothing and exits 1 when spots are missing.

A machine tool (Claude writes it, not a card).
"""
import argparse
import json
import re
import sys


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("places")
    ap.add_argument("tmj")
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--only", help="comma-separated spot names: add these and no others (a places file may name spots the map "
                                   "dropped on purpose)")
    a = ap.parse_args()
    with open(a.places, encoding="utf-8") as f:
        places = json.load(f)
    with open(a.tmj, encoding="utf-8") as f:
        text = f.read()
    t = json.loads(text)
    group = next((L for L in t["layers"] if L.get("type") == "objectgroup" and L.get("name") == "places"), None)
    if group is None:
        sys.exit(f"{a.tmj}: no object group \"places\"")
    have = {o["name"]: o for o in group["objects"] if o.get("type") == "spot"}
    tw, th = t["tilewidth"], t["tileheight"]
    missing = []
    only = set(a.only.split(",")) if a.only else None
    if only and only - set(places.get("spots", {})):
        sys.exit("not in the places file: " + ", ".join(sorted(only - set(places.get("spots", {})))))
    for name, (x, y) in places.get("spots", {}).items():
        if only is not None and name not in only:
            continue
        if name in have:
            o = have[name]
            if (o["x"] // tw, o["y"] // th) != (x, y):
                print(f"{name}: in the map at {o['x'] // tw},{o['y'] // th}, the places file says {x},{y}: left (re-export to move it)")
            continue
        if not (0 <= x < t["width"] and 0 <= y < t["height"]):
            sys.exit(f"{name}: {x},{y} is off the map ({t['width']}x{t['height']})")
        missing.append((name, x, y))
    if not missing:
        print("no new spots")
        return
    if a.check:
        print("missing: " + ", ".join(f"{n} {x},{y}" for n, x, y in missing))
        sys.exit(1)
    spaced = '"type": "map"' in text
    sep, kv = (", ", ": ") if spaced else (",", ":")
    nid = t["nextobjectid"]
    objs = []
    for name, x, y in missing:
        o = {"name": name, "type": "spot", "x": x * tw, "y": y * th, "point": True, "id": nid}
        objs.append("{" + sep.join(json.dumps(k) + kv + json.dumps(v) for k, v in o.items()) + "}")
        nid += 1
    # the places group is the last layer the exporter writes: its objects list ends the file as `]}]}`
    m = re.search(r"\]\}\]\}\s*$", text)
    if not m or t["layers"][-1] is not group:
        sys.exit(f"{a.tmj}: the places group is not the file's last layer; not written")
    new = text[:m.start()] + sep + sep.join(objs) + text[m.start():]
    new = re.sub(r'("nextobjectid"' + re.escape(kv) + r')\d+', lambda mm: mm.group(1) + str(nid), new, count=1)
    chk = json.loads(new)
    assert [o["name"] for o in next(L for L in chk["layers"] if L.get("name") == "places")["objects"]][-len(missing):] == [n for n, _, _ in missing]
    with open(a.tmj, "w", encoding="utf-8") as f:
        f.write(new)
    print("added: " + ", ".join(f"{n} {x},{y}" for n, x, y in missing))


if __name__ == "__main__":
    main()
