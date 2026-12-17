import sys
from PIL import Image
A='/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2/cinderking/assets/foes/arena/'
foe, w, h, keep = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), [int(c) for c in sys.argv[4].split(',')]
s = Image.open(A+foe+'.png').convert('RGBA')
# reference: the good poses only (skip the bad ones), 6x, on magenta, spaced
k = 6; gap = 8
ref = Image.new('RGBA', ((w+gap)*len(keep)*k, h*k), (255,0,255,255))
for i,c in enumerate(keep):
    ref.alpha_composite(s.crop((c*w,0,c*w+w,h)).resize((w*k,h*k), Image.NEAREST), ((w+gap)*i*k, 0))
ref.save(f'{foe}/ref.png')
walk = Image.new('RGBA', (w*10, h*10), (255,0,255,255)); walk.alpha_composite(s.crop((0,0,w,h)).resize((w*10,h*10), Image.NEAREST)); walk.save(f'{foe}/walk.png')
print(ref.size, walk.size)
