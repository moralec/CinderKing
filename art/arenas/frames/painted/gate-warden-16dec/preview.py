import sys
from PIL import Image, ImageDraw
foe, w, h, new = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), [int(x) for x in sys.argv[4].split(',')]
strip = Image.open(f'{foe}/{foe}.png').convert('RGBA')
S = 4; n = strip.width // w; cols = 8 if n > 9 else n; rows = (n + cols - 1) // cols
v = Image.new('RGBA', (cols * w * S, rows * (h * S + 14)), (40, 40, 40, 255)); d = ImageDraw.Draw(v)
for i in range(n):
    X = (i % cols) * w * S; Y = (i // cols) * (h * S + 14)
    bg = Image.new('RGBA', (w * S, h * S), (143, 180, 106, 255)); bg.alpha_composite(strip.crop((i * w, 0, i * w + w, h)).resize((w * S, h * S), Image.NEAREST))
    v.alpha_composite(bg, (X, Y + 14))
    d.text((X + 3, Y + 1), f'pose {i}' + ('  NEW' if i in new else ''), fill=(255, 80, 80) if i in new else (240, 220, 120))
    if i in new: d.rectangle((X, Y + 14, X + w * S - 1, Y + 14 + h * S - 1), outline=(255, 60, 60))
v.save(f'{foe}/preview.png')
m = Image.new('RGBA', (len(new) * w * 8, h * 8), (255, 0, 255, 255))
for j, i in enumerate(new): m.alpha_composite(strip.crop((i * w, 0, i * w + w, h)).resize((w * 8, h * 8), Image.NEAREST), (j * w * 8, 0))
m.save(f'{foe}/check-magenta.png')
