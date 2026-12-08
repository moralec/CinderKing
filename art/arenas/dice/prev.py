from PIL import Image
S='/tmp/claude-1000/s/883179172370/scratchpad/dice'
st=Image.open(f'{S}/d20-strip-40.png'); W=st.width//8; H=st.height
font=Image.open('/home/moralec/Work/CinderKing/engine/assets/fonts/press-start-8.png').convert('RGBA')
chars=' !"#$%&\'()*+,-./0123456789'
def text(img, s, x, y, col, k):
    for n,ch in enumerate(s):
        i=chars.index(ch); g=font.crop(((i%16)*8,(i//16)*8,(i%16)*8+8,(i//16)*8+8))
        solid=Image.new('RGBA',(8,8),col); solid.putalpha(g.getchannel('A')); solid=solid.resize((8*k,8*k),Image.NEAREST)
        img.alpha_composite(solid,(x+n*8*k,y))
bg=Image.open('/home/moralec/Work/CinderKing/cinderking/assets/arenas/forest.png').convert('RGBA').crop((100,40,300,100))
out=bg.copy()
for i,(f,s,k,col) in enumerate([(6,'14',1,(20,24,16,255)),(6,'14',2,(20,24,16,255)),(7,'20',1,(200,138,16,255)),(7,'20',2,(160,90,0,255))]):
    d=st.crop((f*W,0,f*W+W,H)).copy()
    tw=len(s)*8*k; text(d,s,(W-tw)//2,(H-8*k)//2+3,col,k)
    out.alpha_composite(d,(8+i*48,10))
for i in range(6): out.alpha_composite(st.crop((i*W,0,i*W+W,H)),(8+i*32,0)) if False else None
out.resize((out.width*4,out.height*4),Image.NEAREST).save(f'{S}/num-view.png')
