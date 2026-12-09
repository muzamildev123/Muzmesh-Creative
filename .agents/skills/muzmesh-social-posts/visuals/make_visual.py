#!/usr/bin/env python3
"""Build a MuzMesh brand v2 post visual (1080x1350) as standalone HTML from a few text fields.

usage: make_visual.py <fields.json> <out.html>   then: render.sh <out.html>

Add "theme": "paper" for the Paper version (strike, callouts and list). Image paths are relative to the fields file.
The "spec" field in screen is HTML (use <b>→</b> for the bright arrow); every other field is plain text.

fields.json needs "layout", one of:
  strike     Format A. label, before_kicker, before, after_kicker, after, question
  screen     Format B. label, setup, payoff, url, image (path to a real screenshot), spec, question
  callouts   Format C. label, setup, payoff, points (a list of 4 short strings), question; optional media: clip | trace
  list       Checklist posts. label, setup, payoff, items (3 to 7 short strings), question
  choice     Any format. label, setup, payoff, a, b, question
  reveal     Post Template 2. label, brief, headline (short, ending in a full stop)
Text in "after", "payoff" etc. may end in "." to get the single orange full stop.
"""
import base64, html, json, mimetypes, pathlib, sys

HERE = pathlib.Path(__file__).resolve().parent
WORDMARK = (HERE / "muzmesh-wordmark-light.svg").read_text()  # bone, for black
WORDMARK_INK = (HERE / "muzmesh-wordmark.svg").read_text()  # ink, for paper

CSS = """
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1080px;height:1350px;background:#000000;overflow:hidden}
body{font-family:"Inter Tight",sans-serif;color:#F4F4F1;font-feature-settings:"kern" 1,"liga" 1,"calt" 1;-webkit-font-smoothing:antialiased}
.post{position:relative;width:1080px;height:1350px;padding:86px;display:flex;flex-direction:column;background:#000000;overflow:hidden}
.post>*{position:relative}
.grain{position:absolute;inset:0;opacity:.05;pointer-events:none;background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1 0'/></filter><rect width='240' height='240' filter='url(%23n)'/></svg>")}
.dots{position:absolute;inset:0;pointer-events:none;background-image:radial-gradient(#2C2C35 1.6px,transparent 1.6px);background-size:28px 28px;-webkit-mask-image:radial-gradient(ellipse 70% 55% at 50% 58%,#000000 30%,transparent 100%);mask-image:radial-gradient(ellipse 70% 55% at 50% 58%,#000000 30%,transparent 100%)}
.mono{font-family:"JetBrains Mono",monospace;text-transform:uppercase;letter-spacing:.06em;font-weight:400;white-space:nowrap}
.label{font-size:30px;color:#F4F4F1}
.sq{display:inline-block;width:14px;height:14px;background:#F2580F;margin-right:18px;vertical-align:middle;position:relative;top:-3px}
.dim{color:#77777C}
.stop{color:#F2580F}
.foot{margin-top:auto;display:flex;justify-content:space-between;align-items:center;gap:40px}
.wm{height:34px;width:auto;display:block;flex:none}
.foot .mono{font-size:30px;color:#77777C}
.foot .ask{color:#F4F4F1}
h1{font-weight:500;text-wrap:balance}
.paper,.paper .post{background:#F3F0E8;color:#1D1D1F}
.paper .label,.paper .foot .ask,.paper .after,.paper .lab .t{color:#1D1D1F}
.paper .dim,.paper .kick,.paper .before,.paper .foot .mono:not(.ask),.paper .lab .k,.paper .spec{color:#595857}
.paper .before s{background-image:linear-gradient(#1D1D1F,#1D1D1F)}
.paper .sq{background:#B33A06}
.paper .stop{color:#B33A06}
.paper .rule{background:#D9D4C7}
.paper .page{background:#FBFAF6;border-color:#D9D4C7}
.paper .lead{background:#8A8884}
.paper .grain{opacity:.035}
.paper .dots{background-image:radial-gradient(#D9D4C7 1.6px,transparent 1.6px)}
"""

LAYOUT_CSS = {
"reveal": """
.post{padding:0}
.reveal-art{position:absolute;inset:0;width:1080px;height:1350px}
.label{position:absolute;top:70px;left:66px;font-size:25px}
.brief{position:absolute;top:166px;left:66px;width:600px;font-size:60px;line-height:1.02;letter-spacing:-.03em;font-weight:500}
.reveal-headline{position:absolute;top:604px;left:260px;width:700px;font-size:150px;line-height:.84;letter-spacing:-.045em;font-weight:700;text-wrap:balance}
.foot{position:absolute;bottom:64px;left:56px;margin:0}
.foot .wm{width:165px;height:auto}
""",
"strike": """
.body{margin:auto 0;display:flex;flex-direction:column}
.foot{margin-top:0}
.kick{font-size:30px;color:#77777C;margin-bottom:28px}
.before{font-size:80px;font-weight:500;line-height:1.08;letter-spacing:-.035em;color:#77777C;text-wrap:balance;max-width:880px}
.before s{text-decoration:none;background-image:linear-gradient(#F4F4F1,#F4F4F1);background-size:100% 5px;background-position:0 58%;background-repeat:no-repeat;-webkit-box-decoration-break:clone;box-decoration-break:clone}
.rule{height:1.5px;background:#2C2C35;margin:72px 0}
.after{font-size:104px;font-weight:500;line-height:1.02;letter-spacing:-.045em;color:#F4F4F1;text-wrap:balance;max-width:900px}
""",
"screen": """
h1{margin-top:44px;font-size:72px;line-height:1.04;letter-spacing:-.035em}
.win{margin-top:64px;border-radius:16px;overflow:hidden;background:#141418;box-shadow:0 0 0 1.5px #2C2C35,0 40px 100px -30px rgba(0,0,0,.95)}
.bar{height:56px;display:flex;align-items:center;gap:10px;padding:0 22px;border-bottom:1.5px solid #2C2C35}
.bar i{width:14px;height:14px;border-radius:50%;background:#2C2C35;display:block}
.bar .url{margin-left:18px;font-family:"JetBrains Mono",monospace;font-size:22px;color:#77777C}
.win img{display:block;width:100%;height:auto}
.spec{margin-top:40px;font-size:30px;color:#77777C}
.spec b{font-weight:400;color:#F4F4F1}
""",
"callouts": """
h1{margin-top:44px;font-size:96px;line-height:1.02;letter-spacing:-.045em}
.stage{position:relative;margin:auto 0;height:600px}
.foot{margin-top:0}
.page{position:absolute;left:0;top:0;width:360px;height:600px;border:1.5px solid #2C2C35;border-radius:16px;background:#0E0E10}
.blk{position:absolute;left:36px;border-radius:6px}
.hi{background:#F4F4F1}.lo{background:#2C2C35}
.btn{border-radius:999px;border:1.5px solid #F4F4F1}
.vid{background:#141418;border:1.5px solid #2C2C35}
.paper .hi{background:#1D1D1F}.paper .lo{background:#D9D4C7}
.paper .btn{border-color:#1D1D1F}
.paper .vid{background:#E8E4D9;border-color:#D9D4C7}
.lead{position:absolute;height:1.5px;background:#77777C}
.lab{position:absolute;left:468px;right:0;display:flex;align-items:baseline;gap:22px;transform:translateY(-50%)}
.lab .k{font-size:30px;color:#77777C;flex:none}
.lab .t{font-size:40px;line-height:1.1;letter-spacing:-.025em;text-wrap:balance}
""",
"list": """
h1{margin-top:44px;font-size:96px;line-height:1.02;letter-spacing:-.045em}
.rows{margin:auto 0;list-style:none;border-top:1.5px solid #2C2C35}
.foot{margin-top:0}
.rows li{display:flex;align-items:baseline;gap:32px;padding:20px 0;border-bottom:1.5px solid #2C2C35}
.rows .k{font-size:30px;color:#77777C;flex:none}
.rows .t{font-size:44px;line-height:1.1;letter-spacing:-.025em;min-width:0}
.paper .rows,.paper .rows li{border-color:#D9D4C7}
.paper .rows .k{color:#595857}
.paper .rows .t{color:#1D1D1F}
""",
"choice": """
h1{margin-top:44px;font-size:80px;line-height:1.03;letter-spacing:-.035em}
.opts{margin:auto 0;display:grid;grid-template-columns:1fr 1fr;gap:24px}
.opt{border:1.5px solid #2C2C35;border-radius:16px;background:#0E0E10;padding:40px 40px 44px;min-height:420px;display:flex;flex-direction:column}
.opt .k{font-family:"JetBrains Mono",monospace;font-size:120px;line-height:1;color:#77777C}
.opt .t{margin-top:auto;font-size:44px;line-height:1.1;letter-spacing:-.025em;text-wrap:balance}
""",
}


def esc(s):
    return html.escape(s, quote=False)


def stopped(s):
    """Escape and turn a final full stop into the one orange stop."""
    s = esc(s)
    return s[:-1] + '<span class="stop">.</span>' if s.endswith(".") else s


def two_tone(setup, payoff):
    return f'<span class="dim">{esc(setup)}</span> {stopped(payoff)}'


BASE = pathlib.Path(".")


def data_uri(path):
    p = pathlib.Path(path)
    if not p.is_absolute():
        p = BASE / p
    mime = mimetypes.guess_type(p.name)[0] or "image/png"
    return f"data:{mime};base64," + base64.b64encode(p.read_bytes()).decode()


def body(f):
    lay = f["layout"]
    paper = f.get("theme") == "paper"
    label = f'<div class="mono label"><span class="sq"></span>{esc(f["label"])}</div>'
    if lay == "reveal":
        if paper:
            raise SystemExit("reveal uses the black theme only")
        art = '''<svg class="reveal-art" viewBox="0 0 1080 1350" aria-hidden="true"><defs>
<radialGradient id="light" gradientUnits="userSpaceOnUse" cx="690" cy="400" r="390" gradientTransform="translate(0 212) scale(1 .47)"><stop stop-color="#BDBDB8" stop-opacity=".58"/><stop offset=".23" stop-color="#77777C" stop-opacity=".46"/><stop offset=".7" stop-color="#2C2C35" stop-opacity=".2"/><stop offset="1" stop-color="#000000" stop-opacity="0"/></radialGradient>
<linearGradient id="edge" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#F4F4F1"/><stop offset=".72" stop-color="#F4F4F1"/><stop offset="1" stop-color="#2C2C35" stop-opacity="0"/></linearGradient>
<radialGradient id="edge-glow" gradientUnits="userSpaceOnUse" cx="680" cy="415" r="370"><stop stop-color="#F4F4F1" stop-opacity=".9"/><stop offset="1" stop-color="#000000" stop-opacity="0"/></radialGradient>
<filter id="soft"><feGaussianBlur stdDeviation="20"/></filter>
<filter id="noise"><feTurbulence type="fractalNoise" baseFrequency=".65" numOctaves="3" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter>
<mask id="outside"><rect width="1080" height="1350" fill="#F4F4F1"/><path d="M0 725 C244 508 560 376 770 418 C1068 477 1075 682 920 922 C788 1125 608 1250 425 1330 L280 1450 L0 1450Z" fill="#000000"/></mask>
</defs><g mask="url(#outside)"><rect width="1080" height="1350" fill="url(#light)"/><path d="M0 725 C244 508 560 376 770 418 C1068 477 1075 682 920 922 C788 1125 608 1250 425 1330" fill="none" stroke="url(#edge-glow)" stroke-width="14" filter="url(#soft)"/><rect width="1080" height="1350" filter="url(#noise)" opacity=".09"/></g><path d="M0 725 C244 508 560 376 770 418 C1068 477 1075 682 920 922 C788 1125 608 1250 425 1330" fill="none" stroke="url(#edge)" stroke-opacity=".9" stroke-width="1.5"/></svg>'''
        brief = f["brief"]
        headline = f["headline"]
        brief_html = '<br>'.join(esc(line) for line in brief) if isinstance(brief, list) else esc(brief)
        headline_html = '<br>'.join(esc(line) for line in headline[:-1]) + ('<br>' if len(headline) > 1 else '') + stopped(headline[-1]) if isinstance(headline, list) else stopped(headline)
        main = f'''{art}<div class="brief">{brief_html}</div><h1 class="reveal-headline">{headline_html}</h1>'''
        extra = ""
    elif lay == "strike":
        main = f'''<div class="body">
  <div class="mono kick">{esc(f["before_kicker"])}</div>
  <div class="before"><s>{esc(f["before"])}</s></div>
  <div class="rule"></div>
  <div class="mono kick">{esc(f["after_kicker"])}</div>
  <div class="after">{stopped(f["after"])}</div>
</div>'''
        extra = ""
    elif lay == "screen":
        main = f'''<h1>{two_tone(f["setup"], f["payoff"])}</h1>
<div class="win"><div class="bar"><i></i><i></i><i></i><span class="url">{esc(f["url"])}</span></div><img src="{data_uri(f["image"])}" alt=""></div>
<div class="mono spec">{f["spec"]}</div>'''
        extra = '<div class="dots"></div>'
    elif lay == "callouts":
        # A schematic page, not a fake UI: grey blocks only, no readable text.
        # Each label sits level with the part of the page it describes.
        rows = [  # (label centre y, element right edge x)
            (124, 316), (236, 216), (380, 324), (530, 312)]
        # "media": "clip" (default) draws a play icon; "trace" draws step lines, for a page that shows the product working as text.
        if f.get("media") == "trace":
            media = "".join(f'<div class="blk lo" style="top:{t}px;left:60px;width:{w}px;height:10px"></div>'
                            for t, w in ((326, 200), (352, 160), (378, 220), (404, 140), (430, 180)))
        else:
            media = '''<svg style="position:absolute;left:162px;top:362px" width="36" height="36" viewBox="0 0 16 16" fill="none" stroke="#77777C" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 3.5v9l7-4.5z"/></svg>'''
        blocks = f'''
  <div class="blk lo" style="top:40px;width:120px;height:14px"></div>
  <div class="blk hi" style="top:92px;width:280px;height:30px"></div>
  <div class="blk hi" style="top:134px;width:210px;height:30px"></div>
  <div class="blk btn" style="top:212px;width:180px;height:48px"></div>
  <div class="blk vid" style="top:300px;width:288px;height:160px"></div>
  {media}
  <div class="blk lo" style="top:520px;width:54px;height:20px"></div>
  <div class="blk lo" style="top:520px;left:110px;width:54px;height:20px"></div>
  <div class="blk lo" style="top:520px;left:184px;width:54px;height:20px"></div>
  <div class="blk lo" style="top:520px;left:258px;width:54px;height:20px"></div>'''
        leads = "".join(
            f'<div class="lead" style="top:{y}px;left:{x + 16}px;width:{448 - x - 16}px"></div>'
            for y, x in rows)
        labs = "".join(
            f'<div class="lab" style="top:{y}px"><span class="mono k">0{i}</span><span class="t">{esc(t)}</span></div>'
            for i, ((y, _), t) in enumerate(zip(rows, f["points"]), 1))
        main = f'''<h1>{two_tone(f["setup"], f["payoff"])}</h1>
<div class="stage"><div class="page">{blocks}
</div>{leads}{labs}</div>'''
        extra = '<div class="dots"></div>'
    elif lay == "list":
        items = f["items"]
        if not 3 <= len(items) <= 7:
            raise SystemExit("list takes 3 to 7 items")
        rows = "".join(f'<li><span class="mono k">0{i}</span><span class="t">{esc(t)}</span></li>' for i, t in enumerate(items, 1))
        main = f'''<h1>{two_tone(f["setup"], f["payoff"])}</h1>
<ol class="rows">{rows}</ol>'''
        extra = ""
    elif lay == "choice":
        main = f'''<h1>{two_tone(f["setup"], f["payoff"])}</h1>
<div class="opts"><div class="opt"><span class="k">A</span><span class="t">{esc(f["a"])}</span></div><div class="opt"><span class="k">B</span><span class="t">{esc(f["b"])}</span></div></div>'''
        extra = ""
    else:
        raise SystemExit(f"unknown layout {lay}")
    wm = (WORDMARK_INK if paper else WORDMARK).replace("<svg ", '<svg class="wm" ', 1)
    foot = f'<div class="foot">{wm}</div>' if lay == "reveal" else f'<div class="foot">{wm}<span class="mono ask">{esc(f["question"])}</span></div>'
    return lay, f'<main class="post"><div class="grain"></div>{extra}\n{label}\n{main}\n{foot}\n</main>'


def main():
    global BASE
    BASE = pathlib.Path(sys.argv[1]).resolve().parent
    fields = json.loads(pathlib.Path(sys.argv[1]).read_text())
    lay, inner = body(fields)
    title = esc(fields.get("title", f"MuzMesh post: {lay}"))
    theme = "paper" if fields.get("theme") == "paper" else ""
    doc = f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=1080">
<title>{title}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter+Tight:ital,wght@0,400;0,500;0,600;0,700;1,500&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<style>{CSS}{LAYOUT_CSS[lay]}</style></head>
<body class="{theme}">{inner}</body></html>
'''
    pathlib.Path(sys.argv[2]).write_text(doc)
    print(sys.argv[2])


if __name__ == "__main__":
    main()
