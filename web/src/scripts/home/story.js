import Lenis from 'lenis';

(() => {
  const $ = id => document.getElementById(id);
  const hero = $('hero'), input = $('idea'), go = $('go'), chips = [...document.querySelectorAll('.chip')];
  const scrollDown = $('scroll-down');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sync = () => { go.disabled = !input.value.trim(); };

  /* ---------- light curtain ----------
     Each column is one fold of light. Its brightness comes from a sharpened sine (the pleats),
     its height from slow noise (some folds reach higher than others), and the whole field is brighter
     towards the bottom and the sides. Drawn at 150×56 and stretched, so it reads as soft, blurred streaks. */
  const cv = $('curtain'), cx = cv.getContext('2d'), W = cv.width, H = cv.height, img = cx.createImageData(W, H), d = img.data;
  const nz = a => .5 + .3 * Math.sin(a * 1.7) + .2 * Math.sin(a * 3.3 + 1.3);
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  let phone = innerWidth < 760;
  addEventListener('resize', () => { phone = innerWidth < 760; });
  const col = new Float32Array(W), top = new Float32Array(W);
  function draw(t) {
    for (let x = 0; x < W; x++) {
      const u = x / W;
      const warp = Math.sin(x * .09 + t * .2) * 2.2 + Math.sin(x * .027 - t * .09) * 3.1;
      const p = .5 + .5 * Math.sin(x * .62 + warp + t * .3);
      const amp = .35 + .65 * nz(x * .17 + t * .06);   // some folds catch more light than others
      col[x] = Math.pow(p, 2.2) * amp * (phone ? .6 : .3 + .55 * sm(.12, .46, Math.abs(u - .5)));
      top[x] = .2 + .55 * nz(x * .045 + t * .07) + .2 * nz(x * .21 - t * .11);
    }
    for (let y = 0; y < H; y++) {
      const v = y / (H - 1);
      for (let x = 0; x < W; x++) {
        const reach = 1 - top[x];
        const k = Math.min(1, col[x] * (.06 + .94 * sm(reach - .18, reach + .5, v)));
        const i = (y * W + x) * 4;
        d[i] = 255 * Math.min(1, k * 1.15);
        d[i + 1] = 118 * Math.pow(k, 1.35);
        d[i + 2] = 34 * k * k;
        d[i + 3] = 255;
      }
    }
    cx.putImageData(img, 0, 0);
  }
  const t0 = performance.now();
  let raf = 0, last = 0;
  function loop(now) {
    if (hero.classList.contains('lost')) { raf = 0; return; }   // hidden behind the grid after launch: stop asking for frames
    raf = requestAnimationFrame(loop);
    if (now - last < 12) return;   // every frame (capped near 60fps), so the slow light never steps
    last = now;
    draw(4 + (now - t0) / 1000);
  }
  draw(4);
  if (!reduce) raf = requestAnimationFrame(loop);
  document.addEventListener('visibilitychange', () => {
    if (reduce) return;
    cancelAnimationFrame(raf);
    if (!document.hidden) raf = requestAnimationFrame(loop);
  });


  /* ---------- placeholder slowly types example ideas while the bar is empty ---------- */
  const base = 'Describe your startup idea…';
  const examples = ['An AI that writes my investor updates', 'Duolingo, but for coding', 'An agent that answers support tickets', 'AI travel planner for families'];
  if (!reduce) setTimeout(() => {
    let i = 0, c = 0, dir = 1, hold = 0;
    setInterval(() => {
      if (document.activeElement === input || input.value) { if (input.placeholder !== base) input.placeholder = base; return; }
      if (hold > 0) { hold--; return; }
      const s = examples[i];
      c += dir;
      if (c > s.length) { dir = -1; hold = 40; c = s.length; }
      else if (c < 0) { dir = 1; c = 0; i = (i + 1) % examples.length; hold = 6; input.placeholder = base; return; }
      input.placeholder = c === 0 ? base : s.slice(0, c);
    }, 55);
  }, 2200);

  /* ---------- a chip types its idea into the bar ---------- */
  let typing = null;
  function typeIn(text) {
    clearInterval(typing);
    input.value = ''; sync();
    if (reduce) { input.value = text; sync(); go.focus(); prepSoon(); return; }
    let n = 0;
    typing = setInterval(() => {
      input.value = text.slice(0, ++n); sync();
      if (n >= text.length) { clearInterval(typing); go.focus({ preventScroll: true }); prepSoon(); }
    }, 24);
  }
  chips.forEach(ch => ch.addEventListener('click', () => {
    chips.forEach(o => o.setAttribute('aria-pressed', o === ch ? 'true' : 'false'));
    typeIn(ch.textContent.trim());
  }));
  input.addEventListener('input', () => {
    clearInterval(typing); sync();
    chips.forEach(o => o.setAttribute('aria-pressed', o.textContent.trim() === input.value.trim() ? 'true' : 'false'));
  });

  /* ---------- part two: the build ---------- */
  const SCROLL_IDEA = 'ChatGPT for lawyers';
  const PRODUCTS = {
    'AI note-taker for doctors': ['MediScribe AI', 'Supercharge your clinical notes with AI', 'The all-in-one AI scribe that saves doctors hours every day.'],
    'An agent that books my meetings': ['Bookly AI', 'Your AI-powered scheduling assistant', 'Let intelligent agents book, move and manage every meeting for you.'],
    [SCROLL_IDEA]: ['LexGPT', 'Revolutionize legal work with AI', 'The all-in-one AI platform that helps law firms work smarter, faster, and better.'],
    'AI copilot for sales teams': ['SalesPilot AI', 'Supercharge your sales team with AI', 'AI-powered insights that help every rep close more deals, faster.']
  };
  const STOP = new Set('a an the ai that for my me with and to of but app agent agents tool tools which who your i it in on is are like using via chatgpt gpt copilot build builds helps help'.split(' '));
  function productFor(idea) {
    if (PRODUCTS[idea]) return PRODUCTS[idea];
    const words = (idea.toLowerCase().match(/[a-z]+/g) || []).filter(w => w.length > 2 && !STOP.has(w));
    let w = words.sort((a, b) => b.length - a.length)[0] || 'neural';
    if (w.length > 5 && w.endsWith('s')) w = w.slice(0, -1);
    w = w.slice(0, 9);
    const h = [...idea].reduce((a, c) => a + c.charCodeAt(0), 0);
    const name = w[0].toUpperCase() + w.slice(1) + ['ly AI', 'ify', 'Flow AI', 'Pilot', 'GPT'][h % 5];
    return [name, 'Supercharge your workflow with AI-powered agents', 'The all-in-one AI platform that helps teams work smarter, faster, and better.', w[0].toUpperCase() + w.slice(1)];
  }

  const pg = $('pg'), vp = $('vp'), win = $('win'), steps = [...document.querySelectorAll('#steps li')];
  const slots = [...pg.querySelectorAll('.slot')];
  const fit = () => pg.style.setProperty('--s', (vp.clientWidth / 960).toFixed(4));
  new ResizeObserver(fit).observe(vp);

  /* ---------- part three: the launch ---------- */
  const CLONES = {
    'AI note-taker for doctors': ['clinical notes', 'ScribeMD,MedNote AI,DocScribe,ClinicGPT,NoteMD AI,ChartPilot,MediNote,ScribeFlow AI,DocuMed AI,CareScribe,MedScribe,NotesMD,ClinicNote AI,ScribeBot,MedFlow AI,DocNote AI'],
    'An agent that books my meetings': ['calendar', 'MeetFlow AI,Schedulr,BookBot AI,Slotify,AgendaGPT,MeetPilot,TimeWise AI,Bookify,CalPilot,MeetGPT,Slotly AI,AgentCal,Bookwise AI,Meetly,ScheduleGPT,TimeFlow AI'],
    'ChatGPT for lawyers': ['legal work', 'LegalGPT,CaseFlow AI,LawPilot,LexiAI,CounselGPT,BriefBot,Lawly AI,CaseGPT,LexFlow,Legalify,JurisGPT,BriefPilot,LawFlow AI,DocketGPT,Counselly,LexBot'],
    'AI copilot for sales teams': ['sales pipeline', 'DealPilot AI,CloseGPT,PipelineAI,SellFlow,RevPilot,QuotaAI,LeadGPT,Salesly AI,DealFlow AI,PitchGPT,CloseBot,RevFlow AI,Leadify,QuotaPilot,SalesGPT,DealBot'],
    '': ['workflow', 'Neuralify,Promptly AI,AgentFlow,Synthify,Cognify,Aigent,Hyperprompt,Vectorly,MindStack,Autopilotly,Lumen AI,Smartly,DeepThing,Orbit AI,Gradientic,Agentic OS']
  };
  const HEADS = ['Supercharge your {n} with AI', 'Your AI-powered {n} assistant', 'Revolutionize {n} with AI', '{N} on autopilot', 'The AI platform for {n}', '10x your {n} with AI agents', 'AI that handles your {n}', 'The future of {n} is here'];
  const lgridg = $('lgridg'), lgrid = $('lgrid'), lpan = $('lpan');
  let cur = null;
  const SUBS = ['The all-in-one AI platform that helps teams work smarter, faster, and better.', 'Save hours every week with intelligent automation.', 'Built with cutting-edge AI to transform the way you work.', 'Join thousands of teams already moving faster with AI.'];
  const urlFor = n => n.replace(/\s*AI$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '') + '.ai';

  /* ---------- part four: the statement and the answer ---------- */
  const ygi = $('ygi'), ywin = $('ywin'), yvp = $('yvp'), ypg = $('ypg'), ygen = $('ygen'), yedge = $('yedge'), sh = $('sh'), yslot = $('yslot');
  new ResizeObserver(() => yvp.style.setProperty('--s', (yvp.clientWidth / 960).toFixed(4))).observe(yvp);
  const WAVE = [6, 12, 22, 14, 30, 18, 9, 24, 34, 20, 12, 26, 16, 8, 19, 28, 13, 22, 10, 6, 15, 24, 30, 17, 9, 13, 21, 11, 7, 5];
  // photographs for the hand-made pages, inlined so the page stays one file (Unsplash License; credits in photos/SOURCES.md)
  const PHOTOS = { lex: 'data:image/jpeg;base64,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' };   // Gylain Omer, unsplash.com/photos/pXKv-0-aYDY
  const DESIGNS = {
    'AI note-taker for doctors': ['t-med', '#3d7a5c', `
      <div class="yn"><span class="yl"><i class="mk"></i>MediScribe</span><span class="yk"><span>How it works</span><span>Security</span><span>Pricing</span></span><span class="yb">Book a demo</span></div>
      <div class="yh"><div><h3>Look at your <em>patient</em>, not your screen.</h3>
        <p class="ys">MediScribe listens to the visit and writes the note in your words, ready to sign before the next patient walks in.</p>
        <div class="yc"><span class="y1">Start free trial</span><span>&#9654;&#xFE0E;&nbsp; Hear a sample</span></div></div>
        <div class="note"><div class="nt"><b>Visit note</b><span>09:42 · Dr. Amin</span></div>
          <div class="nl"><i>S</i>Dry cough for 3 days, worse at night.</div>
          <div class="nl"><i>O</i>Temp 37.9 °C. Chest clear.</div>
          <div class="nl"><i>A</i>Likely viral bronchitis.</div>
          <div class="nl"><i>P</i>Rest, fluids, review in a week.</div>
          <div class="nf"><span>Drafted in 40 s</span><span class="sg">Sign note</span></div></div></div>`],
    'An agent that books my meetings': ['t-book', '#2a45ff', `
      <div class="yn"><span class="yl"><i class="mk"></i>bookly</span><span class="yk"><span>How it works</span><span>Pricing</span></span><span class="yb">Add to Gmail</span></div>
      <div class="yh"><div><h3>Never type “does Tuesday work?” again.</h3>
        <p class="ys">Cc Bookly on any email. It finds a time that suits everyone, sends the invite and handles the reschedule.</p>
        <div class="yc"><span class="y1">Try it free</span><span>See how it works</span></div></div>
        <div class="mail"><div class="m1"><span class="mh">To: Sam · Cc: Bookly</span>Hi Sam, looping in Bookly to find us a time.</div>
          <div class="m2"><span class="mh">Bookly</span>Done. Tuesday at 14:30 works for you both. The invite is in your calendars.<br><span class="tag">Booked</span></div></div></div>`],
    'ChatGPT for lawyers': ['t-lex', '#e9e1cf', `
      <div class="yn"><span class="yl"><svg viewBox="0 0 17 17" aria-hidden="true"><path d="M2 15V2h3.2v10.2H15V15z" fill="#191917"/><path d="M8 2h7v3H8z" fill="#191917" opacity=".35"/></svg>LexGPT</span><span class="yk"><span>Platform</span><span>For firms</span><span>Security</span><span>Pricing</span></span><span class="yb">Book a demo</span></div>
      <div class="lh"><div class="lt"><div><span class="le">Contract review for law firms</span>
          <h3>Read the contract in minutes. Bill for the judgement.</h3></div>
        <div><p class="ys">LexGPT redlines every clause, flags the risk and cites its sources, so your associates start from a reviewed first draft.</p>
          <span class="lb">Request a demo</span></div></div>
        <div class="lp">${PHOTOS.lex ? `<img src="${PHOTOS.lex}" alt="">` : ''}</div></div>`],
    'AI copilot for sales teams': ['t-sales', '#c4f24a', `
      <div class="yn"><span class="yl"><i class="mk"></i>SalesPilot</span><span class="yk"><span>Product</span><span>Customers</span><span>Pricing</span></span><span class="yb">Get a demo</span></div>
      <div class="yh"><div><h3>Know what to say <em>before</em> they ask.</h3>
        <p class="ys">SalesPilot listens to every call and gives each rep the next best line, live.</p>
        <div class="yc"><span class="y1">Get a demo</span><span class="y2">Watch a live call</span></div></div>
        <div class="call"><div class="ch"><span class="lv">● Live</span><span>Acme Corp · 12:04</span></div>
          <div class="wv">${WAVE.map(h => `<i style="height:${h}px"></i>`).join('')}</div>
          <div class="q"><span>Prospect</span>“What does it cost for 50 seats?”</div>
          <div class="sug"><span>Say next</span>“Annual plan, 18% off, and free onboarding.”</div></div></div>`]
  };
  // calm palettes for typed ideas: background, ink, accent, text on accent
  const GEN = [['#f1ede4', '#18181b', '#2f6b4f', '#f1ede4'], ['#0f1c26', '#efe9dc', '#e8b64c', '#0f1c26'], ['#ecf0f4', '#101828', '#2f52ff', '#ffffff'], ['#f6efe6', '#22150f', '#d6336c', '#ffffff']];
  function design(c) {
    let d = DESIGNS[c.idea];
    if (!d) {
      const h = [...c.idea].reduce((a, ch) => a + ch.charCodeAt(0), 0), p = GEN[h % GEN.length];
      d = ['t-gen', p[2], `
      <div class="yn"><span class="yl"><i class="mk"></i><span class="gn"></span></span><span class="yk"><span>How it works</span><span>Pricing</span></span><span class="yb">Sign in</span></div>
      <div class="yh"><div><h3 class="gh"></h3>
        <p class="ys">Built to do one job properly, so you get your hours back.</p>
        <div class="yc"><span class="y1">Get early access</span><span>See how it works</span></div></div>
        <div class="gv"><div class="gm"></div><div class="gl"><i></i><i></i><i></i></div></div></div>`];
      ypg.style.cssText = `--pb:${p[0]};--pi:${p[1]};--pa:${p[2]};--pc:${p[3]}`;
    } else ypg.removeAttribute('style');
    ypg.className = 'ypg ' + d[0];
    ypg.innerHTML = d[2];
    yslot.style.setProperty('--glow', d[1]);
    if (d[0] === 't-gen') {
      const name = c.name.replace(/\s*AI$/, '');
      let line = c.idea.replace(/\bmy\b/gi, 'your').replace(/\bme\b/gi, 'you').replace(/\bI'm\b/g, 'you’re').replace(/\bI\b/g, 'you').replace(/\s+/g, ' ');
      line = line[0].toUpperCase() + line.slice(1);
      if (!/[.!?]$/.test(line)) line += '.';
      ypg.querySelector('.gn').textContent = name;
      const gm = ypg.querySelector('.gm');
      gm.textContent = name.toLowerCase();
      gm.style.setProperty('--gs', Math.min(76, Math.floor(560 / name.length)) + 'px');
      const gh = ypg.querySelector('.gh');
      gh.textContent = line;
      gh.classList.toggle('lg', line.length > 40);
    }
    fillKit(c, d);
  }


  /* ---------- part five: the kit, drawn in their brand ---------- */
  const kit = $('kit'), kin = $('kin'), kslot = $('kslot'), kbento = $('kbento');
  // what each startup's kit says: its colours, its typefaces, a post, a video, a number worth tracking and three leads
  const KITS = {
    't-lex': { sw: [['Paper', '#F8F7F3'], ['Ink', '#191917'], ['Stone', '#CFC9BD'], ['Brass', '#9C7B4E']], ty: ['Newsreader', 'Inter Tight'],
      post: 'A 40-page contract, reviewed before your coffee cools.', m: ['Demo requests', '48', '+22%'],
      crm: [['Hale & Brook LLP', 'Demo booked'], ['Okafor Legal', 'Trial'], ['Lindqvist & Co', 'New lead']] },
    't-med': { sw: [['Linen', '#F2EEE5'], ['Pine', '#15332A'], ['Sage', '#3D7A5C'], ['Mint', '#E1EBE1']], ty: ['Instrument Serif', 'Inter Tight'],
      post: 'Your notes, written before the next patient walks in.', m: ['Trial sign-ups', '126', '+18%'],
      crm: [['Riverside Clinic', 'Demo booked'], ['Dr. Amara Osei', 'Trial'], ['Northgate Practice', 'New lead']] },
    't-book': { sw: [['Blue', '#2A45FF'], ['Cream', '#FFF6E6'], ['Sun', '#FFD84A'], ['Night', '#16163A']], ty: ['Bricolage Grotesque', 'Inter Tight'],
      post: 'Cc Bookly. Get your Tuesdays back.', m: ['Sign-ups', '2,340', '+31%'],
      crm: [['Sam Patel', 'Active'], ['Lena Fischer', 'Invited'], ['Noah Kim', 'Waitlist']] },
    't-sales': { sw: [['Night', '#0B110D'], ['Chalk', '#F1F5EE'], ['Volt', '#C4F24A'], ['Moss', '#141D17']], ty: ['Inter Tight', 'JetBrains Mono'],
      post: 'Your best rep, on every call.', m: ['Demo requests', '64', '+27%'],
      crm: [['Acme Corp', 'Demo booked'], ['Brightline', 'Trial'], ['Northwind', 'New lead']] }
  };
  const SERIES = [47, 48, 42, 44, 37, 39, 32, 34, 26, 28, 20, 15];   // the chart, in a 200×60 box: a good week
  const chartPath = () => {
    const P = SERIES.map((y, i) => [i * 188 / (SERIES.length - 1), y]);
    let d = `M${P[0][0]},${P[0][1]}`;
    for (let i = 0; i < P.length - 1; i++) {   // a soft curve through every point
      const a = P[i - 1] || P[i], b = P[i], c = P[i + 1], e = P[i + 2] || c;
      d += ` C${(b[0] + (c[0] - a[0]) / 6).toFixed(1)},${(b[1] + (c[1] - a[1]) / 6).toFixed(1)} ${(c[0] - (e[0] - b[0]) / 6).toFixed(1)},${(c[1] - (e[1] - b[1]) / 6).toFixed(1)} ${c[0].toFixed(1)},${c[1]}`;
    }
    return [d, `${d} L188,60 L0,60Z`, P[P.length - 1]];
  };
  const ICON = {
    heart: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 13.4S2.2 10 2.2 6.1A3 3 0 0 1 8 4.7a3 3 0 0 1 5.8 1.4C13.8 10 8 13.4 8 13.4z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>',
    talk: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3.5h10v7H7.5L4.5 13v-2.5H3z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>',
    share: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M9.5 3.5 13 7l-3.5 3.5M13 7H7.5A4.5 4.5 0 0 0 3 11.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    play: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 1.2v9.6L10.4 6z" fill="currentColor"/></svg>'
  };
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  function fillKit(c, d) {
    const cls = d[0], yl = ypg.querySelector('.yl'), name = yl.textContent.trim(), head = ypg.querySelector('h3').textContent.trim();
    let k = KITS[cls];
    if (!k) {
      const v = n => ypg.style.getPropertyValue(n).trim().toUpperCase();
      k = { sw: [['Base', v('--pb')], ['Ink', v('--pi')], ['Accent', v('--pa')]], ty: ['Bricolage Grotesque', 'Inter Tight'],
        post: `${name} is live. Get your hours back.`, m: ['Sign-ups', '312', '+24%'],
        crm: [['Priya Nair', 'Active'], ['Tom Becker', 'Invited'], ['Ana Lima', 'Waitlist']] };
    }
    $('rname').textContent = name;
    kit.className = 'kit pad ' + cls;
    kit.style.cssText = ypg.getAttribute('style') || '';
    const mark = `<span class="kmk">${yl.firstElementChild.outerHTML}</span>`;
    const tile = s => kit.querySelector('.' + s);
    tile('klogo').innerHTML = `<div class="kq"><div class="klz"><span class="yl">${yl.innerHTML}</span></div><span class="kcap kmono">Logo</span><span class="kcap r kmono">Clear space</span></div>`;
    tile('kbrand').innerHTML = `<div class="kq"><div class="ksw">${k.sw.map(([n, h]) => `<div><i style="background:${h}"></i><b>${n}</b><span class="kmono">${h}</span></div>`).join('')}</div>
      <div class="kty"><span class="kaa kdf">Aa</span><span class="ktn kmono">${k.ty[0]}<br>${k.ty[1]}</span></div></div>`;
    tile('kpost').innerHTML = `<div class="kq"><div class="kph"><span class="kav">${mark}</span><b>${esc(name)}</b><span>· Sponsored</span></div>
      <p class="kpq kdf">${esc(k.post)}</p>
      <div class="kpf"><span>${ICON.heart}248</span><span>${ICON.talk}31</span><span>${ICON.share}18</span></div></div>`;
    const v = tile('kvid'), photo = cls === 't-lex' && PHOTOS.lex;
    v.classList.toggle('ph', !!photo);
    v.innerHTML = `${photo ? `<img src="${PHOTOS.lex}" alt="">` : `<span class="kvw kdf">${esc(name[0].toUpperCase())}</span>`}
      <span class="kpl">${ICON.play}</span><div class="kvt kdf">${esc(name)} in 60 seconds</div><div class="kvb kmono"><i></i><span>0:14 / 1:00</span></div>`;
    const [line, area, end] = chartPath();
    tile('ktrack').innerHTML = `<div class="kq"><div class="kmh"><span>${k.m[0]}</span><span>This week</span></div>
      <div class="kmn"><b class="kdf">${k.m[1]}</b><em>${k.m[2]}</em></div>
      <div class="kgr"><svg viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true"><path class="ga" d="${area}"/><path class="gl" d="${line}"/></svg><i class="gd" style="left:${end[0] / 2}%;top:${(end[1] / 60 * 100).toFixed(2)}%"></i></div></div>`;
    const ini = n => n.split(/\s+/).filter(w => /^[A-Z]/.test(w) && !/^Dr\.?$/.test(w)).slice(0, 2).map(w => w[0]).join('');
    tile('kcrm').innerHTML = `<div class="kq"><div class="kmh"><span>Pipeline</span><span>12 new this week</span></div>` +
      k.crm.map(([n, s], i) => `<div class="kr"><i>${ini(n)}</i><b>${esc(n)}</b><span class="${i ? '' : 'on'}">${s}</span></div>`).join('') + '</div>';
    // the headline of their site, mid-edit: the last phrase selected, the caret after it
    const sent = head.match(/[^.!?]+[.!?]+/g) || [head], last = sent[sent.length - 1].trim();
    let a, b;
    if (sent.length > 1 && last.split(' ').length <= 5) { a = head.slice(0, head.lastIndexOf(last)); b = last; }
    else { const w = head.split(' '); a = w.slice(0, -2).join(' ') + ' '; b = w.slice(-2).join(' '); }
    tile('kedit').innerHTML = `<div class="kq"><div class="keb"><span>Editing · Home</span><b>Publish</b></div>
      <div class="ketb"><span>B</span><span><i>I</i></span><span>Link</span><span>Aa</span></div>
      <p class="ket kdf">${esc(a)}<mark>${esc(b)}</mark><i class="kcar"></i></p>
      <p class="kes">${esc(ypg.querySelector('.ys').textContent.trim())}</p><div class="kef"><span>Saved</span><span>Preview</span></div></div>`;
  }
  // sizes the kit for this screen: the site's tile takes about two thirds of the height, the rest share what's left
  function layoutKit(f) {
    const ya = f.width / f.height, narrow = innerWidth <= 900;
    kit.style.setProperty('--ya', ya.toFixed(4));
    kit.style.removeProperty('--cw');
    kbento.style.removeProperty('height'); kbento.style.removeProperty('flex'); kin.style.removeProperty('justify-content');
    kit.style.removeProperty('--khh');
    const heads = [...kit.querySelectorAll('.kch')], hh = narrow ? 0 : Math.ceil(Math.max(...heads.map(e => e.getBoundingClientRect().height)));
    if (!narrow) kit.style.setProperty('--khh', hh + 'px');
    const b = kbento.getBoundingClientRect(), gap = parseFloat(getComputedStyle(kbento).rowGap) || 14;
    let cw;
    if (!narrow) {
      const colH = b.height - hh - gap;
      cw = Math.max(b.width * .36, Math.min(b.width * .5, colH * .64 * ya));
      // a tall screen: the site's tile is already as wide as it gets, so stop the columns at the height that suits it
      const want = Math.ceil(cw / ya / .64);
      if (want < colH - 8) { kbento.style.height = (want + hh + gap) + 'px'; kbento.style.flex = 'none'; kin.style.justifyContent = 'center'; }
      else kbento.style.removeProperty('flex');
    }
    else { const row = parseFloat(getComputedStyle(kit).getPropertyValue('--krow')) || 84; cw = Math.min(b.width, Math.max(b.width * .55, (b.height - 3 * row - 3 * gap) * ya)); }
    kit.style.setProperty('--cw', cw.toFixed(1) + 'px');
    const s = kslot.getBoundingClientRect(), z = s.width / f.width;
    kit.style.setProperty('--kr', (12 * z).toFixed(2) + 'px');
    // the logo fills about half its sheet
    const lz = kit.querySelector('.klz .yl'), lt = kit.querySelector('.klogo').getBoundingClientRect();
    kit.style.setProperty('--lz', 1);
    const lr = lz.getBoundingClientRect();
    kit.style.setProperty('--lz', Math.max(.6, Math.min(2.8, lt.width * .5 / lr.width, lt.height * .2 / lr.height)).toFixed(3));
    // on a short screen the kit runs past the bottom: it pans up once it has arrived
    const hr = hero.getBoundingClientRect();
    let bottom = 0;
    kit.querySelectorAll('.kt').forEach(t => { bottom = Math.max(bottom, t.getBoundingClientRect().bottom); });
    const over = Math.ceil(bottom - (hr.bottom - 14)), pan = over > 6 ? over : 0;   // a few px short of the margin isn't worth a move
    const to = dy => `translate(${(s.left - f.left).toFixed(2)}px,${(s.top - f.top - dy).toFixed(2)}px) scale(${z.toFixed(5)})`;
    return { to: to(0), toPan: to(pan), pan, z, sx: s.left + s.width / 2, sy: s.top + s.height / 2 };
  }

  // where the pass sits, and how far the price must pan up on a short screen
  function layoutPrice() {
    const r = document.querySelector('#pricing .tkm').getBoundingClientRect(), prin = $('prin');
    return { sx: r.left + r.width / 2, sy: r.top + r.height / 2, pan: Math.max(0, Math.ceil(prin.offsetHeight - hero.clientHeight)) };
  }

  /* ---------- the grid of look-alikes ---------- */
  function buildGrid(r) {
    const vw = innerWidth, vh = hero.clientHeight, small = vw < 760;
    const cw = Math.round(small ? vw * .36 : Math.min(230, Math.max(150, vw * .14)));
    const k = cw / r.width, ch = r.height * k, gap = small ? 10 : 16;
    const cols = Math.ceil(vw / (cw + gap)) + 2 | 1, above = Math.ceil(vh / 2 / (ch + gap)) + 1, rows = above * 2 + 4;
    const mc = cols >> 1, mr = above, mineAt = mr * cols + mc;
    const [noun, list] = CLONES[cur.idea] || CLONES[''];
    const names = list.split(',');
    if (cur.root) names.push(...['GPT', 'Flow AI', 'ly', ' AI', 'Pilot', 'ify', 'Bot'].map(s => cur.root + s).filter(n => n !== cur.name));
    const N = noun[0].toUpperCase() + noun.slice(1);
    // template: a copy of the build window in its finished state, minus ids and skeletons
    const tpl = win.cloneNode(true);
    tpl.removeAttribute('style'); tpl.className = 'win s1';
    const tpg = tpl.querySelector('.pg');
    tpg.className = 'pg s1 s2 s3 s4 s5 s6';
    tpl.querySelectorAll('.slot').forEach(e => e.classList.add('on'));
    tpl.querySelector('.wurl').textContent = cur.url;
    tpl.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
    tpl.querySelectorAll('.sk').forEach(e => e.remove());
    let seed = 7;
    const rnd = n => (seed = (seed * 16807) % 2147483647) % n;   // repeatable picks, no visible bands
    const frag = document.createDocumentFragment();
    for (let i = 0; i < cols * rows; i++) {
      const c = document.createElement('div'), w = tpl.cloneNode(true);
      c.className = 'mc';
      if (i === mineAt) c.classList.add('mine');
      else {
        const name = names[rnd(names.length)];
        w.querySelector('.pname').textContent = name;
        w.querySelector('.ph1 .rl').textContent = HEADS[rnd(HEADS.length)].replace('{n}', noun).replace('{N}', N);
        w.querySelector('.psub .rl').textContent = SUBS[rnd(SUBS.length)];
        w.querySelector('.wurl').textContent = urlFor(name);
        w.querySelector('.pbg').style.filter = `hue-rotate(${rnd(36) - 18}deg)`;
      }
      c.append(w); frag.append(c);
    }
    const twin = frag.cloneNode(true);   // the grey copy (each card greyed once, when it's painted)
    lgrid.replaceChildren(frag);
    lgridg.replaceChildren(twin);
    lgrid.style.cssText = `--cols:${cols};--cw:${cw}px;--gap:${gap}px;--chh:${ch.toFixed(2)}px;--ww:${r.width}px;--k:${k.toFixed(5)};--rad:${(12 * k).toFixed(2)}px`;
    const left = vw / 2 - (mc * (cw + gap) + cw / 2), top = vh / 2 - (mr * (ch + gap) + ch / 2);
    lgrid.style.left = left + 'px'; lgrid.style.top = top + 'px';
    lgridg.style.cssText = lgrid.style.cssText;
    // the camera starts so their card sits exactly where the preview window is
    const hr = hero.getBoundingClientRect();
    const fx = left + mc * (cw + gap), fy = top + mr * (ch + gap), z = 1 / k;
    const tx = (r.left - hr.left) - left - z * (fx - left), ty = (r.top - hr.top) - top - z * (fy - top);
    return {
      from: `translate(${tx}px,${ty}px) scale(${z})`,
      winTo: `translate(${fx + hr.left - r.left}px,${fy + hr.top - r.top}px) scale(${k})`,
      row: ch + gap, fx: fx + hr.left, fy: fy + hr.top, cw, ch
    };
  }

  /* ---------- the story as one timeline ----------
     Everything after the prompt bar is one timeline, counted in story-milliseconds. The page is tall and the hero sticks
     to the top; how far you've scrolled is where you are in the story. Every movement is a paused Web Animation whose
     time is set from the scroll, so scrolling back plays it backwards, exactly. Build my idea and Launch now simply
     scroll the page for you at story speed, and any scroll of yours takes over. */
  const STEP = 720, RUN = 600, LEAD = 900;               // one log line every 0.72s, once the idea has landed in the log
  const BUILD = (steps.length - 1) * STEP + RUN;          // 4.2s of building, shown on the clock as 15s
  const T_DONE = LEAD + BUILD;                           // ready
  const T_LAUNCHABLE = T_DONE + 450;                     // Launch now appears
  const A_END = T_DONE + 900;                            // where Build my idea stops
  const L = A_END + 900;                                 // the launch (a short hold before it)
  const G = L + 250;                                     // the camera starts pulling back
  const SOLVED = G + 12900;                              // the answer is complete: where Launch now stops
  const K0 = SOLVED + 600;                               // keep scrolling: the kit unfolds
  const P0 = K0 + 3900;                                  // the kit folds into the receipt printer
  const END = P0 + 3700;                                 // the receipt has printed; a short hold, then the page ends
  const RATE = .3, DEAD = 24;                            // px of scroll per story-ms; a little dead zone at the top
  const E_OUT = 'cubic-bezier(.2,.7,.2,1)', E_IO = 'cubic-bezier(.4,0,.2,1)', SOFT = 'cubic-bezier(.42,0,.3,1)';
  const SPEED = .82;                                      // autoplay runs the story a little slower than real time
  const story = $('story'), main = [...document.querySelectorAll('.main>*')];
  const ldim = document.querySelector('.ldim'), lmsg = document.querySelector('.lmsg'), ldim2 = document.querySelector('.ldim2'), sdim = document.querySelector('.sdim');
  const blog = document.querySelector('.blog'), bfoot = document.querySelector('.bfoot'), buildEl = $('build'), nav = document.querySelector('.nav');
  const yveil = document.querySelector('.yveil');

  let TL = [], geo = null, fly = null, flyEnd = 0;
  // one paused animation per element and property, keyframed at story times: [[t, value, easing to the next], ...]
  function track(el, prop, pts, pseudo) {
    const kf = pts.map(([t, v, e]) => ({ offset: Math.min(1, Math.max(0, t / END)), [prop]: v, easing: e === 'ease' ? SOFT : e || 'linear' }));
    if (kf[0].offset > 0) kf.unshift({ offset: 0, [prop]: pts[0][1] });
    if (kf[kf.length - 1].offset < 1) kf.push({ offset: 1, [prop]: pts[pts.length - 1][1] });
    const o = { duration: END, fill: 'both' };
    if (pseudo) o.pseudoElement = pseudo;
    const a = el.animate(kf, o);
    a.pause(); TL.push(a);
  }
  const fadeIn = (el, t, d, dy, e = E_OUT) => {
    track(el, 'opacity', [[t, 0, 'ease'], [t + d, 1]]);
    if (dy) track(el, 'transform', [[t, `translateY(${dy}px)`, e], [t + d + 200, 'none']]);
  };

  function prepare(idea) {
    const [name, h1, sub, root] = productFor(idea);
    cur = { idea, name, h1, root, url: urlFor(name) };
    $('bidea').textContent = idea;
    pg.querySelector('.pname').textContent = name;
    $('ph1').textContent = h1; $('psub').textContent = sub;
    $('bname').textContent = name;
    fit();
    design(cur);
    build();
  }

  // everything that depends on the layout: the grid, the copies, and every track
  function build() {
    TL.forEach(a => a.cancel()); TL = [];
    const hr = hero.getBoundingClientRect(), r = win.getBoundingClientRect();
    geo = buildGrid(r);
    const mine = lgrid.querySelector('.mc.mine'), g = mine.querySelector('.pg').cloneNode(true);
    g.removeAttribute('style');
    ygi.replaceChildren(g);
    $('yurl').textContent = cur.url;

    /* part one leaves */
    track(nav, 'opacity', [[0, 1, 'ease'], [600, 0], [G + 12400, 0, E_OUT], [G + 12900, 1]]);
    track(nav, 'transform', [[0, 'none', 'ease'], [600, 'translateY(-6px)'], [G + 12400, 'translateY(-6px)', E_OUT], [G + 12900, 'none']]);
    main.forEach((el, i) => {
      const t = i === 1 ? 60 : 0;
      track(el, 'opacity', [[t, 1, 'ease'], [t + 600, 0]]);
      track(el, 'transform', [[t, 'none', 'ease'], [t + 600, 'translateY(-6px)']]);
    });
    // the idea lifts out of the bar and lands as the first line of the build log
    if (!fly) { fly = document.createElement('span'); fly.className = 'fly'; fly.setAttribute('aria-hidden', 'true'); hero.append(fly); }
    // The idea itself flies: it starts exactly where the typed text sits and lands in the title's place in the log.
    // When the title fits on one line the flying copy simply stays there as the title (the real one is only a
    // placeholder), so there is no hand-over at the end and nothing can jump in any browser. It leaves with the log.
    const cs = getComputedStyle(input), ir = input.getBoundingClientRect(), bi = $('bidea'), bcs = getComputedStyle(bi), br = bi.getBoundingClientRect();
    const fs = parseFloat(cs.fontSize), ts = parseFloat(bcs.fontSize), k = (ts / fs).toFixed(5), fly8 = 'cubic-bezier(.5,0,.15,1)';
    fly.textContent = cur.idea; fly.style.fontSize = fs + 'px'; fly.style.fontFamily = cs.fontFamily; fly.style.letterSpacing = cs.letterSpacing;
    const x0 = (ir.left - hr.left + parseFloat(cs.paddingLeft)).toFixed(2), y0 = Math.round(Math.round(ir.top - hr.top) + (ir.height - fs * 1.3) / 2);   // the input snaps its box to a whole pixel, then its text line: the copy starts on that same row
    const x1 = (br.left - hr.left).toFixed(2), y1 = br.top - hr.top;
    const at = (x, y, sc) => `translate(${x}px,${typeof y === 'number' ? y.toFixed(2) : y}px) scale(${sc})`;
    const oneLine = br.height < ts * 1.3 * 1.5;
    flyEnd = oneLine ? L + 400 : 1000;
    if (oneLine) {
      track(fly, 'transform', [[0, at(x0, y0, 1), fly8], [820, at(x1, y1, k)], [L, at(x1, y1, k), 'ease'], [L + 400, at(x1, y1 - 6, k)]]);
      track(fly, 'opacity', [[0, 1], [L, 1, 'ease'], [L + 400, 0]]);   // fully there on the very frame the typed text hides (shown by visibility)
      track(bi, 'opacity', [[0, 0], [1, 0]]);
    } else {
      // a long idea that wraps in the log (small phones): it lands, then softly gives way to the wrapped title
      track(fly, 'transform', [[0, at(x0, y0, 1), fly8], [820, at(x1, y1, k)]]);
      track(fly, 'opacity', [[0, 1], [760, 1, 'ease'], [1000, 0]]);
      track(bi, 'opacity', [[760, 0, 'ease'], [1000, 1]]);
    }

    /* part two: the build */
    track(buildEl, 'opacity', [[250, 0, 'ease'], [750, 1]]);
    track(win, 'opacity', [[LEAD, 0, 'ease'], [LEAD + 450, 1], [G + 550, 1, 'ease'], [G + 1000, 0]]);
    const zoom = 'cubic-bezier(.45,.05,.2,1)';
    track(win, 'transform', [[LEAD, 'translateY(10px) scale(.985)', 'ease'], [LEAD + 450, 'none'], [G, 'none', zoom], [G + 2200, geo.winTo]]);
    track(blog, 'opacity', [[L, 1, 'ease'], [L + 400, 0]]);
    track(blog, 'transform', [[L, 'none', 'ease'], [L + 400, 'translateY(-6px)']]);
    track(bfoot, 'opacity', [[T_LAUNCHABLE, 0, 'ease'], [T_LAUNCHABLE + 450, 1], [L, 1, 'ease'], [L + 400, 0]]);
    track(bfoot, 'transform', [[T_LAUNCHABLE, 'translateY(8px)', 'ease'], [T_LAUNCHABLE + 450, 'none'], [L, 'none', 'ease'], [L + 400, 'translateY(-6px)']]);

    /* part three: the launch. The grid is painted at 1% while Launch now waits, so the zoom starts without a hitch */
    track(lpan, 'opacity', [[T_DONE - 600, 0], [T_DONE - 599, .01], [G, .01, 'ease'], [G + 500, 1]]);
    track(lgrid, 'transform', [[G, geo.from, zoom], [G + 2200, 'none']]);
    track(lpan, 'transform', [[G + 2250, 'none', 'cubic-bezier(.3,0,.25,1)'], [G + 8650, `translateY(${-(geo.row * 1.6).toFixed(1)}px)`]]);
    // the grey twin fades in on top: nothing is filtered while it happens
    track(lgridg, 'opacity', [[G + 3650, .01, E_IO], [G + 4550, 1]]);
    // the dark layer and the question are painted at 1% as soon as the zoom settles
    track(ldim, 'opacity', [[G + 2500, 0], [G + 2501, .01], [G + 3900, .01, E_IO], [G + 4700, 1]]);
    track(lmsg, 'opacity', [[G + 2500, 0], [G + 2501, .01], [G + 3900, .01, E_IO], [G + 4450, 1], [G + 6900, 1, 'ease'], [G + 7500, 0]]);
    track(lmsg.querySelector('h2'), 'transform', [[G + 3900, 'translateY(10px)', E_OUT], [G + 4900, 'none']]);
    fadeIn(lmsg.querySelector('p'), G + 5000, 600, 4);

    /* part four: the statement and the answer */
    track(ldim2, 'opacity', [[G + 6900, 0, 'ease'], [G + 7900, .35]]);
    track(cv, 'opacity', [[G + 6900, 1, 'ease'], [G + 8100, 0]]);
    // the statement sits in the middle of the screen, then slides into its place in the left column
    const s1 = sh.querySelector('.s1'), s2 = sh.querySelector('.s2');
    const rg = document.createRange(); rg.selectNodeContents(s1);
    const t1 = rg.getBoundingClientRect();
    const dx = hr.left + hr.width / 2 - (t1.left + t1.width / 2), dy = hr.top + hr.height / 2 - (t1.top + t1.height / 2);
    const centre = `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px)`;
    track(sh, 'transform', [[G + 9000, centre, 'cubic-bezier(.45,0,.15,1)'], [G + 10150, 'none']]);
    fadeIn(s1, G + 7500, 800, 10);
    track(s1, 'color', [[G + 11150, '#f4f4f1', 'ease'], [G + 12050, '#77777c']]);
    // their window: painted at 1% exactly over their card, then it lifts out and flies to the right column
    const f = ywin.getBoundingClientRect();
    const cx = geo.fx, cy = geo.fy - geo.row * 1.6;
    const lift = `translate(${(cx - f.left).toFixed(2)}px,${(cy - f.top).toFixed(2)}px) scale(${(geo.cw / f.width).toFixed(5)},${(geo.ch / f.height).toFixed(5)})`;
    track(ywin, 'opacity', [[G + 7300, 0], [G + 7301, .01], [G + 9000, .01], [G + 9001, 1], [P0 + 600, 1, 'ease'], [P0 + 1000, 0]]);
    const kg = layoutKit(f), KE = 'cubic-bezier(.5,0,.15,1)';
    const pf = layoutPrice(), z2 = kg.z * .2;
    const yFold = `translate(${(pf.sx - f.width * z2 / 2 - f.left).toFixed(2)}px,${(pf.sy - f.height * z2 / 2 - f.top).toFixed(2)}px) scale(${z2.toFixed(5)})`;
    track(ywin, 'transform', [[G + 9080, lift, 'cubic-bezier(.62,0,.2,1)'], [G + 10380, 'none'], [K0 + 150, 'none', KE], [K0 + 1450, kg.to],
      ...(kg.pan ? [[K0 + 2500, kg.to, 'ease'], [K0 + 3300, kg.toPan]] : []), [P0 + 250, kg.pan ? kg.toPan : kg.to, 'cubic-bezier(.55,0,.3,1)'], [P0 + 1000, yFold]]);
    track(yveil, 'opacity', [[G + 9100, .78, 'ease'], [G + 10100, 0]]);
    track(sdim, 'opacity', [[G + 9000, 0, 'ease'], [G + 10200, 1]]);
    // the hand-made page wipes across the generic one, led by a thin line of light: two opposing transforms, no repaint
    const w = yvp.clientWidth, wipe = 'cubic-bezier(.65,0,.35,1)';
    track(ygen, 'transform', [[G + 10350, 'translateX(0)', wipe], [G + 11350, `translateX(${w}px)`]]);
    track(ygi, 'transform', [[G + 10350, 'translateX(0)', wipe], [G + 11350, `translateX(${-w}px)`]]);
    track(yedge, 'transform', [[G + 10350, 'translateX(0)', wipe], [G + 11350, `translateX(${w}px)`]]);
    track(yedge, 'opacity', [[G + 10350, 0], [G + 10470, 1], [G + 11200, 1], [G + 11350, 0]]);
    // "Yours won't." and the answer
    fadeIn(s2, G + 11150, 700, 12);
    track(yslot, 'opacity', [[G + 11150, 0, 'ease'], [G + 12350, 1], [K0, 1, 'ease'], [K0 + 450, 0]], '::before');
    fadeIn(sh.parentNode.querySelector('.sp'), G + 11900, 600, 8);
    fadeIn(sh.parentNode.querySelector('.sbtns'), G + 12050, 600, 8);
    fadeIn($('again2'), G + 12250, 600, 8);

    /* part five: the kit unfolds. The words leave, the crowd goes dark, their site shrinks into the middle of the kit
       and the other pieces slide out from behind it */
    const stext = sh.parentNode;
    track(stext, 'opacity', [[K0, 1, 'ease'], [K0 + 450, 0]]);
    track(stext, 'transform', [[K0, 'none', 'ease'], [K0 + 450, 'translateY(-10px)']]);
    track(document.querySelector('.kcue'), 'opacity', [[G + 12300, 0, 'ease'], [SOLVED, 1], [K0, 1, 'ease'], [K0 + 300, 0]]);
    track(document.querySelector('.kdim'), 'opacity', [[K0, 0, 'ease'], [K0 + 900, 1]]);
    const P = SOLVED + 150;   // nothing moves between the answer and the kit: the kit's layers are painted here, at 1%
    // in at t (painted at 1% from `from`), and out again at `out` if given
    const kIn = (el, t, d, dy, out, from = P) => {
      track(el, 'opacity', [[from, 0], [from + 1, .01], [t, .01, 'ease'], [t + d, 1], ...(out ? [[out, 1, 'ease'], [out + 400, 0]] : [])]);
      if (dy) track(el, 'transform', [[t, `translateY(${dy}px)`, E_OUT], [t + d + 200, 'none'], ...(out ? [[out, 'none', 'ease'], [out + 400, 'translateY(-8px)']] : [])]);
    };
    kIn(kit.querySelector('.k1'), K0 + 650, 700, 10, P0);
    kIn(kit.querySelector('.k2'), K0 + 850, 700, 10, P0 + 40);
    kIn(kit.querySelector('.kp'), K0 + 1100, 700, 8, P0 + 80);
    kIn(kit.querySelector('.klist'), K0 + 1250, 700, 8, P0 + 80);
    kIn(kslot, K0 + 1250, 350, 0, P0 + 250);
    const tiles = [...kit.querySelectorAll('.kt')].map(el => {
      const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      return { el, dx: (kg.sx - x) * .32, dy: (kg.sy - y) * .32, d: Math.hypot(kg.sx - x, kg.sy - y) };
    }).sort((p, q) => p.d - q.d);
    /* part six: everything folds into the pass, farthest first */
    const pg6 = layoutPrice(), FOLD = 'cubic-bezier(.55,0,.3,1)';
    const fold = [...tiles].sort((p, q) => q.d - p.d);
    tiles.forEach((o, i) => {
      const t = K0 + 1050 + i * 85, r = o.el.getBoundingClientRect(), j = fold.indexOf(o), o2 = P0 + 150 + j * 45;
      const fx2 = pg6.sx - (r.left + r.width / 2), fy2 = pg6.sy - (r.top + r.height / 2 - kg.pan);
      kIn(o.el, t, 550, 0, o2 + 300);
      track(o.el, 'transform', [[t, `translate(${o.dx.toFixed(1)}px,${o.dy.toFixed(1)}px)`, E_OUT], [t + 1050, 'none'],
        [o2, 'none', FOLD], [o2 + 700, `translate(${fx2.toFixed(1)}px,${fy2.toFixed(1)}px) scale(.2)`]]);
    });
    kit.querySelectorAll('.kch').forEach((el, i) => kIn(el, K0 + 1150 + i * 110, 650, 8, P0 + 40));   // the list arrives with the headline, before the pieces
    track(kit.querySelector('.kgr svg'), 'clipPath', [[K0 + 1750, 'inset(0 100% 0 0)', E_IO], [K0 + 2850, 'inset(0 0% 0 0)']]);
    track(kit.querySelector('.gd'), 'opacity', [[K0 + 2700, 0, 'ease'], [K0 + 2950, 1]]);
    if (kg.pan) track(kin, 'transform', [[K0 + 2500, 'none', 'ease'], [K0 + 3300, `translateY(${-kg.pan}px)`]]);

    // the price: painted at 1% once the kit has settled, then the pass, the words, and the trip
    const PP = K0 + 3450, prc = $('pricing'), RIDE = 'cubic-bezier(.45,0,.4,1)';
    // on a short screen the words pan up under the menu bar: each one fades out just before it gets there
    const prinEl = $('prin'), PAN0 = P0 + 1250, PAN1 = P0 + 2700, NAVZ = 112;
    const away = (el, after) => {
      if (!pg6.pan) return 0;
      let y = 0;   // `after`: not before it has finished arriving
      for (let e = el; e && e !== prinEl; e = e.offsetParent) y += e.offsetTop;
      if (y - pg6.pan >= NAVZ) return 0;   // still clear of the menu bar at the end
      const f = Math.max(0, Math.min(1, (y - NAVZ) / pg6.pan));
      return Math.round(Math.max(after + 220, Math.min(PAN1 - 400, PAN0 + (PAN1 - PAN0) * f - 250)));
    };
    kIn(prc.querySelector('.tk'), P0 + 650, 500, 14, 0, PP);
    kIn(prc.querySelector('.peye'), P0 + 900, 600, 8, away(prc.querySelector('.peye'), P0 + 1500), PP);
    prc.querySelectorAll('.ph span').forEach((el, i) => kIn(el, P0 + 1000 + i * 180, 700, 10, away(el, P0 + 1700 + i * 180), PP));
    kIn(prc.querySelector('.pp'), P0 + 1400, 700, 8, away(prc.querySelector('.pp'), P0 + 2100), PP);
    kIn(prc.querySelector('.pbtns'), P0 + 1550, 600, 8, away(prc.querySelector('.pbtns'), P0 + 2150), PP);
    kIn(prc.querySelector('.pnotes'), P0 + 1750, 700, 8, 0, PP);
    // the dot rides Idea → Live at an even pace and punches each day as it passes; Live lights up as it lands
    const R0 = P0 + 1200, R1 = P0 + 2600, PUNCH = 'cubic-bezier(.3,1.5,.55,1)';
    track(prc.querySelector('.tkfill'), 'transform', [[R0, 'scaleX(0)'], [R1, 'scaleX(1)']]);
    track(prc.querySelector('.tkgo'), 'transform', [[R0, 'translateX(0%)'], [R1, 'translateX(100%)']]);
    track(prc.querySelector('.tkto'), 'opacity', [[PP, 0], [PP + 1, .3], [R1 - 150, .3, 'ease'], [R1 + 100, 1]]);
    prc.querySelectorAll('.tkd li').forEach((el, i) => {
      const t = Math.round(R0 + (R1 - R0) * (i + 1) / 5) - 120;
      track(el, 'opacity', [[t, .38, 'ease'], [t + 260, 1]]);
      track(el.querySelector('.tkx b'), 'transform', [[t, 'scale(0)', PUNCH], [t + 280, 'scale(1)']]);
    });
    // then the fare
    kIn(prc.querySelector('.tkp'), R1 + 100, 450, 8, 0, PP);
    // the monthly stub tears away along the perforation
    track(prc.querySelector('.tks'), 'transform', [[P0 + 2900, 'none', 'cubic-bezier(.5,0,.2,1)'], [P0 + 3220, 'translate(4px,16px) rotate(2.2deg)'], [P0 + 3390, 'translate(6px,20px) rotate(1.6deg)']]);
    if (pg6.pan) track(prinEl, 'transform', [[PAN0, 'none', 'cubic-bezier(.3,0,.5,1)'], [PAN1, `translateY(${-pg6.pan}px)`]]);

    seek(Tcur);
  }

  /* the things that switch rather than move: log lines, page stages, labels, what can be clicked */
  let shown = {};
  const text = (el, v) => { if (shown[el.id] !== v) { shown[el.id] = v; el.textContent = v; } };
  function discrete(T) {
    const c = hero.classList, on = (k, v) => c.toggle(k, v);
    on('leaving', T > 0); on('building', T > 0);
    scrollDown.toggleAttribute('hidden', T > 0);
    if (fly) fly.style.visibility = T > 0 && T < flyEnd ? '' : 'hidden';   // never left behind once its part is over
    input.style.color = T > 0 ? 'transparent' : '';
    let lvl = T >= LEAD ? 1 : 0;
    steps.forEach((li, i) => {
      const s = LEAD + i * STEP, cls = T >= s + RUN ? 'done' : T >= s ? 'run' : '';
      if (li.className !== cls) li.className = cls;
      if (cls === 'done') lvl = Math.max(lvl, i + 1);
    });
    for (let i = 1; i <= 6; i++) pg.classList.toggle('s' + i, i <= lvl);
    win.classList.toggle('s1', lvl >= 1);
    slots.forEach(s => s.classList.toggle('on', +s.dataset.at <= lvl));
    const k = Math.min(1, Math.max(0, (T - LEAD) / BUILD)), ready = T >= T_DONE;
    text($('bclock'), '00:' + String(Math.floor(k * 15)).padStart(2, '0'));
    text($('bstate'), ready ? 'Ready' : 'Building');
    text($('wurl'), ready && cur ? cur.url : 'localhost:3000');
    on('built', ready);
    on('launchable', T >= T_LAUNCHABLE);
    on('prepped', T >= T_DONE - 600);
    on('launching', T >= L);
    on('launched', T >= G);
    on('zoomed', T >= G + 2260);
    on('lost', T >= G + 2500);
    on('greyed', T >= G + 4650);
    on('yprep', T >= G + 7300);
    on('p4c', T >= G + 9000);
    on('p4d', T >= G + 10400);
    on('p4e', T >= G + 11900);
    on('solved', T >= G + 12400);
    on('kitin', T >= SOLVED + 150);
    on('kitfly', (T >= K0 + 100 && T < K0 + 3300) || (T >= P0 + 150 && T < P0 + 1100));   // their site keeps its layer while it moves
    on('kitout', T >= K0 + 450);
    on('kitdark', T >= K0 + 900);
    on('pon', T >= K0 + 3450);
    on('kitgone', T >= P0 + 1100);
    on('plive', T >= P0 + 1550);
    on('pset', T >= P0 + 3400);
    markNav(T >= P0 + 300 ? 'pricing' : T >= K0 + 300 ? 'included' : '');
    if (!c.contains('lost') && !raf && !reduce && !document.hidden) raf = requestAnimationFrame(loop);
  }
  // the menu shows which part of the story is on screen
  var navNow, navLinks;
  function markNav(id) {
    if (id === navNow) return;
    navNow = id;
    navLinks = navLinks || [...document.querySelectorAll('.links a[href^="#"]')];
    navLinks.forEach(a => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + id));
  }
  function seek(T) {
    for (const a of TL) a.currentTime = T;
    discrete(T);
  }

  /* ---------- scroll ⇄ story time ---------- */
  /* Leave enough room for native scrolling at the prompt. The first scroll opens the full timeline.
     Returning to the top restores the prompt and its short scroll range. */
  let gate = 0;
  const toT = y => Math.max(0, Math.min(gate, (y - DEAD) / RATE));
  const toY = T => T <= 0 ? 0 : Math.round(T * RATE + DEAD);
  // Use the current viewport at the prompt and the largest viewport for the full timeline.
  const setHeight = () => {
    story.style.height = gate ? `calc(100vh + ${toY(gate)}px)` : 'calc(100dvh + 120px)';
    lenis?.resize();
  };
  const setGate = g => { if (g !== gate) { gate = g; document.documentElement.classList.toggle('open', g > 0); setHeight(); } };
  let Tcur = 0, Tgoal = 0, auto = null, rafS = 0, lastNow = 0, wantY = -1;
  function tick(now) {
    rafS = 0;
    const dt = lastNow ? Math.min(50, now - lastNow) : 16;
    lastNow = now;
    if (auto) {
      const x = Math.min(1, (now - auto.t0) / auto.D), a = auto.a, b = auto.b, v = 1 / (1 - a / 2 - b / 2);
      const p = x < a ? v * x * x / (2 * a) : x > 1 - b ? 1 - v * (1 - x) * (1 - x) / (2 * b) : v * (a / 2 + x - a);
      const T = x >= 1 ? auto.to : auto.from + (auto.to - auto.from) * p;
      Tgoal = Tcur = T;
      wantY = toY(T);
      if (Math.abs(scrollY - wantY) > .5) scrollTo(0, wantY);
      if (T >= auto.to) { const done = auto.done; auto = null; done && done(); }
    } else if (reduce || lenis?.isScrolling === 'smooth') {
      Tcur = Tgoal;
    } else {
      // Ease native scroll steps. Lenis wheel scroll has already been eased.
      const d = Tgoal - Tcur;
      Tcur = Math.abs(d) < .5 ? Tgoal : Tcur + d * (1 - Math.exp(-dt / 110));
    }
    seek(Tcur);
    if (auto || Tcur !== Tgoal) rafS = requestAnimationFrame(tick); else lastNow = 0;
  }
  const kick = () => { if (!rafS) rafS = requestAnimationFrame(tick); };
  function play(to, done) {
    lenis?.reset();
    setGate(END);
    if (Tcur >= to) { done && done(); return; }
    if (reduce) { auto = null; Tgoal = Tcur = to; scrollTo(0, toY(to)); seek(to); done && done(); return; }
    // a gentle start and a gentle stop: the page eases into the story's pace and settles at the end
    const D0 = (to - Tcur) / SPEED, R1 = Math.min(600, D0 * .3), R2 = Math.min(900, D0 * .3), D = D0 + (R1 + R2) / 2;
    auto = { from: Tcur, to, t0: performance.now(), done, D, a: R1 / D, b: R2 / D };
    wantY = scrollY; lastNow = 0; kick();
  }
  const takeOver = () => { if (auto) { auto = null; Tgoal = toT(scrollY); } };
  addEventListener('wheel', takeOver, { passive: true });
  addEventListener('touchstart', takeOver, { passive: true });
  const SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']);
  addEventListener('keydown', e => { if (SCROLL_KEYS.has(e.key) && !(e.target.closest && e.target.closest('input'))) takeOver(); });
  function openFromPrompt() {
    ensureIdea(SCROLL_IDEA);
    setGate(END);
  }
  addEventListener('scroll', () => {
    if (auto) { if (Math.abs(scrollY - wantY) > 3) takeOver(); else return; }
    const y = scrollY;
    if (y <= 0) setGate(0);
    else if (!gate && y > DEAD) openFromPrompt();
    Tgoal = toT(y);
    if (Tgoal > 0 && document.activeElement === input) input.blur();
    if (!cur) { Tgoal = 0; return; }
    kick();
  }, { passive: true });

  // Complete a selected example or keep the visitor's draft before falling back to a preset.
  function ensureIdea(fallback) {
    // a chip still typing itself in counts as its whole idea
    const pressed = chips.find(o => o.getAttribute('aria-pressed') === 'true');
    if (pressed && pressed.textContent.trim() !== input.value.trim() && pressed.textContent.trim().startsWith(input.value.trim())) {
      clearInterval(typing); input.value = pressed.textContent.trim(); sync();
    }
    let idea = input.value.trim();
    if (!idea) {
      clearInterval(typing);
      idea = fallback || chips[0]?.textContent.trim() || SCROLL_IDEA;
      input.value = idea; sync();
      chips.forEach(o => o.setAttribute('aria-pressed', o.textContent.trim() === idea ? 'true' : 'false'));
    }
    if (!cur || cur.idea !== idea) prepare(idea);
  }
  // prepare ahead, while the visitor is still at the top, so the first scroll never waits for the heavy work
  let prepT = 0;
  const prepSoon = () => { clearTimeout(prepT); prepT = setTimeout(() => { const v = input.value.trim(); if (v && Tcur === 0 && (!cur || cur.idea !== v)) prepare(v); }, 350); };
  input.addEventListener('input', prepSoon);

  /* ---------- buttons ---------- */
  scrollDown.addEventListener('click', () => {
    openFromPrompt();
    play(A_END, () => $('launch').focus({ preventScroll: true }));
  });
  $('ask').addEventListener('submit', e => {
    e.preventDefault();
    if (!input.value.trim()) return;
    clearInterval(typing);
    input.blur();
    ensureIdea();
    play(A_END, () => $('launch').focus({ preventScroll: true }));
  });
  $('launch').addEventListener('click', () => { if (cur) play(SOLVED, () => $('cta').focus({ preventScroll: true })); });
  const startOver = () => {
    auto = null;
    lenis?.reset();
    input.value = ''; sync();
    chips.forEach(o => o.setAttribute('aria-pressed', 'false'));
    Tgoal = Tcur = 0; seek(0); setGate(0);
    scrollTo(0, 0);
    setTimeout(() => input.focus({ preventScroll: true }), 50);
  };
  document.querySelectorAll('a[href="#top"]').forEach(a => a.addEventListener('click', e => e.preventDefault()));   // placeholders for now

  /* ---------- the menu and the in-page links ----------
     Places inside the pinned story are moments in it (the kit, the price); the sections after the story are ordinary
     anchors once the gate is open. Either way the story is set to the right moment first, with the first example idea
     if the visitor hasn't typed one, and the page jumps there (a long smooth scroll would replay the story at speed). */
  const STOPS = { included: K0 + 3350, pricing: P0 + 3450 };
  function goTo(id) {
    const el = document.getElementById(id), inStory = id in STOPS;
    if (!inStory && (!el || !(story.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING))) return false;
    clearInterval(typing);
    input.blur();
    ensureIdea();
    auto = null;
    lenis?.reset();
    setGate(END);
    const T = inStory ? STOPS[id] : END;
    Tgoal = Tcur = T; seek(T);
    scrollTo({ top: inStory ? toY(T) : el.getBoundingClientRect().top + scrollY, behavior: 'instant' });
    const h = inStory ? (id === 'pricing' ? $('price-h') : null) : el.querySelector('h2');
    if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
    return true;
  }
  document.querySelectorAll('a[href^="#"]:not([href="#top"])').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href').slice(1);
    if (goTo(id)) { e.preventDefault(); history.replaceState(null, '', '#' + id); }
  }));
  // the logo: back to the prompt bar, keeping whatever idea is in it
  $('home').addEventListener('click', e => {
    e.preventDefault();
    auto = null;
    lenis?.reset();
    Tgoal = Tcur = 0; seek(0); setGate(0);
    scrollTo({ top: 0, behavior: 'instant' });
    history.replaceState(null, '', location.pathname + location.search);
  });
  // a shared link such as /#pricing opens at that part
  if (location.hash.length > 1) setTimeout(() => goTo(location.hash.slice(1)), 120);
  $('again').addEventListener('click', startOver);
  $('again2').addEventListener('click', startOver);

  // a new size re-measures everything (only when the width or the hero's height really changes, not for a phone's toolbar)
  let size = [hero.clientWidth, hero.clientHeight], rsz = 0;
  const remeasure = () => {
    clearTimeout(rsz);
    rsz = setTimeout(() => {
      const n = [hero.clientWidth, hero.clientHeight];
      if (n[0] === size[0] && Math.abs(n[1] - size[1]) < 2) return;
      size = n; setHeight();
      if (cur) build();
    }, 180);
  };
  addEventListener('resize', remeasure);
  new ResizeObserver(remeasure).observe(hero);   // also catches a scrollbar appearing, which fires no resize event


  const lenis = reduce ? null : new Lenis({
    autoRaf: true,
    // Let touch use the browser's native momentum. Open the timeline before
    // Lenis computes the limit for the first vertical wheel gesture.
    virtualScroll: ({ event, deltaX, deltaY }) => {
      if (!gate && event.type === 'wheel' && !event.ctrlKey && !event.shiftKey && deltaY > Math.abs(deltaX)) openFromPrompt();
    },
  });
  setHeight();
  scrollDown.hidden = false;
  chips.forEach(o => o.setAttribute('aria-pressed', 'false'));
  sync();
})();

