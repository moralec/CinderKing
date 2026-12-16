from PIL import Image
A='/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2/cinderking/assets/foes/arena/'
for f,(w,h),poses in [('ash-shade',(72,40),[0,1,2,3,5,6,8]),('stirge',(40,31),[0,1,2,3,4,5,6]),('thornreach-dead',(46,41),[0,1,4,6,7,8])]:
    s=Image.open(A+f+'.png').convert('RGBA'); k=8
    # reference sheet: only the good poses, on magenta, enlarged
    ref=Image.new('RGBA',(len(poses)*w*k,h*k),(255,0,255,255))
    for j,p in enumerate(poses):
        ref.alpha_composite(s.crop((p*w,0,p*w+w,h)).resize((w*k,h*k),Image.NEAREST),(j*w*k,0))
    ref.convert('RGB').save(f+'/ref-sheet.png')
    p0=Image.new('RGBA',(w*k,h*k),(255,0,255,255)); p0.alpha_composite(s.crop((0,0,w,h)).resize((w*k,h*k),Image.NEAREST))
    p0.convert('RGB').save(f+'/ref-pose0.png')
