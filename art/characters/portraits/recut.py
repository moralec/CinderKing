#!/usr/bin/env python3
"""recut.py <orig.png> <out.png> [fuzz%]: cut a portrait's background (author, 26 Nov: "careful with the background removal").
The background colour is the top-left pixel; a flood fill starts only from corners that are that colour (a corner on the
figure's coat or shoulder is skipped), with a tight fuzz so dark reds and browns next to the plum background stay. Then the
picture is padded back to 64 x 64, shoulders on the bottom edge (no trim of the figure)."""
import subprocess, sys
src, out = sys.argv[1], sys.argv[2]; fuzz = sys.argv[3] if len(sys.argv) > 3 else "6"
px = lambda x, y: tuple(int(float(v)) for v in subprocess.run(["magick", src, "-format", f"%[fx:int(255*p{{{x},{y}}}.r)],%[fx:int(255*p{{{x},{y}}}.g)],%[fx:int(255*p{{{x},{y}}}.b)]", "info:"], capture_output=True, text=True).stdout.split(","))
W, H = [int(v) for v in subprocess.run(["magick", "identify", "-format", "%w %h", src], capture_output=True, text=True).stdout.split()]
bg = px(0, 0); seeds = []
for x, y in ((0, 0), (W - 1, 0), (0, H - 1), (W - 1, H - 1)):
    c = px(x, y)
    if sum(abs(a - b) for a, b in zip(c, bg)) <= 30: seeds.append((x, y))
draw = sum([["-draw", f"color {x},{y} floodfill"] for x, y in seeds], [])
subprocess.run(["magick", src, "-alpha", "set", "-fuzz", f"{fuzz}%", "-fill", "none"] + draw + ["-background", "none", "-gravity", "south", "-extent", f"{W}x{H}", out], check=True)
print(out, "seeds", seeds, "bg", bg)
