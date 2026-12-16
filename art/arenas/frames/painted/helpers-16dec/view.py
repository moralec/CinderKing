import sys
from PIL import Image, ImageDraw
src, cw, out, sc = sys.argv[1], int(sys.argv[2]), sys.argv[3], int(sys.argv[4])
new = [int(x) for x in sys.argv[5].split(',')] if len(sys.argv) > 5 and sys.argv[5] else []
bg = (143,180,106,255) if len(sys.argv) <= 6 else (255,0,255,255)
s = Image.open(src).convert('RGBA'); n = s.width // cw; h = s.height
pad = 14
v = Image.new('RGBA', (n*(cw*sc+6), h*sc+pad), (40,40,40,255)); d = ImageDraw.Draw(v)
for i in range(n):
    x = i*(cw*sc+6)
    v.paste(bg, (x, pad, x+cw*sc, pad+h*sc))
    v.alpha_composite(s.crop((i*cw,0,(i+1)*cw,h)).resize((cw*sc,h*sc), Image.NEAREST), (x, pad))
    d.text((x+2, 1), f"{i}{' NEW' if i in new else ''}", fill=(255,80,80) if i in new else (255,255,255))
v.save(out)
