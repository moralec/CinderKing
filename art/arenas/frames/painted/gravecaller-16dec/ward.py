# hand-pixel a crisp green ward over the soft one in pose 7, in the greens of poses 4-5
from PIL import Image
s = Image.open('gravecaller.png').convert('RGBA'); w = 60; X = 7 * w
from collections import Counter
g = Counter(p[:3] for i in (4, 5) for p in s.crop((i * w, 0, i * w + w, 40)).getdata() if p[3] > 128 and p[1] > p[0] + 30 and p[1] > p[2] + 20)
gs = sorted(g, key=lambda c: sum(c)); print(len(gs), gs[0], gs[len(gs)//2], gs[-1])
dark, mid, hi = gs[len(gs)//5], gs[len(gs)//2], gs[-1]
px = s.load()
# where is the soft ward now: greenish pixels in cell 7
pts = [(x, y) for x in range(w) for y in range(40) if px[X + x, y][3] > 128 and px[X + x, y][1] > px[X + x, y][0] + 8 and px[X + x, y][1] > px[X + x, y][2]]
print('old ward', pts)
cx = round(sum(p[0] for p in pts) / len(pts)) + 1; cy = round(sum(p[1] for p in pts) / len(pts))
for x, y in pts: px[X + x, y] = (0, 0, 0, 0)
# 5 wide x 9 tall ring (seen edge-on a little), bright rim, mid core with a rune line
ring = ["..ooo..", ".oMHMo.", "oMHmHMo", "oHmHmHo", "oHmHmHo", "oHmHmHo", "oMHmHMo", ".oMHMo.", "..ooo.."]
col = {"o": dark, "M": mid, "H": hi, "m": gs[len(gs)*2//5]}
for j, row in enumerate(ring):
    for i, ch in enumerate(row):
        if ch in col: px[X + cx - 3 + i, cy - 4 + j] = col[ch] + (255,)
s.save('gravecaller.png'); print('centre', cx, cy)
