#!/usr/bin/env python3
"""sheet.py: contact sheet of the art library (library.png), one row block per kind, each piece at x3 with its id and size."""
import json, os, subprocess, tempfile
LIB = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(LIB)
lib = json.load(open("index.json")); parts = []
tmp = tempfile.mkdtemp()
for kind in ("buildings", "trees", "props", "water", "tiles", "characters", "cover"):
    items = [e for e in lib if e["kind"] == kind and os.path.exists(e["file"]) and not (kind == "cover" and e["w"] > 256)]
    if not items: continue
    out = os.path.join(tmp, kind + ".png"); args = ["magick", "montage"]
    for e in items: args += ["-label", f"{e['id']} {e['w']}x{e['h']}" + (" (test)" if e.get("status") == "test" else ""), e["file"]]
    args += ["-tile", "6x", "-filter", "point", "-resize", "300%>" if kind != "cover" else "100%", "-geometry", "+8+8", "-background", "#5d7f35",
             "-fill", "#f8f0e0", "-pointsize", "14", "-title", kind.upper(), out]
    subprocess.run(args, check=True); parts.append(out)
subprocess.run(["magick", *parts, "-background", "#5d7f35", "-gravity", "west", "-append", "library.png"], check=True)
print("library.png", len(lib), "pieces")
