import sys, json, pathlib
sys.path.insert(0, str(pathlib.Path.home()/'.agents/skills/muzmesh-social-posts/visuals'))
import make_visual as mv
S = pathlib.Path(sys.argv[1]); out = pathlib.Path(sys.argv[2])
s = 0.82; X0, Y0, X1, Y1 = 100, 150, 1330, 818
W, H = round((X1-X0)*s), round((Y1-Y0)*s)
def P(x, y): return round((x-X0)*s), round((y-Y0)*s)
img = mv.data_uri(str(S/'post-2026-12-05-webflow-vs-ai-ai-draft-screen.png'))
m1 = P(634, 258); m3 = P(1128, 261)
bx0, by0 = P(123, 724); bx1, by1 = P(488, 790); m2 = (bx1 + 34, (by0+by1)//2)
marks = "".join(f'<span class="mk mono" style="left:{x}px;top:{y}px">0{i}</span>' for i,(x,y) in enumerate([m1,m2,m3],1))
css = mv.CSS + """
h1{margin-top:40px;font-size:80px;line-height:1.02;letter-spacing:-.04em}
.shot{position:relative;margin-top:56px;width:%dpx;height:%dpx;margin-right:-86px;border-radius:14px 0 0 14px;overflow:hidden;box-shadow:0 0 0 1.5px #2C2C35,0 50px 120px -40px rgba(0,0,0,.95)}
.shot img{position:absolute;left:%dpx;top:%dpx;width:%dpx;height:auto;display:block}
.hole{position:absolute;border:2.5px dashed #77777C;border-radius:10px}
.mk{position:absolute;width:60px;height:60px;margin:-30px 0 0 -30px;border-radius:50%%;background:#000000;color:#F4F4F1;box-shadow:0 0 0 2px #F4F4F1;display:flex;align-items:center;justify-content:center;font-size:30px;letter-spacing:0}
.key{margin:auto 0;list-style:none}
.key li{display:flex;align-items:baseline;gap:28px;padding:14px 0}
.key .k{font-size:30px;color:#77777C}
.key .t{font-size:40px;letter-spacing:-.025em;line-height:1.1}
.foot{margin-top:0}
""" % (W, H, round(-X0*s), round(-Y0*s), round(1440*s))
key = ["Headline repeats the prompt", "No customer proof", "Example data only"]
keyhtml = "".join(f'<li><span class="mono k">0{i}</span><span class="t">{mv.esc(t)}</span></li>' for i,t in enumerate(key,1))
body = f'''<main class="post"><div class="grain"></div>
<div class="mono label"><span class="sq"></span>THE AI DRAFT</div>
<h1>{mv.two_tone("One prompt. 109 seconds.", "No proof on it.")}</h1>
<div class="shot"><img src="{img}" alt=""><div class="hole" style="left:{bx0}px;top:{by0}px;width:{bx1-bx0}px;height:{by1-by0}px"></div>{marks}</div>
<ol class="key">{keyhtml}</ol>
<div class="foot">{mv.WORDMARK.replace("<svg ", '<svg class="wm" ', 1)}<span class="mono ask">SHIP IT AS IS?</span></div>
</main>'''
out.write_text(f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=1080"><title>Webflow vs AI: the one-prompt draft</title>
<link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<style>{css}</style></head><body>{body}</body></html>''')
print(out, W, H)
