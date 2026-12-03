import sys, pathlib
sys.path.insert(0, str(pathlib.Path.home()/'.agents/skills/muzmesh-social-posts/visuals'))
import make_visual as mv
src = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).with_name("post-2026-12-05-webflow-vs-ai-ai-draft-screen.png")
out = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else pathlib.Path(__file__).with_name("post-2026-12-05-webflow-vs-ai.html")
# crop of the real AI page (page coords at 1440 wide): eyebrow + headline, nothing else
X0, Y0, X1, Y1 = 96, 158, 700, 512
s = 1.30
W, H = round((X1-X0)*s), round((Y1-Y0)*s)
img = mv.data_uri(str(src))
css = mv.CSS + """
h1{margin-top:40px;font-size:80px;line-height:1.02;letter-spacing:-.04em}
.pair{margin:auto 0;display:flex;flex-direction:column}
.k{font-size:30px;color:#77777C;margin-bottom:22px}
.said{font-size:44px;line-height:1.22;letter-spacing:-.025em;color:#77777C;max-width:880px;text-wrap:pretty}
.said b{font-weight:500;color:#F4F4F1}
.crop{margin-top:64px;position:relative;width:%dpx;height:%dpx;border-radius:14px;overflow:hidden;box-shadow:0 0 0 1.5px #2C2C35}
.crop img{position:absolute;left:%dpx;top:%dpx;width:%dpx;height:auto;display:block}
.foot{margin-top:0}
""" % (W, H, round(-X0*s), round(-Y0*s), round(1440*s))
body = f'''<main class="post"><div class="grain"></div>
<div class="mono label"><span class="sq"></span>THE AI DRAFT</div>
<h1>{mv.two_tone("109 seconds.", "It said it back.")}</h1>
<div class="pair">
<div class="mono k">Prompt</div>
<div class="said">“…an AI agent that <b>matches invoices to payments</b> for <b>small finance teams</b>.”</div>
<div class="crop"><img src="{img}" alt=""></div>
</div>
<div class="foot">{mv.WORDMARK.replace("<svg ", '<svg class="wm" ', 1)}<span class="mono ask">SHIP IT?</span></div>
</main>'''
out.write_text(f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=1080"><title>Webflow vs AI: the one-prompt draft</title>
<link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<style>{css}</style></head><body>{body}</body></html>''')
print(out, W, H)
