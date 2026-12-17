import sys
from PIL import Image
f,cw=sys.argv[1],int(sys.argv[2])
s=Image.open(f).convert('RGBA')
for i in range(s.width//cw):
    c=s.crop((i*cw,0,(i+1)*cw,s.height)); print(i,c.getbbox(), sum(1 for p in c.getdata() if p[3]>0))
