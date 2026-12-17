from PIL import Image
from collections import Counter
A='/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2/cinderking/assets/foes/arena/'
for f,cw,poses,sc in (('stray-dog',58,[0,1,2,3],10),('giant-rat',50,[0,1,2,3,7],10),('rat',36,[0],24)):
    s=Image.open(A+f+'.png').convert('RGBA'); h=s.height
    ref=Image.new('RGBA',(len(poses)*cw*sc,h*sc+2*sc),(255,0,255,255))
    for j,i in enumerate(poses):
        ref.alpha_composite(s.crop((i*cw,0,(i+1)*cw,h)).resize((cw*sc,h*sc),Image.NEAREST),(j*cw*sc,sc))
    ref.convert('RGB').save(f'{f}/ref.png')
    c=Counter(p for p in s.crop((0,0,cw*4,h)).getdata() if p[3]>0)
    alphas=Counter(p[3] for p in s.getdata()); print(f,len(c),alphas.most_common(4), c.most_common(4))
    pal=Image.new('RGB',(len(c),1)); pal.putdata([p[:3] for p in c]); pal.save(f'{f}/palette.png')
