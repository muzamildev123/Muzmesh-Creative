"""EXPERIMENT: three Paper theme versions of the horizon. usage: paper.py <out_dir> <visuals_dir>"""
import sys, pathlib, math, numpy as np
from playwright.sync_api import sync_playwright
OUT = pathlib.Path(sys.argv[1]).resolve(); V = pathlib.Path(sys.argv[2])
WM = (V/"muzmesh-wordmark.svg").read_text().replace("<svg ", '<svg class="wm" ', 1)
CX, CY, R = 540, 2250, 1330          # a wide, shallow circle: the horizon crest sits at y=920
def top(x): return CY - math.sqrt(R*R-(x-CX)**2)
HEAD = '''<!doctype html><html lang="en"><head><meta charset="utf-8"><title>EXPERIMENT %s</title>
<link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<style>*{margin:0;padding:0;box-sizing:border-box}html,body{width:1080px;height:1350px;overflow:hidden;background:#F3F0E8}
body{font-family:"Inter Tight",sans-serif;color:#1D1D1F;position:relative;-webkit-font-smoothing:antialiased}
svg.layer{position:absolute;left:0;top:0;width:1080px;height:1350px}
.a{position:absolute}.mono{font-family:"JetBrains Mono",monospace;text-transform:uppercase;letter-spacing:.06em;white-space:nowrap}
.sq{display:inline-block;width:12px;height:12px;background:#B33A06;margin-right:16px;vertical-align:.1em}
h1{font-weight:500;letter-spacing:-.045em;line-height:1;font-size:112px}.dim{color:#595857;display:block}i{font-style:normal;color:#B33A06}
.wm{display:block;width:100%%;height:auto}</style></head><body>'''
TEXT = f'''<div class="a mono" style="left:86px;top:86px;font-size:26px"><span class="sq"></span>Proposal</div>
<h1 class="a" style="left:82px;top:170px"><span class="dim">Your business,</span>online in<br>five days<i>.</i></h1>
<div class="a" style="left:86px;bottom:62px;width:165px">{WM}</div>
<div class="a mono" style="right:86px;bottom:66px;font-size:22px;color:#595857">Prepared for · [client name]</div>'''
def svg(inner): return f'<svg class="layer" viewBox="0 0 1080 1350" fill="none">{inner}</svg>'
circle = f'cx="{CX}" cy="{CY}" r="{R}"'

# A  one line: a fine horizon, and the thread climbing to the dot
a = svg(f'<circle {circle} stroke="#1D1D1F" stroke-width="1.6"/>'
        f'<path d="M110 1130 C 150 1000, 330 {top(330)-6}, 760 {top(760)}" stroke="#1D1D1F" stroke-width="2.5" stroke-dasharray="3 13" stroke-linecap="round"/>'
        f'<circle cx="110" cy="1130" r="7" fill="#1D1D1F"/><circle cx="760" cy="{top(760)}" r="30" fill="#B33A06" fill-opacity=".16"/><circle cx="760" cy="{top(760)}" r="13" fill="#B33A06"/>')
a += f'<div class="a mono" style="left:138px;top:1118px;font-size:22px;color:#595857">Idea</div><div class="a mono" style="left:742px;top:{top(760)-76}px;font-size:22px">Live</div>'

# B  printed sunrise: a soft warm wash rising behind a paper horizon
rays = "".join(f'<rect x="{x}" y="{top(x)-h}" width="{w}" height="{h+30}" fill="url(#ray)" opacity="{o}"/>'
               for x,w,h,o in [(70,26,230,.5),(170,50,330,.7),(300,20,250,.45),(390,70,420,.55),(540,30,500,.8),(640,62,360,.6),(770,22,420,.75),(850,48,270,.5),(970,28,320,.65)])
b = svg('<defs><linearGradient id="ray" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#F2580F" stop-opacity=".55"/><stop offset="1" stop-color="#F2580F" stop-opacity="0"/></linearGradient>'
        '<filter id="s" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14"/></filter><filter id="g" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="46"/></filter></defs>'
        f'<g filter="url(#s)">{rays}</g><circle {circle} stroke="#F2580F" stroke-opacity=".75" stroke-width="70" filter="url(#g)"/>'
        f'<circle {circle} fill="#F3F0E8"/><circle {circle} stroke="#B33A06" stroke-width="2"/>')

# C  dot horizon: the workbench dots form the shape, densest at the edge
dots = []
for row in range(13):                       # curved rows that follow the horizon, so the edge stays smooth
    rr = R - 4 - row*19
    k = math.exp(-row/3.6)
    n = int(rr*1.6/19)
    for q in range(-n//2, n//2+1):
        th = (q + .5*(row % 2))*19/rr
        x, y = CX + rr*math.sin(th), CY - rr*math.cos(th)
        if not (-10 < x < 1090) or y > 1190: continue
        fade = min(1, max(0, (1190-y)/70))
        dots.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{1.0+5.6*k:.2f}" fill="{"#B33A06" if row < 5 else "#595857"}" fill-opacity="{min(1,.25+k)*fade:.2f}"/>')
c = svg("".join(dots))

pages = [("5a-paper-line",a),("5b-paper-sunrise",b),("5c-paper-dots",c)]
with sync_playwright() as p:
    br = p.chromium.launch(channel="chrome")
    for name, art in pages:
        f = OUT/f"{name}.html"; f.write_text(HEAD%name + art + TEXT + "</body></html>")
        for scale, suf in ((1,""),(2,"@2x")):
            pg = br.new_page(viewport={"width":1080,"height":1350}, device_scale_factor=scale)
            pg.goto(f.as_uri()); pg.wait_for_load_state("networkidle"); pg.evaluate("document.fonts.ready.then(()=>1)")
            pg.screenshot(path=str(OUT/f"{name}{suf}.png")); pg.close()
    br.close()
