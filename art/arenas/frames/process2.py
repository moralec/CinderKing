# Cut a sheet into its frames in reading order (row by the box's centre against the sheet's middle), reduce all by ONE scale (the
# median walk-frame height to the target), keyed with the shared keyer, the same outline. Frames that face left are mirrored.
import json, os, sys, shutil
sys.path.insert(0, os.path.expanduser('~/Work/CinderKing/art/machine'))
import sheet, keyer
from pix import load, save
S = os.path.dirname(os.path.abspath(__file__))
fid, target_h = sys.argv[1], int(sys.argv[2]); flip = [int(x) for x in sys.argv[3].split(',')] if len(sys.argv) > 3 and sys.argv[3] else []
out = f'{S}/{fid}'; shutil.rmtree(out, ignore_errors=True); os.makedirs(out); shutil.copy(f'{S}/{fid}-sheet.png', f'{out}/sheet.png')
meta = sheet.cut(out, min_px=60, merge=int(os.environ.get('MERGE', 8)))
H = load(f'{out}/sheet.png').h
meta.sort(key=lambda m: (0 if (m['box'][1] + m['box'][3]) / 2 < H / 2 else 1, m['box'][0]))
hs = sorted(m["box"][3] - m["box"][1] + 1 for m in meta[:4]); s = target_h / hs[len(hs) // 2]
if os.environ.get("SCALE"): s = float(os.environ["SCALE"])
for i, m in enumerate(meta, 1):
    x0, y0, x1, y1 = m['box']; w, h = max(1, round((x1 - x0 + 1) * s)), max(1, round((y1 - y0 + 1) * s))
    im = keyer.pixelate(load(f"{out}/{m['file']}"), w, h, outline=(40, 32, 24))
    save(im, f'{out}/px-{i:02d}.png')
    if i in flip: os.system(f"magick {out}/px-{i:02d}.png -flop {out}/px-{i:02d}.png")
print(fid, len(meta), 'frames', 'scale', round(s, 4))
