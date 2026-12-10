"""Deep-orange experiments on the Post Template 2 background. usage: orange.py <visuals_dir> <out_dir>"""
import sys, pathlib, subprocess, numpy as np
from PIL import Image, ImageDraw, ImageFilter
V, OUT = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]); OUT.mkdir(parents=True, exist_ok=True)
src = np.asarray(Image.open(V/"reveal-background.png").convert("L"), float)/255
H, W = src.shape

def ramp(x, stops):
    xs = [s[0] for s in stops]
    cs = [tuple(int(s[1][i:i+2],16) for i in (1,3,5)) for s in stops]
    return np.stack([np.interp(x, xs, [c[k] for c in cs]) for k in range(3)], -1)

# traced outline of the curve, smoothed with Catmull-Rom
P = [(-40,785),(0,748),(70,692),(150,637),(250,575),(350,522),(450,481),(550,450),(640,434),(722,430),(800,435),(880,453),(950,490),(1000,540),(1029,600),(1038,665),(1028,740),(998,830),(950,918),(882,1008),(800,1087),(700,1168),(600,1236),(500,1294),(400,1343),(280,1400),(150,1460)]
pts=[]
for i in range(1,len(P)-2):
    p0,p1,p2,p3=map(np.array,P[i-1:i+3])
    for t in np.linspace(0,1,24,endpoint=False):
        pts.append(tuple(.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t**3)))
pts += [(150,1460),(-40,1460)]
m = Image.new("L",(W*4,H*4),0); ImageDraw.Draw(m).polygon([(x*4,y*4) for x,y in pts],fill=255)
inside = np.asarray(m.resize((W,H),Image.LANCZOS),float)/255
wide = np.asarray(m.resize((W,H),Image.LANCZOS).filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(1)),float)/255
yy, xx = np.mgrid[0:H,0:W].astype(float)
grain = np.random.default_rng(7).normal(0,1,(H,W))
def glow(cx,cy,rx,ry): return np.exp(-(((xx-cx)/rx)**2+((yy-cy)/ry)**2))
def save(a,name): Image.fromarray(np.clip(a,0,255).astype(np.uint8),"RGB").save(OUT/f"{name}-bg.png")

# A  ember edge: same black, the light turns deep orange
save(ramp(np.clip(src*1.12,0,1),[(0,"#000000"),(.035,"#050100"),(.14,"#2B0B00"),(.33,"#7A2403"),(.58,"#C4410A"),(.82,"#F2580F"),(1,"#FFB27A")]),"a-ember-edge")

# B  burnt shape: the inside of the curve holds a deep orange body
outer = ramp(src,[(0,"#000000"),(.04,"#040100"),(.2,"#2A0B00"),(.5,"#8F2C04"),(.8,"#F2580F"),(1,"#FFC096")])
t = np.clip(.95*glow(700,470,700,520)+.25*glow(1000,700,300,450),0,1)
body = ramp(t,[(0,"#100301"),(.25,"#2A0A02"),(.55,"#591704"),(.8,"#8A2704"),(1,"#B83A06")]) + (grain*3.2)[...,None]
edge = np.clip((src-.12)*1.8,0,1)[...,None]
low = np.clip((xx-yy*.25-300)/200,0,1)*np.clip((yy-650)/150,0,1)
mb = (inside*(1-low)+wide*low)[...,None]
b = outer*(1-mb) + body*mb
save(b*(1-edge)+outer*edge,"b-burnt-core")

# C  deep field: orange surrounds a black curve
t = np.clip(.12+.55*glow(760,330,760,520)+.30*glow(1100,900,500,600)+.34*np.clip(src-.04,0,1),0,1)
field = ramp(t,[(0,"#2A0900"),(.2,"#561501"),(.45,"#8E2802"),(.7,"#BF3D05"),(.88,"#E85410"),(1,"#FF7A33")]) + (grain*4.5)[...,None]
field *= (1-.55*np.clip((yy-1050)/350,0,1))[...,None]
core = ramp(src,[(0,"#000000"),(.06,"#0B0503"),(.3,"#3A1204"),(1,"#FFC096")])
save(field*(1-inside[...,None])+core*inside[...,None],"c-deep-field")

import json
for name, stop in [("a-ember-edge",None),("b-burnt-core",None),("c-deep-field",None)]:
    html = OUT/f"{name}.html"
    subprocess.run([sys.executable,str(V/"make_visual.py"),str(V/"examples/reveal.json"),str(html)],check=True)
    s = html.read_text().replace("muzmesh-reveal-background.png",f"{name}-bg.png").replace("<title>","<title>EXPERIMENT ")
    if stop: s = s.replace("</style>",f".stop{{color:{stop}}}.sq{{background:{stop}}}</style>")
    if name=="c-deep-field": s = s.replace("</style>",".sq{background:#F4F4F1}</style>")
    html.write_text(s)
    subprocess.run(["bash",str(V/"render.sh"),str(html)],check=True)
(OUT/"muzmesh-reveal-background.png").unlink(missing_ok=True)
