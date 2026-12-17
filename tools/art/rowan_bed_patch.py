# Rowan asleep in his bed, the storm night (the author, 11 Dec: "C. Asleep in his bed"): his head from the facing-down frame of his
# walking sheet on the pillow, eyes shut, the blanket up to his chin; a patch over the top half of the bed in rowan-house.png.
# Run: uv run -q --with pillow python tools/art/rowan_bed_patch.py
from PIL import Image
R='/home/moralec/Work/CinderKing/cinderking/assets/'
S='/home/moralec/Work/CinderKing/cinderking/assets/patches/'
room=Image.open(R+'maps/rowan-house.png').convert('RGBA')
sheet=Image.open(R+'people/rowan-0.png').convert('RGBA')
head=sheet.crop((15,7,32,22))              # hair and face of the facing-down frame, 17 x 15
hp=head.load()
# shut the eyes: the eye pixels (green-blue) of rows 11..13 become a dark skin line on row 12, skin elsewhere
skin=hp[8,13]; dark=tuple(max(0,int(c*0.62)) for c in skin[:3])+(255,)
for y in range(10,15):
    for x in range(head.width):
        r,g,b,a=hp[x,y]
        if a and g>r: hp[x,y]=dark if y==12 else skin
X0,Y0,X1,Y1=16,28,48,72                      # the bed's top half, map pixels
patch=room.crop((X0,Y0,X1,Y1)); pp=patch.load()
cx,top=31,33                                  # head centred on the pillow
patch.alpha_composite(head,(cx-head.width//2-X0,top-Y0))
# the blanket pulled up to his chin: its own colours from lower down the bed, a lighter fold on top
blanket=room.getpixel((30,58)); lite=tuple(min(255,c+22) for c in blanket[:3])+(255,); shade=tuple(int(c*0.86) for c in blanket[:3])+(255,)
for x in range(19-X0,45-X0):
    for y in range(47-Y0,51-Y0): pp[x,y]=blanket
    pp[x,47-Y0]=lite
    pp[x,50-Y0]=shade
patch.save(S+'rowan-house-rowan-asleep.png')

