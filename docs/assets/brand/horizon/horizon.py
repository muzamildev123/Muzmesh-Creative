"""EXPERIMENT: 'Horizon' blends of the Ember edge curve with existing MuzMesh signatures.
usage: horizon.py <out_dir> <visuals_dir>   (needs numpy, pillow, playwright, Chrome)"""
import sys, pathlib, numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
OUT = pathlib.Path(sys.argv[1]).resolve(); OUT.mkdir(parents=True, exist_ok=True)
V = pathlib.Path(sys.argv[2])
WM = (V/"muzmesh-wordmark-light.svg").read_text().replace("<svg ", '<svg class="wm" ', 1)
WMI = (V/"muzmesh-wordmark.svg").read_text().replace("<svg ", '<svg class="wm" ', 1)

def ramp(v):
    stops = [(0,(0,0,0)),(.05,(8,2,0)),(.16,(43,11,0)),(.36,(122,36,3)),(.60,(196,65,10)),(.82,(242,88,15)),(1,(255,178,122))]
    return np.stack([np.interp(v,[s[0] for s in stops],[s[1][k] for s in stops]) for k in range(3)],-1)

def field(W,H,cx,cy,a,b,deg):
    """signed distance (px, positive outside) and how much the edge faces up"""
    y,x = np.mgrid[0:H,0:W].astype(float); t = np.radians(deg)
    u = (x-cx)*np.cos(t)+(y-cy)*np.sin(t); w = -(x-cx)*np.sin(t)+(y-cy)*np.cos(t)
    r = np.sqrt((u/a)**2+(w/b)**2)+1e-9
    gu, gw = u/(a*a*r), w/(b*b*r); g = np.sqrt(gu*gu+gw*gw)+1e-12
    ny = (gu*np.sin(t)+gw*np.cos(t))/g
    return (r-1)/g, np.clip(-ny,0,1), x, y

def light(name,W,H,ell,curtain=0,dots=False,strength=1.0,seed=3):
    d, up, x, y = field(W,H,*ell); rng = np.random.default_rng(seed)
    face = .10 + .90*up**2.2
    out = np.clip(d,0,None)
    glow = np.where(d>0, .62*np.exp(-out/22)+.30*np.exp(-out/95), 0)*face
    line = np.exp(-(d/1.25)**2)*(.18+.82*up**.8)
    v = (glow+line)*strength
    rays = 0
    if curtain:
        # the copper light curtain, now rising from the horizon: soft irregular columns
        s = np.zeros(W); px = -40.0
        while px < W+60:
            wdt = rng.uniform(.006,.022)*W; amp = rng.uniform(.15,1.0)**1.6
            s += amp*np.exp(-((np.arange(W)-px)/wdt)**2); px += rng.uniform(.035,.085)*W
        reach = np.interp(np.arange(W), np.linspace(0,W,14), rng.uniform(.14,.42,14))*H
        rays = curtain*np.clip(s,0,1.25)[None,:]*np.exp(-out/reach[None,:])*(d>0)*(.25+.75*up)
        # soft-add so the columns melt into the rim instead of clipping into bright bumps
        soft = glow*strength + rays*(1-np.exp(-out/55))*np.clip(1-glow*strength/.80,0,1)
        v = np.minimum(soft,.84) + line*strength
    rgb = ramp(np.clip(v,0,1))
    inside = np.clip(.5-d,0,1)[...,None]
    body = np.zeros((H,W,3))
    if dots:
        # the dotted workbench, lit from the rim
        gx, gy = (x%30)-15, (y%30)-15
        dot = np.clip(2.4-np.sqrt(gx*gx+gy*gy),0,1)
        near = np.exp(-np.clip(-d,0,None)/150)*face
        col = np.array([58,58,64])*(1-near[...,None]) + np.array([255,122,50])*near[...,None]
        body = dot[...,None]*col*np.exp(-np.clip(-d,0,None)/620)[...,None]
    edge = ramp(np.clip(line*strength,0,1))
    rgb = rgb*(1-inside) + np.clip(body+edge,0,255)*inside
    rgb += rng.normal(0,1,(H,W))[...,None]*(1.2+3.2*np.clip(v,0,.6))[...,None]*(1-inside*.8)
    Image.fromarray(np.clip(rgb,0,255).astype(np.uint8)).save(OUT/f"{name}-bg.png")

HEAD = '''<!doctype html><html lang="en"><head><meta charset="utf-8"><title>EXPERIMENT %s</title>
<link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<style>*{margin:0;padding:0;box-sizing:border-box}html,body{width:%dpx;height:%dpx;overflow:hidden;background:#000000}
body{font-family:"Inter Tight",sans-serif;color:#F4F4F1;-webkit-font-smoothing:antialiased;position:relative}
.bg,svg.layer{position:absolute;left:0;top:0;width:100%%;height:100%%}
.a{position:absolute}.mono{font-family:"JetBrains Mono",monospace;text-transform:uppercase;letter-spacing:.06em;white-space:nowrap}
.sq{display:inline-block;width:.46em;height:.46em;background:#F2580F;margin-right:.62em;vertical-align:.1em}
h1{font-weight:500;letter-spacing:-.045em;line-height:1}.dim{color:#77777C;display:block}i{font-style:normal;color:#F2580F}
.wm{display:block;width:100%%;height:auto}</style></head><body>'''

def page(name,W,H,body,bg=True):
    return (name,W,H, HEAD%(name,W,H) + (f'<img class="bg" src="{name}-bg.png" alt="">' if bg else '') + body + '</body></html>')

pages = []
# 1 Horizon = curve + copper curtain
light("1-horizon-banner",1584,396,(1050,1010,1250,720,-3),curtain=.50,seed=11)
pages.append(page("1-horizon-banner",1584,396,f'''
<div class="a mono" style="left:496px;top:62px;font-size:22px"><span class="sq"></span>5-Day Launch Kit</div>
<h1 class="a" style="left:492px;top:104px;font-size:74px;line-height:1.02"><span class="dim">Your business online</span>in five days<i>.</i></h1>
<div class="a" style="right:46px;bottom:34px;width:136px">{WM}</div>'''))
light("1-horizon-hero",1440,860,(760,1330,1180,760,-5),curtain=.46,seed=5)
pages.append(page("1-horizon-hero",1440,860,f'''
<div class="a" style="left:56px;top:38px;width:132px">{WM}</div>
<div class="a mono" style="right:56px;top:44px;font-size:14px;color:#77777C">AI-assisted, built on brand</div>
<div class="a mono" style="left:0;right:0;top:150px;text-align:center;font-size:15px"><span class="sq"></span>5-Day Launch Kit</div>
<h1 class="a" style="left:0;right:0;top:192px;text-align:center;font-size:104px"><span class="dim">Your business online</span>in five days<i>.</i></h1>
<div class="a" style="left:0;right:0;top:456px;display:flex;justify-content:center"><span style="background:#F2580F;color:#0E0E10;border-radius:999px;padding:18px 34px;font-size:17px;font-weight:600">Plan my launch</span></div>'''))
# 2 Workbench = curve + dots
light("2-workbench",1080,1350,(430,1190,820,640,-18),dots=True)
pages.append(page("2-workbench",1080,1350,f'''
<div class="a mono" style="left:86px;top:86px;font-size:26px"><span class="sq"></span>What you get</div>
<h1 class="a" style="left:82px;top:158px;font-size:104px"><span class="dim">Not just a page.</span>The whole<br>launch<i>.</i></h1>
<div class="a" style="left:86px;top:772px;width:700px">''' + "".join(f'<div style="display:flex;gap:28px;align-items:baseline;padding:14px 0;border-bottom:1px solid #2C2C35"><span class="mono" style="font-size:22px;color:#77777C">0{n}</span><span style="font-size:40px;letter-spacing:-.025em">{t}</span></div>' for n,t in enumerate(["Logo","Brand","Website","The words","Your first posts"],1)) + f'''</div>
<div class="a" style="left:86px;bottom:62px;width:165px">{WM}</div>'''))
# 3 Thread = curve + dashed thread + orange dot
light("3-thread",1080,1350,(540,1560,900,880,0))
pages.append(page("3-thread",1080,1350,f'''
<div class="a mono" style="left:86px;top:86px;font-size:26px"><span class="sq"></span>From idea to live</div>
<h1 class="a" style="left:82px;top:158px;font-size:112px"><span class="dim">Start with</span>an idea<i>.</i><span class="dim" style="margin-top:12px">Leave with</span>a launch<i>.</i></h1>
<svg class="layer" viewBox="0 0 1080 1350" fill="none"><path d="M130 1080 C 170 840, 330 692, 540 680" stroke="#F4F4F1" stroke-opacity=".75" stroke-width="2.5" stroke-dasharray="3 13" stroke-linecap="round"/><circle cx="130" cy="1080" r="8" fill="#F4F4F1"/><circle cx="540" cy="680" r="30" fill="#F2580F" fill-opacity=".22"/><circle cx="540" cy="680" r="13" fill="#F2580F"/></svg>
<div class="a mono" style="left:160px;top:1068px;font-size:24px;color:#77777C">Idea</div>
<div class="a mono" style="left:0;right:0;top:728px;text-align:center;font-size:24px">Live</div>
<div class="a" style="left:86px;bottom:62px;width:165px">{WM}</div>'''))
# 4 Sunrise = curve + launch pass
light("4-pass",1080,1350,(540,1750,980,830,-4),curtain=.30,seed=21)
pages.append(page("4-pass",1080,1350,f'''
<div class="a mono" style="left:86px;top:86px;font-size:26px"><span class="sq"></span>Pricing</div>
<h1 class="a" style="left:82px;top:158px;font-size:112px"><span class="dim">One price.</span>No surprises<i>.</i></h1>
<div class="a" style="left:170px;top:620px;width:740px;background:#F3F0E8;color:#1D1D1F;border-radius:28px;overflow:hidden;transform:rotate(-4deg)">
 <div class="mono" style="background:#F2580F;color:#0E0E10;display:flex;justify-content:space-between;padding:26px 40px;font-size:24px"><span>MuzMesh</span><span>Launch pass</span></div>
 <div style="padding:34px 40px 40px">
  <div class="mono" style="font-size:22px;color:#595857">From · to</div>
  <div style="display:flex;align-items:center;gap:24px;margin-top:12px;font-size:56px;font-weight:600;letter-spacing:-.03em"><span>Idea</span><span style="flex:1;border-top:3px dashed #1D1D1F"></span><span>Live</span></div>
  <div style="border-top:2px dashed #595857;margin:34px 0"></div>
  <div style="display:flex;justify-content:space-between;align-items:flex-end">
   <div><div class="mono" style="font-size:22px;color:#595857">Setup, founding price</div><div style="font-size:80px;font-weight:600;letter-spacing:-.04em">$500</div></div>
   <div style="text-align:right"><div class="mono" style="font-size:22px;color:#595857">Then monthly</div><div style="font-size:80px;font-weight:600;letter-spacing:-.04em">$200</div></div>
  </div></div></div>
<div class="a" style="left:86px;bottom:62px;width:165px">{WM}</div>'''))
# 5 Paper = the same horizon without light, for documents
pages.append(page("5-paper",1080,1350,f'''
<div style="position:absolute;inset:0;background:#F3F0E8"></div>
<svg class="layer" viewBox="0 0 1080 1350" fill="none"><ellipse cx="560" cy="1500" rx="900" ry="720" transform="rotate(-9 560 1500)" fill="#1D1D1F" stroke="#B33A06" stroke-width="5"/></svg>
<div class="a mono" style="left:86px;top:86px;font-size:26px;color:#1D1D1F"><span class="sq" style="background:#B33A06"></span>Proposal</div>
<h1 class="a" style="left:82px;top:170px;font-size:112px;color:#1D1D1F"><span class="dim" style="color:#595857">Your business,</span>online in<br>five days<i style="color:#B33A06">.</i></h1>
<div class="a mono" style="left:86px;top:590px;font-size:22px;color:#595857">Prepared for · [client name]</div>
<div class="a" style="left:86px;bottom:62px;width:165px">{WM}</div>''', bg=False))

with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome")
    for name,W,H,html in pages:
        f = OUT/f"{name}.html"; f.write_text(html)
        pg = b.new_page(viewport={"width":W,"height":H}, device_scale_factor=1)
        pg.goto(f.as_uri()); pg.wait_for_load_state("networkidle"); pg.evaluate("document.fonts.ready.then(()=>1)")
        pg.screenshot(path=str(OUT/f"{name}.png")); pg.close()
        pg = b.new_page(viewport={"width":W,"height":H}, device_scale_factor=2)
        pg.goto(f.as_uri()); pg.wait_for_load_state("networkidle"); pg.evaluate("document.fonts.ready.then(()=>1)")
        pg.screenshot(path=str(OUT/f"{name}@2x.png")); pg.close()
        print(name)
    b.close()
