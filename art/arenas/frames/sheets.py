import json, sys, os
from PIL import Image, ImageDraw, ImageFont
S = '/tmp/claude-1000/s/175909133383/scratchpad/review'; W = '/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2'
B = json.load(open(f'{W}/cinderking/data/battle.json'))
font = ImageFont.load_default()
def sheets(foe):
    d = f'{S}/{foe}'; L = json.load(open(f'{d}/log.json')); out = f'{S}/sheets/{foe}'; os.makedirs(out, exist_ok=True)
    cw, ch, cols, rows = 320, 115, 5, 8
    for si in range(0, len(L), cols * rows):
        page = L[si:si + cols * rows]; im = Image.new('RGB', (cols * (cw + 4), rows * (ch + 14)), (30, 30, 30)); dr = ImageDraw.Draw(im)
        for j, e in enumerate(page):
            fr = Image.open(f"{d}/f{e['n']:04d}.png").convert('RGB').crop((0, 150, 640, 380)).resize((cw, ch), Image.NEAREST)
            x, y = (j % cols) * (cw + 4), (j // cols) * (ch + 14)
            im.paste(fr, (x, y + 14))
            dr.text((x + 2, y + 1), f"#{e['n']} {e['ms']/1000:.1f}s  foe:{e.get('foe')}  rowan:{e.get('hero')}  gap:{e.get('gap')}" + (f"  dice:{e['dice']}" if e.get('dice') else ''), fill=(255, 230, 120), font=font)
        im.save(f'{out}/frames-{si:04d}-{si + len(page) - 1:04d}.png')
    # its poses, large, on the arena grass and on magenta
    mv = B['moves'][foe]; fr = mv['frames']; src = f"{W}/cinderking/assets/foes/arena/{fr.get('sheet', foe + '.png').split('/')[-1]}"
    if not os.path.exists(src): src = f"{W}/cinderking/assets/foes/arena/{foe}.png"
    if os.path.exists(src):
        st = Image.open(src).convert('RGBA'); w, h = fr.get('size') or mv.get('size') or [st.height, st.height]
        n = st.width // w; k = max(2, min(6, 1400 // (n * w)))
        for name, bg in (('grass', (143, 180, 106, 255)), ('magenta', (255, 0, 255, 255))):
            rowsN = (n + 7) // 8; per = min(n, 8)
            im = Image.new('RGBA', (per * (w * k + 8), rowsN * (h * k + 16)), (40, 40, 40, 255)); dr = ImageDraw.Draw(im)
            for i in range(n):
                x, y = (i % per) * (w * k + 8), (i // per) * (h * k + 16)
                im.paste(Image.new('RGBA', (w * k, h * k), bg), (x, y + 14))
                im.alpha_composite(st.crop((i * w, 0, (i + 1) * w, h)).resize((w * k, h * k), Image.NEAREST), (x, y + 14))
                dr.text((x + 2, y + 1), f'pose {i}', fill=(255, 230, 120), font=font)
            im.save(f'{out}/poses-{name}.png')
    json.dump({'sequences': fr.get('seq'), 'sheet': src.split('/')[-1], 'size': [w, h] if os.path.exists(src) else None}, open(f'{out}/sequences.json', 'w'), indent=1)
    print(foe, len(L), 'frames', len(os.listdir(out)), 'files')
for f in sys.argv[1:]: sheets(f)
