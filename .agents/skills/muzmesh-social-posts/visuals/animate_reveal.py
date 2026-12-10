#!/usr/bin/env python3
"""Approved motion for Post Template 2, Ember edge: 7 s, 1080x1350, silent.

usage: animate_reveal.py <post.html> <out.mp4>
<post.html> is a reveal post built by make_visual.py with "variant": "ember".
Also writes <out>.html, which plays in a browser. Needs ffmpeg, Google Chrome and `pip install playwright`.
The full stop arrives with the last headline line; it has no move of its own.
"""
import sys, pathlib, subprocess, tempfile
from playwright.sync_api import sync_playwright

src = pathlib.Path(sys.argv[1]).read_text()
css = """
.reveal-art{will-change:transform}
.grain{display:none}
.fx{position:absolute;inset:0;width:1080px;height:1350px}
.ln{display:block;will-change:transform,opacity}
"""
js = r"""<script>
const DUR = 7;
const art = document.querySelector('.reveal-art'), post = document.querySelector('.post');
const head = art.cloneNode(); head.className = 'fx'; art.after(head);
function lines(el){
  const parts = el.innerHTML.split('<br>');
  el.innerHTML = parts.map(p => '<span class="ln">' + p + '</span>').join('');
  return [...el.children];
}
const brief = lines(document.querySelector('.brief'));
const title = lines(document.querySelector('.reveal-headline'));
const label = document.querySelector('.label'), foot = document.querySelector('.foot');
const clamp = x => Math.min(1, Math.max(0, x));
function bez(x1,y1,x2,y2){ const f=(a,b,t)=>3*a*t*(1-t)*(1-t)+3*b*t*t*(1-t)+t*t*t;
  return x => { let lo=0,hi=1; for(let i=0;i<30;i++){const m=(lo+hi)/2; f(x1,x2,m)<x?lo=m:hi=m;} return f(y1,y2,lo); }; }
const out = bez(.2,.7,.2,1), inout = bez(.45,0,.55,1);
const at = (t,start,len,e=out) => e(clamp((t-start)/len));
function rise(el,p,dy){ el.style.opacity = p; el.style.transform = 'translateY(' + (1-p)*dy + 'px)'; }
// the curve, in post pixels, from the left edge over the top and down to the bottom
const P = [[0,720],[145,613],[340,502],[530,433],[695,414],[845,437],[950,500],[998,610],[990,720],[915,880],[770,1045],[580,1190],[385,1290]];
function point(p){ const n=p*(P.length-1), i=Math.min(P.length-2,Math.floor(n)), f=n-i; return [P[i][0]+(P[i+1][0]-P[i][0])*f, P[i][1]+(P[i+1][1]-P[i][1])*f]; }
const CX = 420, CY = 880;
const angle = ([x,y]) => (Math.atan2(x-CX, CY-y)*180/Math.PI + 360) % 360;
const A0 = angle(P[0]) - 8;
window.seek = function(t){
  // 1. the light travels along the edge
  const p = at(t,.5,2.6,inout);
  const sweep = ((angle(point(p)) - A0 + 360) % 360) + p*40;
  const mask = p >= 1 ? 'none' : `conic-gradient(from ${A0}deg at ${CX}px ${CY}px, #000 0deg, #000 ${Math.max(0,sweep-24)}deg, transparent ${sweep+6}deg, transparent 360deg)`;
  art.style.webkitMaskImage = art.style.maskImage = mask;
  art.style.opacity = at(t,.45,.5);
  const [x,y] = point(p);
  head.style.webkitMaskImage = head.style.maskImage = `radial-gradient(circle 190px at ${x}px ${y}px, #000 0%, transparent 100%)`;
  head.style.filter = 'brightness(1.9)';
  head.style.mixBlendMode = 'screen';
  head.style.opacity = at(t,.5,.4) * (1 - at(t,2.7,.6));
  // 2. type
  rise(label, at(t,.1,.6), 14);
  brief.forEach((el,i) => rise(el, at(t,.35+i*.14,.8), 28));
  title.forEach((el,i) => rise(el, at(t,2.1+i*.22,.8), 56));
  rise(foot, at(t,3.5,.7), 12);
  // 3. hold, then fade the whole post so the loop restarts cleanly
  [...post.children].forEach(c => c.style.visibility = 'visible');
  post.style.opacity = 1 - at(t,DUR-.35,.35,inout);
};
seek(0);
if (!navigator.webdriver) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) seek(5);
  else { const t0 = performance.now(); (function tick(now){ seek(((now - t0)/1000) % DUR); requestAnimationFrame(tick); })(t0); }
}
</script>"""
src = src.replace('</style>', css + '</style>').replace('</body>', js + '</body>')
if "muzmesh-reveal-background-ember.png" not in src:
    raise SystemExit('motion is approved for the ember variant only')
source = pathlib.Path(sys.argv[1]).resolve()
video = pathlib.Path(sys.argv[2]).resolve()
page_file = source.with_name(video.stem + ".html")
page_file.write_text(src)
with tempfile.TemporaryDirectory() as frames, sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome")
    page = browser.new_page(viewport={"width": 1080, "height": 1350})
    page.goto(page_file.as_uri())
    page.wait_for_load_state("networkidle")
    page.evaluate("document.fonts.ready.then(() => 1)")
    for i in range(210):
        page.evaluate(f"seek({i / 30})")
        page.screenshot(path=f"{frames}/f{i:04d}.png")
    browser.close()
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", "30", "-i", f"{frames}/f%04d.png",
                    "-f", "lavfi", "-i", "anullsrc=r=44100:cl=stereo", "-shortest", "-c:v", "libx264", "-preset", "slow",
                    "-crf", "16", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "64k", "-movflags", "+faststart", str(video)], check=True)
print(video)
