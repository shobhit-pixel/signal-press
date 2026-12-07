from PIL import Image, ImageDraw, ImageFont
import math
W,H=900,326
font='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
mono='/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf'
f=ImageFont.truetype(font,75)
small=ImageFont.truetype(mono,15)
art=[]
for k in (1,6,14,22):
 im=Image.open(f'public/art/{k:02}.webp').convert('RGB').resize((108,108))
 art.append(im)
frames=[]
for j in range(20):
 phase=j*math.tau/20
 im=Image.new('RGB',(W,H),'#211927')
 d=ImageDraw.Draw(im)
 for x in range(0,W,28):d.line((x,0,x,H),fill='#2e2235')
 for y in range(0,H,28):d.line((0,y,W,y),fill='#2e2235')
 for i in range(6):
  d.ellipse((598-i*15,50+i*6,853+i*12,280-i*2),outline='#4e3959',width=1)
 for i in range(17):
  x=(596+(i*53)%277)
  y=(38+i*37)%285
  v=(1+math.sin(phase+i))/2
  c=(104+int(120*v),73+int(81*v),102+int(91*v))
  d.ellipse((x,y,x+3,y+3),fill=c)
 for k,a in enumerate(art):
  t=phase+k*math.tau/4
  x=726+math.cos(t)*107
  y=163+math.sin(t)*65
  card=Image.new('RGB',(122,122),'#f7e9f3')
  card.paste(a,(7,7))
  card=card.rotate((k-1.5)*9+math.sin(t)*5,resample=Image.Resampling.BICUBIC,expand=True,fillcolor='#211927')
  mask=card.convert('L').point(lambda c:255 if c>33 else 0)
  im.paste(card,(round(x-card.width/2),round(y-card.height/2)),mask)
 d=ImageDraw.Draw(im)
 d.rounded_rectangle((31,29,868,297),radius=20,outline='#69445f',width=2)
 d.text((61,56),'WEB STUDIO  /  ANDROID  /  iOS',fill='#e4b5cd',font=small)
 d.text((56,88),'Signal',fill='#fff5fb',font=f)
 d.text((57,169),'Press.',fill='#f7afd2',font=f)
 d.text((63,267),'ARTWORK WITH A DESTINATION',fill='#e4b5cd',font=small)
 frames.append(im.resize((690,250),Image.Resampling.LANCZOS))
palette = frames[0].quantize(colors=72)
frames = [frame.quantize(palette=palette) for frame in frames]
frames[0].save('docs/signal-press.gif',save_all=True,append_images=frames[1:],duration=144,loop=0,optimize=True)
