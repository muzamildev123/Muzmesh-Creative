"""Build the layered post card from the original 2880×1800 Ledgerline capture."""

from html import escape
from os.path import relpath
from pathlib import Path
from urllib.parse import quote
import sys

sys.path.insert(0, str(Path.home() / ".agents/skills/muzmesh-social-posts/visuals"))
import make_visual as mv

HERE = Path(__file__).resolve().parent
STEM = "post-2026-12-05-webflow-vs-ai"
source = Path(sys.argv[1]) if len(sys.argv) > 1 else HERE / f"{STEM}-ai-draft-screen.png"
output = Path(sys.argv[2]) if len(sys.argv) > 2 else HERE / f"{STEM}.html"
image_url = escape(quote(relpath(source, output.parent)))

# Each cropped viewport refers to the same unretouched PNG.
css = mv.CSS + """
h1 {
  margin-top:44px;
  font-size:96px;
  line-height:1.02;
  letter-spacing:-.045em;
  font-variant-numeric:tabular-nums lining-nums;
}
h1 .dim { display:block }
.stage {
  position:relative;
  flex:none;
  height:664px;
  margin:auto 0;
  border-radius:16px;
  background:linear-gradient(155deg,#2C2C35,#141418 55%,#0E0E10);
  box-shadow:inset 0 0 0 1px rgba(244,244,241,.16);
}
.clip {
  position:absolute;
  isolation:isolate;
  overflow:hidden;
  border-radius:12px;
  box-shadow:0 0 0 1px rgba(244,244,241,.14),0 40px 100px -30px rgba(0,0,0,.95);
}
.clip img { position:absolute; display:block; height:auto; max-width:none }
.hero { top:64px; left:44px; width:820px; height:450px }
.hero img { top:-288px; left:-145px; width:2074px }
.panel { left:82px; bottom:48px; width:430px; height:112px }
.panel img { top:-740px; left:-2268px; width:4320px }
.sample { right:82px; bottom:48px; width:260px; height:112px }
.sample img { top:-788px; left:-3736px; width:4608px }
.foot { margin-top:0 }
"""

body = f'''<main class="post">
<div class="grain"></div>
<div class="mono label"><span class="sq"></span>THE AI DRAFT</div>
<h1>{mv.two_tone("109 seconds.", "It said it back.")}</h1>
<div class="stage">
  <div class="clip hero"><img src="{image_url}" alt="Ledgerline draft headline: Match invoices to payments with AI."></div>
  <div class="clip panel"><img src="{image_url}" alt="Reconciliation panel from the draft."></div>
  <div class="clip sample"><img src="{image_url}" alt="The panel marks the data as example data."></div>
</div>
<div class="foot">{mv.WORDMARK.replace("<svg ", '<svg class="wm" ', 1)}<span class="mono ask">SHIP IT?</span></div>
</main>'''

output.write_text(f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=1080">
<title>Webflow vs AI: the one-prompt draft</title>
<link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@500&family=JetBrains+Mono:wght@400&display=swap" rel="stylesheet">
<style>{css}</style>
</head>
<body>{body}</body>
</html>
''')
