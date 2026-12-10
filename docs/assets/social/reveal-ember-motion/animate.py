"""Animate the Ember edge reveal post. usage: animate.py <static_post.html> <out.html>
The page exposes seek(seconds) so every video frame is exact. Opened normally it just plays on a loop."""
import sys, pathlib
src = pathlib.Path(sys.argv[1]).read_text()
css = """
.reveal-art{will-change:transform}
.grain{display:none}
.fx{position:absolute;inset:0;width:1080px;height:1350px}
.ln{display:block;will-change:transform,opacity}
.stop{display:inline-block;transform-origin:50% 80%}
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
const label = document.querySelector('.label'), foot = document.querySelector('.foot'), stop = document.querySelector('.reveal-headline .stop');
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
// The full stop. DOT picks how it arrives; the travelling copy swaps for the real glyph when it lands.
const fly = document.createElement('i'); fly.style.cssText = 'position:absolute;display:block;background:#F2580F;z-index:2;pointer-events:none'; post.appendChild(fly);
let END, D, SQ;
function measure(){
  title.forEach(el => el.style.transform = 'none');
  const r = stop.getBoundingClientRect();
  END = [747, 961]; D = 26;
  const q = document.querySelector('.sq').getBoundingClientRect(); SQ = [q.x+q.width/2, q.y+q.height/2 + 14*(1-1)];
}
function place(x,y,w,h,round,o){ Object.assign(fly.style,{left:(x-w/2)+'px',top:(y-h/2)+'px',width:w+'px',height:h+'px',borderRadius:round,opacity:o}); }
const mix = (a,b,k) => a+(b-a)*k;
function bezier2(a,c,b,k){ return [mix(mix(a[0],c[0],k),mix(c[0],b[0],k),k), mix(mix(a[1],c[1],k),mix(c[1],b[1],k),k)]; }
function dot(t,p){
  let landed = false; fly.style.opacity = 0;
  if (DOT === 'quiet') landed = true;               // arrives as part of the last line
  if (DOT === 'drop') {                             // falls, one small bounce
    const fall = clamp((t-3.3)/.42), b = clamp((t-3.72)/.3);
    if (t >= 3.3) {
      let y = mix(END[1]-190, END[1], fall*fall), w = D, h = D;
      if (fall >= 1) { y = END[1] - 22*Math.sin(Math.PI*b); const sq = Math.max(0,1-(t-3.72)/.12); w = D*(1+.22*sq); h = D*(1-.22*sq); y += (D-h)/2; }
      landed = b >= 1; if (!landed) place(END[0],y,w,h,'50%',clamp((t-3.3)/.12));
    }
  }
  if (DOT === 'label') {                            // the label square travels down and rounds into the stop
    const k = at(t,3.2,1.05,inout);
    if (t >= 3.2) { landed = k >= 1; if (!landed) { const j = 1-k, C1 = [200,-60], C2 = [1100,200]; const [x,y] = [0,1].map(n => j*j*j*SQ[n] + 3*j*j*k*C1[n] + 3*j*k*k*C2[n] + k*k*k*END[n]); const d = mix(14,D,k); place(x,y,d,d,(50*clamp((k-.35)/.6))+'%',1); } }
  }
  if (DOT === 'light') {                            // rides the edge with the light, then peels off into place
    const LEAVE = .62, start = .5;
    const k = at(t,3.0,.85,inout);
    if (t >= start) {
      landed = k >= 1;
      if (!landed) {
        const on = point(Math.min(p,LEAVE));
        const [x,y] = k > 0 ? bezier2(point(LEAVE),[960,980],END,k) : on;
        const d = mix(13,D,k); place(x,y,d,d,'50%',at(t,start,.3));
      }
    }
  }
  stop.style.opacity = landed ? 1 : 0;
}
measure();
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
  dot(t, p);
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
src = src.replace('const DUR = 7;', 'const DUR = 7;\nconst DOT = "%s";' % (sys.argv[3] if len(sys.argv) > 3 else "quiet"))
pathlib.Path(sys.argv[2]).write_text(src)
