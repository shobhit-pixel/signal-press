from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
from math import sin, cos, pi
import random

palettes = [
 ('#edb4a5','#b8291c','#271f24','#f4dfb7'),('#e2dca2','#183735','#47867a','#f9edd1'),
 ('#b6c6ee','#202655','#4763ae','#ffdb8a'),('#d9c3e2','#48295e','#86569c','#fbcd88'),
 ('#b8d3b3','#183c2a','#447a4c','#f7e617'),('#f0be5b','#101d25','#b63e31','#ffe2a1'),
 ('#c4d8dc','#153a64','#52799d','#f4eee0'),('#e9b8c5','#582542','#c45164','#f9d38a'),
]
for i in range(24):
 rng=random.Random(i+237)
 bg,ink,mid,pop=palettes[(i*5)%8]
 im=Image.new('RGB',(640,640),bg)
 d=ImageDraw.Draw(im)
 if i%4==0:
  for j in range(11):
   x,y=rng.randrange(-180,460),rng.randrange(-170,590)
   for k in range(16):
    d.arc((x-3*k,y-5*k,x+360+4*k,y+485+4*k), 105+j*8, 300+j*4,fill=[ink,mid,pop][j%3],width=3)
 elif i%4==1:
  d.ellipse((270,66,530,326),fill=pop)
  for j in range(5):
   pts=[(-2,360+j*39)]+[(x,360+j*39+sin(x/105+j)*95+rng.randrange(-42,42)) for x in range(0,670,26)]+[(670,640),(-2,640)]
   d.polygon(pts,fill=[ink,mid,bg,ink,mid][j])
  for j in range(13):
   x,y=rng.randrange(640),rng.randrange(460,640)
   d.line([(x-90,y),(x+90,y)],fill=pop,width=1)
 elif i%4==2:
  for j in range(6):
   x=65+j*98
   d.line((x+40,665,x-35,90),fill=ink,width=6)
   for k in range(8):
    y=125+k*65
    angle=(1 if k%2 else -1)
    dx=x-35+k*8
    pts=[(dx,y)]
    for p in range(21):
     t=p/20
     pts.append((dx+angle*130*t,y-84*t+sin(t*pi)*36))
    for p in reversed(range(21)):
     t=p/20
     pts.append((dx+angle*130*t,y-84*t-sin(t*pi)*27))
    d.polygon(pts,fill=[ink,mid,pop][(j+k)%3])
 elif i%4==3:
  for y in range(-60,680,115):
   for x in range(-60,680,115):
    d.rectangle((x,y,x+114,y+114),fill=rng.choice([ink,mid,bg]))
    start=rng.choice([0,90,180,270])
    d.pieslice((x-55,y-55,x+165,y+165),start,start+90,fill=rng.choice([ink,pop,bg]))
    if rng.random()>.45: d.ellipse((x+38,y+38,x+71,y+71),fill=pop)
 noise=Image.effect_noise(im.size,31).convert('RGB')
 Image.blend(im,noise,.13).save(f'public/art/{i+1:02}.webp',quality=86)

for n in (192,512):
 im=Image.new('RGB',(n,n),'#f0eee2')
 d=ImageDraw.Draw(im)
 u=n/16
 for x,y in [(4,4),(9,4),(4,9)]:
  d.rectangle((x*u,y*u,(x+3)*u,(y+3)*u),fill='#182532')
  d.rectangle(((x+.7)*u,(y+.7)*u,(x+2.3)*u,(y+2.3)*u),fill='#f0eee2')
  d.rectangle(((x+1.2)*u,(y+1.2)*u,(x+1.8)*u,(y+1.8)*u),fill='#182532')
 d.rectangle((9*u,9*u,12*u,12*u),fill='#c93621')
 im.save(f'public/icons/{n}.png')
