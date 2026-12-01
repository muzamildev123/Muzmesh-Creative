import '@fontsource-variable/inter-tight'
import '@fontsource-variable/jetbrains-mono'
import './calendar.css'
import { createPromptSampler } from './claude-prompt'
import { downloadFile, openCalendarStorage } from './storage'
import { demo } from '../workspace'


/* ---------- constants ---------- */
const TEAM = ['Muzamil', 'Usama', 'Malik'];
const STATUSES = [['idea', 'Idea'], ['drafting', 'Drafting'], ['design', 'Design'], ['ready', 'Ready'], ['posted', 'Posted']];
const STATUS_LABEL = Object.fromEntries(STATUSES);
const PILLARS = [
  ['one-fix', 'One fix'],
  ['aeo', 'AEO receipt'],
  ['generated', 'Generated vs designed'],
  ['launch-kit', 'Launch kit'],
  ['build', 'Build in public'],
];
const PILLAR_LABEL = Object.fromEntries(PILLARS);
const CHANNELS = [['linkedin-company', 'LinkedIn · MuzMesh page'], ['linkedin-muzamil', 'LinkedIn · Muzamil'], ['linkedin-usama', 'LinkedIn · Usama'], ['linkedin-malik', 'LinkedIn · Malik'], ['x', 'X · MuzMesh']];
const CHANNEL_LABEL = Object.fromEntries(CHANNELS);
const GOALS = [['reach', 'Reach'], ['orders', 'Orders']];
const DEFAULT_SCHEDULE = [
  { time: '08:00', channel: 'linkedin-company', goal: 'reach' },
  { time: '09:00', channel: 'linkedin-muzamil', goal: 'orders' },
  { time: '10:30', channel: 'x', goal: 'reach' },
  { time: '12:00', channel: 'linkedin-usama', goal: 'reach' },
  { time: '13:30', channel: 'linkedin-company', goal: 'orders' },
  { time: '15:00', channel: 'linkedin-malik', goal: 'reach' },
  { time: '16:30', channel: 'x', goal: 'reach' },
  { time: '18:00', channel: 'linkedin-muzamil', goal: 'reach' },
  { time: '19:30', channel: 'linkedin-company', goal: 'orders' },
  { time: '21:00', channel: 'linkedin-usama', goal: 'orders' },
];
const CHANNEL_OWNER = { 'linkedin-muzamil': 'Muzamil', 'linkedin-usama': 'Usama', 'linkedin-malik': 'Malik' };
const TIMES = ['08:00', '09:30', '11:00', '12:30', '14:00', '15:30', '17:00', '18:30', '20:00', '21:30', '07:30', '10:15', '13:15', '16:15', '19:15', '22:00', '06:30', '23:00', '10:45', '15:00'];
const ENGINES = ['ChatGPT', 'Perplexity', 'Google AI Overviews', 'Claude', 'Gemini'];
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const CAPTION_MAX = 3000;
const FOLD = 210;

const W = 1080, H = 1350, M = 86;
const C = { black: '#000000', raise1: '#0E0E10', raise2: '#141418', graphite: '#2C2C35', bone: '#F4F4F1', ash: '#77777C', signal: '#F2580F', muted: 'rgba(244,244,241,.74)', faint: 'rgba(244,244,241,.56)', hair: 'rgba(244,244,241,.16)' };

const TEMPLATES = {
  statement: {
    name: 'Two-tone statement', short: 'Statement', image: true, pillar: 'generated',
    desc: 'One idea. A dimmed setup, then the payoff in bone.',
    fields: [
      { k: 'label', label: 'Label', type: 'text', ph: 'Pricing', max: 32 },
      { k: 'setup', label: 'Setup (dimmed)', type: 'textarea', ph: 'Every AI startup looks the same.' },
      { k: 'payoff', label: 'Payoff', type: 'textarea', ph: 'Yours won’t.' },
    ],
    sample: { label: 'Pricing', setup: 'One price.', payoff: 'No surprises.' },
    head: f => [f.setup, f.payoff].filter(Boolean).join(' '),
  },
  oneFix: {
    name: 'One fix', short: 'One fix', image: true, pillar: 'one-fix',
    desc: 'A landing-page problem and its fix, with before and after screenshots.',
    fields: [
      { k: 'label', label: 'Label', type: 'text', ph: 'One fix', max: 32 },
      { k: 'problem', label: 'Problem (dimmed)', type: 'textarea', ph: 'The hero names the model, not the job.' },
      { k: 'fix', label: 'Fix', type: 'textarea', ph: 'Lead with what the user gets done.' },
      { k: 'before', label: 'Before screenshot', type: 'image' },
      { k: 'after', label: 'After screenshot', type: 'image' },
    ],
    sample: { label: 'One fix', problem: 'The hero names the model, not the job.', fix: 'Lead with what the user gets done.' },
    head: f => f.problem ? 'One fix: ' + f.problem : '',
  },
  aeo: {
    name: 'AEO receipt', short: 'AEO receipt', image: true, pillar: 'aeo',
    desc: 'We asked an AI engine a real question. Who it cited, and why.',
    fields: [
      { k: 'engine', label: 'Engine', type: 'select', options: ENGINES },
      { k: 'question', label: 'Question we asked', type: 'textarea', ph: 'Who designs landing pages for AI startups?' },
      { k: 'cited', label: 'Cited in the answer (one per line)', type: 'textarea', ph: 'Paste who the answer cited, one per line', hint: 'Copy these from a real answer. Never make them up.' },
      { k: 'why', label: 'Why they got cited', type: 'textarea', ph: 'They have a plain service page that says who it is for.' },
      { k: 'takeaway', label: 'What to copy', type: 'textarea', ph: 'Say plainly what you do and who it is for.' },
    ],
    sample: { engine: 'ChatGPT', question: 'Who designs landing pages for AI startups?', cited: 'Example studio\nExample directory list', why: 'Plain service pages that say who they are for.', takeaway: 'Say what you do and who it is for.' },
    head: f => f.question ? `We asked ${f.engine || 'ChatGPT'}: “${f.question}”` : '',
  },
  newsTake: {
    name: 'News take', short: 'News take', image: true, pillar: 'generated',
    desc: 'What happened, dimmed, then our take. Source named on the card.',
    fields: [
      { k: 'label', label: 'Label', type: 'text', ph: 'In the news', max: 32 },
      { k: 'news', label: 'What happened (dimmed)', type: 'textarea', ph: 'Adobe now turns prompts into website prototypes.' },
      { k: 'take', label: 'Our take', type: 'textarea', ph: 'A prototype is not a launch.' },
      { k: 'source', label: 'Source', type: 'text', ph: 'TechCrunch, 10 Nov 2026', max: 60, hint: 'Name where the news came from.' },
    ],
    sample: { label: 'In the news', news: 'Prompts now make website prototypes.', take: 'A prototype is not a launch.', source: 'Example source' },
    head: f => [f.news, f.take].filter(Boolean).join(' '),
  },
  list: {
    name: 'List', short: 'List', image: true, pillar: 'launch-kit',
    desc: 'A two-tone headline and three to seven numbered points.',
    fields: [
      { k: 'label', label: 'Label', type: 'text', ph: 'Launch kit', max: 32 },
      { k: 'head', label: 'Headline setup (dimmed)', type: 'text', ph: 'Launching this month?', max: 80 },
      { k: 'headPayoff', label: 'Headline payoff', type: 'text', ph: 'Check these five first.', max: 80 },
      { k: 'items', label: 'Points (one per line, 3 to 7)', type: 'textarea', ph: 'A one-line promise\nA price you can find\nOne main button' },
    ],
    sample: { label: 'Launch kit', head: 'Launching soon?', headPayoff: 'Check these first.', items: 'A one-line promise\nA price people can find\nOne main button\nA reply to every lead' },
    head: f => [f.head, f.headPayoff].filter(Boolean).join(' '),
  },
  text: {
    name: 'Text only', short: 'Text', image: false, pillar: 'build',
    desc: 'A plain text post. No image, just the caption.',
    fields: [],
    sample: {},
    head: () => '',
  },
};

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) {
    if (c == null || c === false) continue;
    e.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return e;
}
const svgIcon = d => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 16 16'); const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); s.append(p); return s; };
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseYmd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const todayStr = () => ymd(new Date());
const firstOf = d => new Date(d.getFullYear(), d.getMonth(), 1);
const addMonths = (d, n) => new Date(d.getFullYear(), d.getMonth() + n, 1);
const sameMonth = (s, m) => !!s && s.slice(0, 7) === `${m.getFullYear()}-${pad(m.getMonth() + 1)}`;
const clone = o => JSON.parse(JSON.stringify(o));
const store = { get(k) { try { return localStorage.getItem('mmcal:' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('mmcal:' + k, v); } catch {} } };
const slug = s => (s || 'post').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'post';
const fmtDay = s => { const d = parseYmd(s); return `${DOW[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`; };

let toastTimer;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 3200); }

/* ---------- brand check ---------- */
const BANNED = ['revolutionary', 'unlock', 'seamless', 'supercharge', 'cutting-edge', 'cutting edge', 'ai-powered', 'ai powered', 'game-changer', 'game changer', 'elevate', 'leverag', 'world-class', 'world class', 'pixel-perfect', 'pixel perfect', 'get started', 'learn more', 'click here'];
const WRONG_HUMAN = ['built by humans', 'design by humans', 'designed by humans', 'made by humans', 'made by people', 'handcrafted', 'hand-crafted', 'human-led'];
function postTexts(p) {
  const f = p.fields || {};
  return [p.title, p.caption, p.alt, ...Object.values(f).filter(v => typeof v === 'string')].filter(Boolean);
}
function brandIssues(p) {
  const all = postTexts(p).join('\n');
  const low = all.toLowerCase();
  const out = [];
  for (const w of BANNED) if (new RegExp('(^|[^a-z])' + w.replace(/[-]/g, '\\-')).test(low)) out.push(`“${w === 'leverag' ? 'leverage' : w}” is on the never-use list.`);
  for (const w of WRONG_HUMAN) if (low.includes(w)) out.push(`Write “designed by people”, not “${w}”.`);
  if (/\p{Extended_Pictographic}/u.test(all)) out.push('Remove the emoji.');
  const kit = all.match(/ai starter (kit|pack)/gi) || [];
  if (kit.some(x => x !== 'AI Starter Kit')) out.push('Write the offer as “AI Starter Kit”.');
  const tags = (String(p.caption || '').match(/(^|\s)#[\p{L}\p{N}_]+/gu) || []).length;
  if (tags > 3) out.push(`${tags} hashtags. Use three at most.`);
  if (/\[[^\]]+\]/.test(all)) out.push('Fill in or remove the [bracketed] parts before posting.');
  if ((p.caption || '').length > CAPTION_MAX) out.push(`Caption is over ${CAPTION_MAX} characters.`);
  if (TEMPLATES[p.template]?.image && !(p.alt || '').trim() && p.status !== 'idea') out.push('Add alt text for the image.');
  if (/case stud|our clients?\b|client results?|portfolio|testimonial|past projects?/.test(low)) out.push('Leave out case studies and past client work. Use a clearly hypothetical example instead.');
  return out;
}

/* ---------- state ---------- */
const S = {
  posts: [],
  loaded: false,
  db: null,
  assets: null,
  downloads: null,
  canWrite: demo,
  month: firstOf(new Date()),
  view: store.get('view') === 'list' ? 'list' : 'month',
  days: [0, 1, 2, 3, 4, 5, 6],
  schedule: DEFAULT_SCHEDULE.map(s => ({ ...s })),
  dayDocs: {},
  sch: null,
  jumped: false,
  ed: null,
  sample: null,
  topics: [],
  day: null,
};
if (window.matchMedia('(max-width: 640px)').matches && !store.get('view')) S.view = 'list';

/* ---------- wordmark ---------- */
const WM_SVG = $('#wordmark').innerHTML.trim();
$('#wm').innerHTML = WM_SVG;
const wmImg = new Image();
wmImg.onload = () => redrawAll();
wmImg.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(WM_SVG);

/* ---------- grain ---------- */
const grain = (() => {
  const g = document.createElement('canvas'); g.width = 540; g.height = 675;
  const x = g.getContext('2d'); const img = x.createImageData(540, 675);
  let s = 1234567;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < img.data.length; i += 4) { img.data[i] = 244; img.data[i + 1] = 244; img.data[i + 2] = 241; img.data[i + 3] = Math.floor(rnd() * 26); }
  x.putImageData(img, 0, 0);
  return g;
})();

/* ---------- canvas drawing ---------- */
const fnt = (w, px, mono) => `${w} ${px}px ${mono ? '"JetBrains Mono Variable", ui-monospace, monospace' : '"Inter Tight Variable", "Inter", system-ui, sans-serif'}`;
function ls(ctx, em, px) { if ('letterSpacing' in ctx) ctx.letterSpacing = em ? (em * px).toFixed(2) + 'px' : '0px'; }
function rr(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function wrap(ctx, runs, maxW) {
  const words = [];
  for (const r of runs) {
    const parts = String(r.t || '').split(/(\n)/);
    for (const part of parts) {
      if (part === '\n') { words.push({ br: true }); continue; }
      for (const w of part.split(/\s+/).filter(Boolean)) words.push({ w, c: r.c });
    }
  }
  const sp = ctx.measureText(' ').width;
  const lines = [[]]; let x = 0;
  for (const wd of words) {
    if (wd.br) { lines.push([]); x = 0; continue; }
    const ww = ctx.measureText(wd.w).width;
    const cur = lines[lines.length - 1];
    if (cur.length && x + sp + ww > maxW) { lines.push([{ ...wd, ww }]); x = ww; }
    else { x += (cur.length ? sp : 0) + ww; cur.push({ ...wd, ww }); }
  }
  while (lines.length > 1 && !lines[lines.length - 1].length) lines.pop();
  return { lines, sp };
}
function drawLines(ctx, wrapped, x, y, lh) {
  wrapped.lines.forEach((line, i) => {
    let cx = x;
    for (const wd of line) { ctx.fillStyle = wd.c; ctx.fillText(wd.w, cx, y + i * lh); cx += wd.ww + wrapped.sp; }
  });
}
function drawBase(ctx, label, right) {
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = C.black; ctx.fillRect(0, 0, W, H);
  ctx.drawImage(grain, 0, 0, W, H);
  const ly = M + 22;
  ctx.fillStyle = C.signal; ctx.fillRect(M, ly - 13, 12, 12);
  ctx.font = fnt(400, 26, true); ls(ctx, .06, 26); ctx.fillStyle = C.muted;
  ctx.fillText(String(label || '').toUpperCase(), M + 30, ly);
  const wmW = 196, wmH = wmW * 1512 / 9007;
  if (wmImg.complete && wmImg.naturalWidth) ctx.drawImage(wmImg, M, H - M - wmH, wmW, wmH);
  ctx.font = fnt(400, 22, true); ls(ctx, .06, 22); ctx.fillStyle = C.faint; ctx.textAlign = 'right';
  ctx.fillText(right || 'MUZMESHCREATIVE.COM', W - M, H - M - 2);
  ctx.textAlign = 'left'; ls(ctx, 0, 0);
}
function drawCover(ctx, img, x, y, w, h) {
  const ir = img.naturalWidth / img.naturalHeight, br = w / h;
  let sw = img.naturalWidth, sh = img.naturalHeight, sx = 0, sy = 0;
  if (ir > br) { sw = sh * br; sx = (img.naturalWidth - sw) / 2; } else { sh = sw / br; sy = 0; }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}
function drawStatement(ctx, f) {
  drawBase(ctx, f.label || 'MuzMesh');
  const runs = [{ t: f.setup, c: C.ash }, { t: f.payoff, c: C.bone }];
  const maxW = W - 2 * M, top = M + 120, bottom = H - M - 32 - 110;
  let size = 112, wr;
  for (; size >= 52; size -= 6) {
    ctx.font = fnt(500, size); ls(ctx, -.03, size);
    wr = wrap(ctx, runs, maxW);
    if (wr.lines.length * size * 1.04 <= bottom - top) break;
  }
  const lh = size * 1.04;
  const y0 = bottom - wr.lines.length * lh + size * .82;
  drawLines(ctx, wr, M, y0, lh);
  ls(ctx, 0, 0);
}
function drawFrame(ctx, label, img, x, y, w, h, accent) {
  ctx.font = fnt(500, 22, true); ls(ctx, .12, 22);
  let tx = x;
  if (accent) { ctx.fillStyle = C.signal; ctx.fillRect(x, y + 8, 10, 10); tx = x + 24; }
  ctx.fillStyle = accent ? C.bone : C.faint;
  ctx.fillText(label.toUpperCase(), tx, y + 19);
  ls(ctx, 0, 0);
  const by = y + 40;
  ctx.save(); rr(ctx, x, by, w, h, 24); ctx.fillStyle = C.raise2; ctx.fill(); ctx.clip();
  if (img) drawCover(ctx, img, x, by, w, h);
  else { ctx.font = fnt(400, 22, true); ls(ctx, .06, 22); ctx.fillStyle = C.ash; ctx.textAlign = 'center'; ctx.fillText(`ADD THE ${label.toUpperCase()} SCREENSHOT`, x + w / 2, by + h / 2 + 8); ctx.textAlign = 'left'; ls(ctx, 0, 0); }
  ctx.restore();
  rr(ctx, x + 1, by + 1, w - 2, h - 2, 23); ctx.strokeStyle = C.hair; ctx.lineWidth = 2; ctx.stroke();
}
function drawOneFix(ctx, f, imgs) {
  drawBase(ctx, f.label || 'One fix');
  const maxW = W - 2 * M;
  const runs = [{ t: f.problem, c: C.ash }, { t: f.fix, c: C.bone }];
  let size = 64, wr;
  for (; size >= 40; size -= 4) { ctx.font = fnt(500, size); ls(ctx, -.025, size); wr = wrap(ctx, runs, maxW); if (wr.lines.length <= 4) break; }
  const lh = size * 1.08, top = M + 110;
  drawLines(ctx, wr, M, top + size * .82, lh); ls(ctx, 0, 0);
  const frameTop = top + wr.lines.length * lh + 52;
  const frameBottom = H - M - 32 - 56;
  const gap = 36, labelH = 40;
  const fh = Math.max(120, (frameBottom - frameTop - 2 * labelH - gap) / 2);
  drawFrame(ctx, 'Before', imgs.before, M, frameTop, maxW, fh, false);
  drawFrame(ctx, 'After', imgs.after, M, frameTop + labelH + fh + gap, maxW, fh, true);
}
function layoutAeo(ctx, f, k, draw) {
  const maxW = W - 2 * M; let y = M + 104;
  ctx.font = fnt(500, 22 * k, true); ls(ctx, .12, 22 * k);
  if (draw) { ctx.fillStyle = C.faint; ctx.fillText(`WE ASKED ${(f.engine || 'ChatGPT').toUpperCase()}`, M, y + 22 * k); }
  ls(ctx, 0, 0);
  y += 22 * k + 26 * k;
  // prompt bar
  const qs = 42 * k, qpad = 44 * k, qlh = qs * 1.2;
  ctx.font = fnt(500, qs); ls(ctx, -.02, qs);
  const qw = wrap(ctx, [{ t: f.question ? `“${f.question}”` : '“Your question”', c: C.bone }], maxW - 2 * qpad);
  const qh = qw.lines.length * qlh + 2 * 34 * k;
  if (draw) { rr(ctx, M, y, maxW, qh, Math.min(qh / 2, 48 * k)); ctx.fillStyle = C.raise2; ctx.fill(); ctx.strokeStyle = C.hair; ctx.lineWidth = 2; ctx.stroke(); drawLines(ctx, qw, M + qpad, y + 34 * k + qs * .84, qlh); }
  ls(ctx, 0, 0);
  y += qh + 32 * k;
  // answer panel
  const pp = 44 * k, inner = maxW - 2 * pp, is = 34 * k, ilh = is * 1.3, ws = 30 * k, wlh = ws * 1.4;
  const items = String(f.cited || '').split('\n').map(s => s.trim()).filter(Boolean);
  ctx.font = fnt(400, is); ls(ctx, -.02, is);
  const iw = (items.length ? items : ['Who the answer cited']).map(t => wrap(ctx, [{ t, c: items.length ? C.bone : C.ash }], inner - 32 * k));
  ctx.font = fnt(400, ws); ls(ctx, -.02, ws);
  const ww = f.why ? wrap(ctx, [{ t: f.why, c: C.muted }], inner) : null;
  let ph = pp + 22 * k + 24 * k;
  iw.forEach((w, i) => { ph += w.lines.length * ilh + (i ? 12 * k : 0); });
  if (ww) ph += 36 * k + 22 * k + 22 * k + ww.lines.length * wlh;
  ph += pp - 10 * k;
  if (draw) {
    rr(ctx, M, y, maxW, ph, 32 * k); ctx.fillStyle = C.raise1; ctx.fill(); ctx.strokeStyle = C.hair; ctx.lineWidth = 2; ctx.stroke();
    let py = y + pp;
    ctx.font = fnt(500, 22 * k, true); ls(ctx, .12, 22 * k); ctx.fillStyle = C.faint; ctx.fillText('CITED IN THE ANSWER', M + pp, py + 18 * k); ls(ctx, 0, 0);
    py += 22 * k + 24 * k;
    ctx.font = fnt(400, is); ls(ctx, -.02, is);
    iw.forEach((w, i) => {
      if (i) py += 12 * k;
      ctx.fillStyle = C.muted; ctx.fillRect(M + pp, py + is * .42, 9 * k, 9 * k);
      drawLines(ctx, w, M + pp + 32 * k, py + is * .84, ilh);
      py += w.lines.length * ilh;
    });
    if (ww) {
      py += 36 * k;
      ctx.font = fnt(500, 22 * k, true); ls(ctx, .12, 22 * k); ctx.fillStyle = C.faint; ctx.fillText('WHY THEY GOT CITED', M + pp, py + 18 * k); ls(ctx, 0, 0);
      py += 22 * k + 22 * k;
      ctx.font = fnt(400, ws); ls(ctx, -.02, ws);
      drawLines(ctx, ww, M + pp, py + ws * .84, wlh);
    }
    ls(ctx, 0, 0);
  }
  y += ph + 48 * k;
  // takeaway
  const ts = 56 * k, tlh = ts * 1.06;
  ctx.font = fnt(500, ts); ls(ctx, -.03, ts);
  const tw = wrap(ctx, [{ t: 'What to copy.', c: C.ash }, { t: f.takeaway || 'Your takeaway.', c: f.takeaway ? C.bone : C.ash }], maxW);
  const th = tw.lines.length * tlh;
  const limit = H - M - 32 - 64;
  const fits = y + th <= limit;
  if (draw) { const ty = Math.max(y, limit - th); drawLines(ctx, tw, M, ty + ts * .82, tlh); }
  ls(ctx, 0, 0);
  return fits;
}
function drawAeo(ctx, f) {
  drawBase(ctx, 'AEO receipt');
  const ks = [1, .92, .84, .76, .68, .6];
  for (const k of ks) { if (layoutAeo(ctx, f, k, false) || k === ks[ks.length - 1]) { layoutAeo(ctx, f, k, true); break; } }
}
function drawTextThumb(ctx) {
  drawBase(ctx, 'Text post');
  ctx.font = fnt(500, 84); ls(ctx, -.035, 84);
  const wr = wrap(ctx, [{ t: 'Just the', c: C.ash }, { t: 'caption.', c: C.bone }], W - 2 * M);
  drawLines(ctx, wr, M, 420, 88); ls(ctx, 0, 0);
  const ws = [908, 860, 908, 640, 0, 908, 780, 520];
  ws.forEach((w, i) => { if (!w) return; rr(ctx, M, 620 + i * 54, w, 18, 4); ctx.fillStyle = C.hair; ctx.fill(); });
}
function drawNewsTake(ctx, f) {
  drawBase(ctx, f.label || 'In the news');
  if (f.source) {
    ctx.font = fnt(400, 22, true); ls(ctx, .06, 22); ctx.fillStyle = C.faint;
    let s = 'SOURCE · ' + String(f.source).toUpperCase();
    while (s.length > 8 && ctx.measureText(s).width > W - 2 * M) s = s.slice(0, -2);
    ctx.fillText(s, M, M + 74); ls(ctx, 0, 0);
  }
  const runs = [{ t: f.news, c: C.ash }, { t: f.take, c: C.bone }];
  const maxW = W - 2 * M, top = M + 150, bottom = H - M - 32 - 110;
  let size = 104, wr;
  for (; size >= 48; size -= 6) { ctx.font = fnt(500, size); ls(ctx, -.03, size); wr = wrap(ctx, runs, maxW); if (wr.lines.length * size * 1.04 <= bottom - top) break; }
  const lh = size * 1.04;
  drawLines(ctx, wr, M, bottom - wr.lines.length * lh + size * .82, lh); ls(ctx, 0, 0);
}
function drawList(ctx, f) {
  drawBase(ctx, f.label || 'List');
  const maxW = W - 2 * M;
  const items = String(f.items || '').split('\n').map(s => s.trim()).filter(Boolean).slice(0, 7);
  const list = items.length ? items : ['Your first point', 'Your second point', 'Your third point'];
  for (const k of [1, .9, .8, .7, .62]) {
    const hs = 72 * k, hlh = hs * 1.06, is = 38 * k, ilh = is * 1.3, gap = 26 * k;
    ctx.font = fnt(500, hs); ls(ctx, -.03, hs);
    const hw = wrap(ctx, [{ t: f.head, c: C.ash }, { t: f.headPayoff, c: C.bone }], maxW);
    ctx.font = fnt(400, is); ls(ctx, -.02, is);
    const iw = list.map(t => wrap(ctx, [{ t, c: items.length ? C.bone : C.ash }], maxW - 88 * k));
    const total = hw.lines.length * hlh + 56 * k + iw.reduce((a, w) => a + w.lines.length * ilh + 2 * gap, 0);
    const top = M + 110, limit = H - M - 32 - 70;
    if (top + total > limit && k !== .62) continue;
    ctx.font = fnt(500, hs); ls(ctx, -.03, hs);
    drawLines(ctx, hw, M, top + hs * .82, hlh);
    let y = top + hw.lines.length * hlh + 56 * k;
    iw.forEach((w, i) => {
      ctx.fillStyle = C.hair; ctx.fillRect(M, y, maxW, 2);
      y += gap;
      ctx.font = fnt(400, 24 * k, true); ls(ctx, .06, 24 * k); ctx.fillStyle = i === 0 ? C.signal : C.faint;
      ctx.fillText(pad(i + 1), M, y + is * .8);
      ctx.font = fnt(400, is); ls(ctx, -.02, is);
      drawLines(ctx, w, M + 88 * k, y + is * .84, ilh);
      y += w.lines.length * ilh + gap;
    });
    ls(ctx, 0, 0);
    break;
  }
}
function drawPost(canvas, tplKey, fields, imgs, scale = 1) {
  canvas.width = W * scale; canvas.height = H * scale;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  const f = fields || {};
  if (tplKey === 'statement') drawStatement(ctx, f);
  else if (tplKey === 'oneFix') drawOneFix(ctx, f, imgs || {});
  else if (tplKey === 'aeo') drawAeo(ctx, f);
  else if (tplKey === 'newsTake') drawNewsTake(ctx, f);
  else if (tplKey === 'list') drawList(ctx, f);
  else drawTextThumb(ctx);
}

/* ---------- images ---------- */
const imgCache = new Map();
function getImg(src) {
  if (!src) return null;
  const hit = imgCache.get(src);
  if (hit) return hit.ready ? hit.img : null;
  const entry = { img: new Image(), ready: false };
  imgCache.set(src, entry);
  const done = url => { entry.img.onload = () => { entry.ready = true; schedulePreview(); }; entry.img.src = url; };
  if (src.startsWith('blob:') || src.startsWith('data:')) done(src);
  else fetch(src).then(r => r.ok ? r.blob() : Promise.reject(r.status)).then(b => done(URL.createObjectURL(b))).catch(() => { entry.failed = true; });
  return null;
}
function edImages() {
  const d = S.ed?.draft; if (!d) return {};
  const out = {};
  for (const k of ['before', 'after']) {
    const src = S.ed.local[k] || d.assets?.[k]?.url;
    out[k] = getImg(src);
  }
  return out;
}

/* ---------- data ---------- */
function titleOf(p) {
  if (p.title) return p.title;
  const f = p.fields || {};
  const t = TEMPLATES[p.template];
  const h = t ? t.head(f) : '';
  if (h) return h;
  return (p.caption || '').split('\n')[0] || 'Untitled post';
}
function postsOn(day) { return S.posts.filter(p => p.date === day).sort((a, b) => (a.time || '').localeCompare(b.time || '')); }
function monthPosts() { return S.posts.filter(p => sameMonth(p.date, S.month)); }
function openSlots() {
  const out = []; const t = todayStr();
  const y = S.month.getFullYear(), m = S.month.getMonth();
  const n = new Date(y, m + 1, 0).getDate();
  for (let d = 1; d <= n; d++) {
    const dt = new Date(y, m, d); const s = ymd(dt);
    if (s >= t && S.days.includes(dt.getDay()) && postsOn(s).length < S.schedule.length) out.push(s);
  }
  return out;
}
const targetFor = s => S.days.includes(parseYmd(s).getDay()) ? S.schedule.length : 0;
const toGo = s => Math.max(0, targetFor(s) - postsOn(s).length);
function postsToGo() { return openSlots().reduce((a, s) => a + toGo(s), 0); }

async function writeGuard(fn, okMsg) {
  if (!S.canWrite || !S.db || !S.loaded) return false;
  try { await fn(); if (okMsg) toast(okMsg); return true; }
  catch (e) {
    if (e && e.code === 'invalid_argument') { S.canWrite = false; showNotice('You can view this calendar but not change it. Ask the owner for Contributor access.'); }
    else if (e?.code === 'conflict') toast('A teammate changed this item. Reopen it before saving.');
    else if (e && e.code === 'quota_exceeded') toast('The calendar is full. Delete old posts to make room.');
    else toast('That change did not save. Check your connection and try again.');
    return false;
  }
}
async function movePost(id, date) {
  const p = S.posts.find(x => x.id === id); if (!p || p.date === date) return;
  await writeGuard(() => S.db.doc('posts/' + id).update({ date, updatedAt: new Date().toISOString() }), date ? `Moved to ${fmtDay(date)}` : 'Moved to the backlog');
}

/* ---------- main render ---------- */
function showNotice(msg, actions) {
  const n = $('#notice'); n.replaceChildren(el('span', { text: msg }), ...(actions || [])); n.hidden = false;
}
function render() {
  const m = S.month;
  const mn = $('#monthname'); mn.replaceChildren(MONTHS[m.getMonth()] + ' ', el('span', { class: 'dimtxt', text: String(m.getFullYear()) }));
  $('#v-month').setAttribute('aria-pressed', String(S.view === 'month'));
  $('#v-list').setAttribute('aria-pressed', String(S.view === 'list'));
  renderStats(); renderDays();
  if (S.view === 'month') renderMonth(); else renderList();
  renderIdeas();
}
function renderStats() {
  const mp = monthPosts();
  const stats = $('#stats'); stats.replaceChildren();
  for (const [k, l] of STATUSES) {
    const n = mp.filter(p => p.status === k).length;
    stats.append(el('div', { class: 'stat' + (k === 'ready' ? ' ready' : '') }, el('span', { class: 'micro faint', text: l }), el('b', { text: String(n) })));
  }
  const reach = mp.filter(p => goalOfPost(p) === 'reach').length;
  stats.append(el('div', { class: 'stat' }, el('span', { class: 'micro faint', text: 'Reach' }), el('b', { text: String(reach) })));
  stats.append(el('div', { class: 'stat' }, el('span', { class: 'micro faint', text: 'Orders' }), el('b', { text: String(mp.length - reach) })));
  const left = postsToGo();
  stats.append(el('div', { class: 'stat' }, el('span', { class: 'micro faint', text: 'Still to plan' }), el('b', { text: String(left), class: left ? '' : 'dimtxt' })));
  const bars = $('#bars'); bars.replaceChildren();
  const max = Math.max(1, ...PILLARS.map(([k]) => mp.filter(p => p.pillar === k).length));
  for (const [k, l] of PILLARS) {
    const n = mp.filter(p => p.pillar === k).length;
    const fill = el('span'); fill.style.width = (n / max * 100) + '%';
    bars.append(el('div', { class: 'bar' }, el('span', { text: l }), el('i', {}, fill), el('em', { text: String(n) })));
  }
}
function renderDays() {
  const box = $('#days'); box.replaceChildren();
  for (const d of [1, 2, 3, 4, 5, 6, 0]) {
    box.append(el('button', { type: 'button', 'aria-pressed': String(S.days.includes(d)), 'aria-label': `Post on ${DOW[d]}`, disabled: !demo, text: DOW[d].slice(0, 2), onclick: () => toggleDay(d) }));
  }
  const o = S.schedule.filter(x => x.goal === 'orders').length;
  $('#dayshelp').textContent = `${S.days.length} post ${S.days.length === 1 ? 'day' : 'days'} a week. ${S.schedule.length} time slots a day: ${S.schedule.length - o} for reach, ${o} for orders.`;
}
async function toggleDay(d) {
  const days = S.days.includes(d) ? S.days.filter(x => x !== d) : [...S.days, d].sort();
  await writeGuard(() => S.db.doc('settings/cadence').set({ days, updatedAt: new Date().toISOString() }));
}

function cardEl(p) {
  const issues = demo ? brandIssues(p) : [];
  const c = el('div', { class: 'card s-' + p.status, draggable: demo ? 'true' : 'false', role: 'button', tabindex: '0', 'aria-label': `${titleOf(p)}, ${STATUS_LABEL[p.status] || ''}` },
    el('span', { class: 'row' },
      el('span', { class: 'micro st s-' + p.status, text: STATUS_LABEL[p.status] || 'Idea' }),
      issues.length && p.status !== 'idea' ? el('span', { class: 'micro flag', text: 'Check', title: issues.join('\n') }) : el('span', { class: 'micro', text: p.time || '' })),
    el('span', { class: 't', text: titleOf(p) }),
    el('span', { class: 'micro meta', text: [TEMPLATES[p.template]?.short || 'Idea', p.date ? (goalOfPost(p) === 'orders' ? 'Orders' : 'Reach') : '', p.owner].filter(Boolean).join(' · ') }));
  c.addEventListener('click', () => openEditor(p.id));
  c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openEditor(p.id); } });
  c.addEventListener('dragstart', e => { e.dataTransfer.setData('text/plain', p.id); e.dataTransfer.effectAllowed = 'move'; c.classList.add('dragging'); });
  c.addEventListener('dragend', () => c.classList.remove('dragging'));
  return c;
}
function dropZone(node, date) {
  if (!demo) return;
  node.addEventListener('dragover', e => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; node.classList.add('drop'); });
  node.addEventListener('dragleave', e => { if (!node.contains(e.relatedTarget)) node.classList.remove('drop'); });
  node.addEventListener('drop', e => { e.preventDefault(); node.classList.remove('drop'); const id = e.dataTransfer.getData('text/plain'); if (id) movePost(id, date); });
}
function renderMonth() {
  const box = $('#calendar'); box.replaceChildren();
  const grid = el('div', { class: 'cal', role: 'grid', 'aria-label': 'Month' });
  for (const d of [1, 2, 3, 4, 5, 6, 0]) grid.append(el('div', { class: 'dow micro', text: DOW[d] }));
  const first = S.month; const offset = (first.getDay() + 6) % 7;
  const n = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const weeks = Math.ceil((offset + n) / 7);
  const start = new Date(first.getFullYear(), first.getMonth(), 1 - offset);
  const t = todayStr(); const slots = new Set(openSlots());
  for (let i = 0; i < weeks * 7; i++) {
    const dt = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i); const s = ymd(dt);
    const inMonth = dt.getMonth() === first.getMonth();
    const cell = el('div', { class: 'cell' + (inMonth ? '' : ' out') + (s === t ? ' today' : ''), role: 'gridcell' });
    const add = demo && el('button', { class: 'addday', type: 'button', 'aria-label': `New post on ${fmtDay(s)}`, onclick: () => openEditor(null, s) }, svgIcon('M8 3v10M3 8h10'));
    const dayPosts = postsOn(s), target = targetFor(s);
    const count = target ? el('span', { class: 'count' + (dayPosts.length >= target ? ' full' : ''), text: `${dayPosts.length}/${target}` }) : null;
    cell.append(el('div', { class: 'dnum' }, el('button', { class: 'daybtn', type: 'button', 'aria-label': `Plan ${fmtDay(s)}`, onclick: () => openDay(s) }, el('b', {}, s === t ? el('span', { class: 'live', 'aria-label': 'Today' }) : null, String(dt.getDate())), count), add));
    const tps = dayTopics(s);
    if (tps.length) cell.append(el('button', { class: 'celltopic', type: 'button', onclick: () => openDay(s), title: tps.map(x => x.title).join('\n') }, el('span', { class: 'micro', text: tps.length > 1 ? `${tps.length} topics` : 'Topic' }), el('span', { text: tps[0].title })));
    dayPosts.slice(0, 3).forEach(p => cell.append(cardEl(p)));
    if (dayPosts.length > 3) cell.append(el('button', { class: 'morebtn', type: 'button', onclick: () => openDay(s), text: `+${dayPosts.length - 3} more` }));
    if (slots.has(s)) cell.append(el('button', { class: 'slot', type: 'button', onclick: () => openDay(s) }, el('span', { class: 'micro', text: `${toGo(s)} to go` }), el('span', { text: demo ? 'Plan the day' : 'See the schedule' })));
    dropZone(cell, s);
    grid.append(cell);
  }
  box.append(grid);
}
function renderList() {
  const box = $('#calendar'); box.replaceChildren();
  const list = el('div', { class: 'list' });
  const slots = openSlots();
  const dates = [...new Set([...monthPosts().map(p => p.date), ...slots])].sort();
  const t = todayStr();
  if (!dates.length) list.append(el('p', { class: 'empty', style: 'padding:16px 4px', text: demo ? 'Nothing planned this month. Add a post, or pick post days above to see open slots.' : 'Nothing scheduled this month.' }));
  for (const s of dates) {
    const d = parseYmd(s);
    const items = el('div', { class: 'items' });
    for (const p of postsOn(s)) items.append(cardEl(p));
    if (slots.includes(s)) items.append(el('button', { class: 'slot', type: 'button', onclick: () => openDay(s) }, el('span', { class: 'micro', text: `${toGo(s)} to go` }), el('span', { text: demo ? 'Plan the day' : 'See the schedule' })));
    const row = el('div', { class: 'lrow' + (s === t ? ' today' : '') }, el('div', { class: 'd' }, el('button', { class: 'morebtn', type: 'button', onclick: () => openDay(s), style: 'padding:0' }, el('b', { text: `${DOW[d.getDay()]} ${d.getDate()}` })), MONTHS[d.getMonth()].slice(0, 3).toUpperCase(), el('br'), `${postsOn(s).length}/${targetFor(s) || '–'}`), items);
    dropZone(row, s);
    list.append(row);
  }
  box.append(list);
}
function renderIdeas() {
  const box = $('#ideas'); box.replaceChildren();
  const ideas = S.posts.filter(p => !p.date).sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  if (!ideas.length) box.append(el('p', { class: 'empty', text: S.loaded ? 'No ideas waiting. Add one above.' : 'Loading ideas…' }));
  for (const p of ideas) box.append(cardEl(p));
}

/* ---------- editor ---------- */
function blankPost(date) {
  return { title: '', date: date || '', time: '09:00', channel: 'linkedin-company', goal: 'reach', owner: '', status: date ? 'drafting' : 'idea', pillar: '', template: null, fields: {}, caption: '', alt: '', notes: '', assets: {} };
}
function openPublicPost(post) {
  if (!post) return;
  const close = el('button', { class: 'btn sm', type: 'button' }, 'Close');
  const details = [
    STATUS_LABEL[post.status] || 'Idea',
    post.date ? fmtDay(post.date) : 'Backlog',
    post.date ? post.time : '',
    CHANNEL_LABEL[post.channel],
  ].filter(Boolean).join(' · ');
  const dialog = el('dialog', { class: 'callout calendar-prompt', 'aria-labelledby': 'public-post-title' },
    el('div', { class: 'prompt-actions' }, el('span', { class: 'label', text: 'Calendar post' })),
    el('h2', { class: 'cur', id: 'public-post-title', text: titleOf(post) }),
    el('p', { class: 'note', text: details }),
    el('div', { class: 'prompt-actions' }, close));
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  dialog.addEventListener('keydown', (event) => { if (event.key === 'Escape') event.stopPropagation(); });
  document.body.append(dialog);
  dialog.showModal();
}
function openEditor(id, date, preset) {
  if (S.ed) return;
  const src = id ? S.posts.find(p => p.id === id) : null;
  if (!demo) return openPublicPost(src);
  if (id && !src) return;
  const draft = src ? clone(src) : { ...blankPost(date), ...(preset || {}) };
  if (preset?.channel && CHANNEL_OWNER[preset.channel]) draft.owner = CHANNEL_OWNER[preset.channel];
  if (!draft.goal) draft.goal = goalOfPost(draft);
  delete draft.id;
  draft.fields = draft.fields || {}; draft.assets = draft.assets || {};
  S.ed = { id, draft, originalUpdatedAt: src?.updatedAt, uploading: {}, dirty: false, step: draft.template ? 'edit' : 'pick', saving: false, confirm: null, local: {}, showMore: false };
  renderEditor();
}
function closeEditor(force) {
  if (!S.ed) return;
  if (S.ed.dirty && !force) { S.ed.confirm = 'close'; renderFoot(); return; }
  for (const u of Object.values(S.ed.local)) try { URL.revokeObjectURL(u); } catch {}
  if (S.ed.ctl) try { S.ed.ctl.abort(); } catch {}
  S.ed = null; $('#editor-root').replaceChildren(); if (!S.day) document.body.style.overflow = '';
}
function markDirty() { if (S.ed) { S.ed.dirty = true; if (S.ed.confirm === 'close') { S.ed.confirm = null; renderFoot(); } } }

function renderEditor() {
  const ed = S.ed; const root = $('#editor-root');
  document.body.style.overflow = 'hidden';
  const title = ed.id ? 'Edit post' : 'New post';
  const sub = ed.draft.date ? fmtDay(ed.draft.date) : 'Backlog';
  const head = el('div', { class: 'sheet-head' },
    el('div', { class: 'l' }, el('span', { class: 'label', text: ed.step === 'pick' ? 'Step 1 of 2 · Choose a template' : `${TEMPLATES[ed.draft.template]?.name || ''} · ${sub}` }), el('h2', { id: 'ed-title', text: title })),
    el('button', { class: 'btn iconbtn', type: 'button', 'aria-label': 'Close', onclick: () => closeEditor() }, svgIcon('M4 4l8 8M12 4l-8 8')));
  const body = el('div', { class: 'sheet-body', id: 'ed-body' });
  const foot = el('div', { class: 'sheet-foot', id: 'ed-foot' });
  const sheet = el('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'ed-title' }, head, body, foot);
  const ov = el('div', { class: 'overlay top' }, sheet);
  ov.addEventListener('mousedown', e => { if (e.target === ov) closeEditor(); });
  root.replaceChildren(ov);
  if (ed.step === 'pick') renderPicker(body); else renderForm(body);
  renderFoot();
  const first = body.querySelector('input, textarea, select, button.tcard'); if (first) first.focus({ preventScroll: true });
}
function renderPicker(body) {
  const grid = el('div', { class: 'tgrid' });
  for (const [k, t] of Object.entries(TEMPLATES)) {
    const cv = el('canvas', { 'aria-hidden': 'true' });
    const b = el('button', { class: 'tcard', type: 'button', onclick: () => pickTemplate(k) }, cv, el('div', {}, el('b', { text: t.name }), el('span', { text: t.desc })));
    grid.append(b);
    requestAnimationFrame(() => drawPost(cv, k, t.sample, {}, .5));
  }
  body.append(el('div', { class: 'picker' },
    el('h3', {}, el('span', { class: 'dimtxt', text: 'Pick a layout.' }), ' Then fill it in.'),
    el('p', { class: 'note', text: 'Each template turns your words into a 1080 × 1350 LinkedIn image on brand. You can switch templates later.' }),
    grid));
}
function pickTemplate(k) {
  const d = S.ed.draft; d.template = k;
  if (!d.pillar) d.pillar = TEMPLATES[k].pillar;
  if (k === 'aeo' && !d.fields.engine) d.fields.engine = 'ChatGPT';
  if (k === 'oneFix' && !d.fields.label) d.fields.label = 'One fix';
  S.ed.step = 'edit'; S.ed.dirty = true; renderEditor();
}

function field(labelText, control, hint) {
  return el('label', { class: 'field' }, el('span', { class: 'micro', text: labelText }), control, hint ? el('span', { class: 'hint', text: hint }) : null);
}
function input(id, value, onInput, attrs = {}) {
  const i = el('input', { class: 'in', id, value: value || '', ...attrs });
  i.value = value || '';
  i.addEventListener('input', () => { onInput(i.value); markDirty(); onDraftChange(); });
  return i;
}
function textarea(id, value, onInput, attrs = {}) {
  const t = el('textarea', { class: 'in', id, rows: '3', ...attrs });
  t.value = value || '';
  t.addEventListener('input', () => { onInput(t.value); markDirty(); onDraftChange(); });
  return t;
}
function select(id, value, options, onChange, blank) {
  const s = el('select', { class: 'in', id });
  if (blank) s.append(el('option', { value: '', text: blank }));
  for (const o of options) { const [v, l] = Array.isArray(o) ? o : [o, o]; s.append(el('option', { value: v, text: l })); }
  s.value = value || '';
  s.addEventListener('change', () => { onChange(s.value); markDirty(); onDraftChange(); });
  return s;
}

function renderForm(body) {
  const ed = S.ed, d = ed.draft, t = TEMPLATES[d.template];
  const form = el('div', { class: 'form' });

  form.append(el('div', { class: 'fs' },
    el('span', { class: 'label', text: 'Post' }),
    field('Working title', input('f-title', d.title, v => d.title = v, { placeholder: 'Shown on the calendar. Optional.' })),
    el('div', { class: 'fgrid' },
      field('Date', (() => { const i = input('f-date', d.date, v => { d.date = v; }, { type: 'date' }); return i; })(), 'Leave empty for the backlog.'),
      field('Time', input('f-time', d.time, v => d.time = v, { type: 'time' })),
      field('Status', select('f-status', d.status, STATUSES, v => d.status = v)),
      field('Owner', select('f-owner', d.owner, TEAM, v => d.owner = v, 'No owner')),
      field('Pillar', select('f-pillar', d.pillar, PILLARS, v => d.pillar = v, 'No pillar')),
      field('Channel', select('f-channel', d.channel, CHANNELS, v => d.channel = v)),
      field('Goal', select('f-goal', d.goal, GOALS, v => d.goal = v), 'Reach posts get shared. Orders posts end with a soft call to action.'))));

  if (t.image) {
    const fs = el('div', { class: 'fs' }, el('span', { class: 'label', text: 'Image' }));
    for (const fd of t.fields) {
      const id = 'f-' + fd.k;
      if (fd.type === 'text') fs.append(field(fd.label, input(id, d.fields[fd.k], v => d.fields[fd.k] = v, { placeholder: fd.ph, maxlength: fd.max || 200 }), fd.hint));
      else if (fd.type === 'textarea') fs.append(field(fd.label, textarea(id, d.fields[fd.k], v => d.fields[fd.k] = v, { placeholder: fd.ph }), fd.hint));
      else if (fd.type === 'select') fs.append(field(fd.label, select(id, d.fields[fd.k], fd.options, v => d.fields[fd.k] = v)));
      else if (fd.type === 'image') fs.append(imageField(fd));
    }
    fs.append(field('Alt text', textarea('f-alt', d.alt, v => d.alt = v, { placeholder: 'Describe the image for people using screen readers.', rows: '2' })));
    form.append(fs);
  }

  const cap = textarea('f-caption', d.caption, v => d.caption = v, { placeholder: 'First line is the hook. Short sentences. One link. Three hashtags at most.' });
  cap.classList.add('tall');
  const capTools = el('div', { class: 'counter' }, el('span', { id: 'capcount' }), el('span', { id: 'capfold' }));
  const capFs = el('div', { class: 'fs' }, el('span', { class: 'label', text: 'Caption' }), field('LinkedIn caption', cap), capTools);
  if (t.image) {
    capFs.append(el('div', { class: 'exp' }, el('button', { class: 'btn sm', type: 'button', onclick: () => {
      const h = t.head(d.fields); if (!h) { toast('Fill in the image text first.'); return; }
      const parts = (d.caption || '').split(/\n\s*\n/);
      if (d.caption.trim()) parts[0] = h; else parts.splice(0, 1, h);
      d.caption = parts.join('\n\n'); cap.value = d.caption; markDirty(); onDraftChange();
    } }, 'Use the image headline as the first line')));
  }
  const imp = el('div', { class: 'improve', id: 'improve' });
  capFs.append(imp);
  form.append(capFs);

  form.append(el('div', { class: 'fs' }, el('span', { class: 'label', text: 'Notes' }),
    field('Notes for the team', textarea('f-notes', d.notes, v => d.notes = v, { placeholder: 'Sources, who to ask for permission, what still needs doing.', rows: '3' }))));

  const prev = el('div', { class: 'preview' });
  if (t.image) {
    const cv = el('canvas', { id: 'ed-canvas', role: 'img', 'aria-label': 'Post image preview' });
    prev.append(el('div', { class: 'canvasbox' }, cv));
    prev.append(el('div', { class: 'exp' },
      el('button', { class: 'btn sm', type: 'button', onclick: () => exportPng(1) }, svgIcon('M8 2v8m-3-3 3 3 3-3M3 13h10'), 'PNG 1080 × 1350'),
      el('button', { class: 'btn sm', type: 'button', onclick: () => exportPng(2) }, svgIcon('M8 2v8m-3-3 3 3 3-3M3 13h10'), 'PNG @2x')));
  }
  prev.append(el('div', { class: 'capbox', id: 'capbox' }));
  prev.append(el('div', { class: 'checks', id: 'checks' }));
  prev.append(el('p', { class: 'note', text: 'Exported images go in docs/assets/social/ on GitHub. Ask Claude to commit them, or add them yourself.' }));

  body.append(el('div', { class: 'ed' }, form, prev));
  renderImprove();
  onDraftChange(true);
}
function imageField(fd) {
  const d = S.ed.draft;
  const wrapEl = el('div', { class: 'field' }, el('span', { class: 'micro', text: fd.label }));
  const row = el('div', { class: 'imgfield' });
  const fileId = 'f-' + fd.k;
  const draw = () => {
    row.replaceChildren();
    const src = S.ed.local[fd.k] || d.assets?.[fd.k]?.url;
    const fi = el('input', { type: 'file', id: fileId, accept: 'image/png,image/jpeg,image/webp' });
    fi.addEventListener('change', () => { const f = fi.files && fi.files[0]; if (f) setImage(fd.k, f, draw); });
    if (src) row.append(el('img', { class: 'thumb', src, alt: '' }));
    row.append(fi, el('label', { class: 'btn sm', for: fileId, tabindex: '0', onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fi.click(); } } }, src ? 'Replace' : 'Upload screenshot'));
    if (src) row.append(el('button', { class: 'btn sm danger', type: 'button', onclick: () => { delete S.ed.local[fd.k]; if (d.assets) delete d.assets[fd.k]; markDirty(); draw(); onDraftChange(); } }, 'Remove'));
    if (S.ed.local[fd.k] && !d.assets?.[fd.k] && !S.ed.uploading[fd.k]) row.append(el('span', { class: 'hint', text: 'Only on this device. It will not be saved with the post.' }));
  };
  draw();
  wrapEl.append(row);
  return wrapEl;
}
async function setImage(k, file, redraw) {
  const ed = S.ed;
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) { toast('Choose a PNG, JPEG or WebP screenshot.'); return; }
  if (file.size > 20 * 1024 * 1024) { toast('That image is over 20 MB. Use a smaller screenshot.'); return; }
  if (ed.local[k]) URL.revokeObjectURL(ed.local[k]);
  const local = URL.createObjectURL(file);
  ed.local[k] = local;
  ed.uploading[k] = local;
  markDirty(); redraw(); onDraftChange(); renderFoot();
  try {
    const res = await S.assets.upload(file);
    if (S.ed !== ed || ed.local[k] !== local) return;
    ed.draft.assets[k] = { id: res.id, url: res.url };
    toast('Screenshot uploaded');
  } catch {
    if (S.ed === ed && ed.local[k] === local) {
      URL.revokeObjectURL(local);
      delete ed.local[k];
      toast('The screenshot did not upload. Try again.');
      onDraftChange();
    }
  } finally {
    if (ed.uploading[k] === local) delete ed.uploading[k];
    if (S.ed === ed) { redraw(); renderFoot(); }
  }
}

let previewQueued = false;
function schedulePreview() {
  if (previewQueued) return; previewQueued = true;
  requestAnimationFrame(() => { previewQueued = false; drawEditorCanvas(); });
}
function drawEditorCanvas() {
  const cv = document.getElementById('ed-canvas'); if (!cv || !S.ed) return;
  drawPost(cv, S.ed.draft.template, S.ed.draft.fields, edImages(), 1);
}
function onDraftChange() {
  if (!S.ed || S.ed.step !== 'edit') return;
  const d = S.ed.draft;
  schedulePreview();
  const len = (d.caption || '').length;
  const cc = document.getElementById('capcount');
  if (cc) { cc.replaceChildren(el('span', { class: 'num' + (len > CAPTION_MAX ? ' over' : ''), text: `${len.toLocaleString()} / ${CAPTION_MAX.toLocaleString()} characters` })); }
  const cf = document.getElementById('capfold'); if (cf) cf.textContent = `About the first ${FOLD} show before “see more”`;
  const box = document.getElementById('capbox');
  if (box) {
    const text = d.caption || '';
    const cut = text.length > FOLD && !S.ed.showMore;
    const p = el('p', { text: text ? (cut ? text.slice(0, FOLD).trimEnd() + '…' : text) : 'Your caption preview shows here.' });
    if (!text) p.classList.add('dimtxt');
    box.replaceChildren(el('div', { class: 'who' }, el('i', { text: 'm.' }), el('span', {}, 'MuzMesh Creative', el('span', { class: 'micro faint', style: 'display:block;font-weight:500', text: 'Caption preview' }))), p,
      text.length > FOLD ? el('button', { class: 'more', type: 'button', text: S.ed.showMore ? 'Show less' : 'see more', onclick: () => { S.ed.showMore = !S.ed.showMore; onDraftChange(); } }) : null);
  }
  const ch = document.getElementById('checks');
  if (ch) {
    const issues = brandIssues(d);
    ch.replaceChildren(el('span', { class: 'label quiet', text: 'Brand check' }), issues.length ? el('ul', {}, issues.map(i => el('li', { text: i }))) : el('p', { class: 'ok', text: 'On brand. No banned words, emoji or open placeholders.' }));
  }
  const lab = document.querySelector('.sheet-head .label');
  if (lab) lab.textContent = `${TEMPLATES[d.template]?.name || ''} · ${d.date ? fmtDay(d.date) : 'Backlog'}`;
}

function renderFoot() {
  const ed = S.ed; const foot = document.getElementById('ed-foot'); if (!foot || !ed) return;
  foot.replaceChildren();
  const left = el('div', { class: 'grp' });
  const right = el('div', { class: 'grp' });
  if (ed.confirm === 'close') {
    left.append(el('span', { class: 'confirm', text: 'You have unsaved changes.' }));
    right.append(el('button', { class: 'btn sm', type: 'button', onclick: () => { ed.confirm = null; renderFoot(); } }, 'Keep editing'), el('button', { class: 'btn sm danger', type: 'button', onclick: () => closeEditor(true) }, 'Discard changes'));
    foot.append(left, right); return;
  }
  if (ed.confirm === 'delete') {
    left.append(el('span', { class: 'confirm', text: 'Delete this post for everyone?' }));
    right.append(el('button', { class: 'btn sm', type: 'button', onclick: () => { ed.confirm = null; renderFoot(); } }, 'Keep it'), el('button', { class: 'btn sm danger', type: 'button', onclick: deletePost }, 'Delete post'));
    foot.append(left, right); return;
  }
  if (ed.step === 'edit') {
    if (ed.id) left.append(el('button', { class: 'btn sm danger', type: 'button', onclick: () => { ed.confirm = 'delete'; renderFoot(); } }, 'Delete'));
    left.append(el('button', { class: 'btn sm', type: 'button', onclick: () => { ed.step = 'pick'; renderEditor(); } }, 'Change template'));
    right.append(
      el('button', { class: 'btn sm', type: 'button', onclick: copyCaption }, 'Copy caption'),
      el('button', { class: 'btn sm', type: 'button', disabled: true, title: 'Publishing to LinkedIn comes in a later version' }, 'Post to LinkedIn · later'),
      el('button', { class: 'btn primary', type: 'button', disabled: ed.saving || Object.keys(ed.uploading).length > 0 || !S.canWrite, onclick: savePost }, ed.saving ? 'Saving…' : 'Save post'));
  } else {
    left.append(el('span', { class: 'note', text: ed.draft.template ? 'Pick a template to switch to it. Your text stays.' : 'You can change everything after this.' }));
    if (ed.draft.template) right.append(el('button', { class: 'btn sm', type: 'button', onclick: () => { ed.step = 'edit'; renderEditor(); } }, 'Back to the post'));
  }
  foot.append(left, right);
}
async function copyCaption() {
  const text = S.ed?.draft.caption || '';
  if (!text) { toast('The caption is empty.'); return; }
  try { await navigator.clipboard.writeText(text); toast('Caption copied'); }
  catch { const c = document.getElementById('f-caption'); if (c) { c.focus(); c.select(); } toast('Press Cmd+C or Ctrl+C to copy the selected caption.'); }
}
async function savePost() {
  const ed = S.ed; if (!ed || ed.saving) return;
  const d = ed.draft;
  if (d.date && !/^\d{4}-\d{2}-\d{2}$/.test(d.date)) { toast('Pick a full date, or clear it to keep the post in the backlog.'); return; }
  const body = clone(d);
  body.updatedAt = new Date().toISOString();
  if (!ed.id) body.createdAt = body.updatedAt;
  ed.saving = true; renderFoot();
  const ok = await writeGuard(async () => {
    if (ed.id) await S.db.doc('posts/' + ed.id).set(body, ed.originalUpdatedAt);
    else { const ref = await S.db.collection('posts').add(body); ed.id = ref.id; }
  }, 'Post saved');
  if (!S.ed) return;
  ed.saving = false;
  if (ok) { ed.dirty = false; closeEditor(true); } else renderFoot();
}
async function deletePost() {
  const ed = S.ed; if (!ed?.id) return;
  const ok = await writeGuard(() => S.db.doc('posts/' + ed.id).delete(ed.originalUpdatedAt), 'Post deleted');
  if (ok) closeEditor(true);
}
async function exportPng(scale) {
  const d = S.ed?.draft; if (!d) return;
  const cv = document.createElement('canvas');
  drawPost(cv, d.template, d.fields, edImages(), scale);
  const base = `${d.date || 'backlog'}-${slug(d.title || titleOf(d))}`;
  const filename = scale === 2 ? `${base}@2x.png` : `${base}.png`;
  const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
  if (!blob) { toast('The image could not be made. Try again.'); return; }
  if (!S.downloads) { toast('Saving files is not available here. Right-click the preview and save the image.'); return; }
  try { await S.downloads.save({ filename, data: blob }); toast('Image saved'); }
  catch (e) {
    if (e?.code === 'declined') return;
    if (e?.code === 'rate_limited') toast('A save is already waiting. Finish that one first.');
    else toast('Saving files is not available here. Right-click the preview and save the image.');
  }
}
function redrawAll() { if (S.ed && S.ed.step === 'edit') schedulePreview(); if (S.day) renderDayGen(); }

/* ---------- writing with Claude ---------- */
const BRAND_BRIEF = `ABOUT MUZMESH
MuzMesh Creative is a three-person design studio (Muzamil, Usama and Malik). It makes the AI Starter Kit for AI startups: a landing page that does not look AI-generated, social media, AEO (getting cited by ChatGPT, Perplexity and Google AI answers), tracking, and a CRM that replies to every lead. Price: $500 to set up, then $200 a month to keep it running. Every page is designed in Figma first. The human line is "designed by people", word for word.
Audience: founders of AI startups, from pre-launch to seed, 1 to 15 people, usually technical, with no designer or marketer.

VOICE
- Founder to founder. Short, plain, specific sentences. Concrete nouns. Quietly confident, never hype.
- Never use these words: revolutionary, unlock, seamless, supercharge, cutting-edge, AI-powered, game-changer, elevate, leverage, world-class, pixel-perfect, get started, learn more, click here. No emoji. No exclamation marks.
- Write "AI Starter Kit" with those capitals. Never write "built by humans", "made by people" or "handcrafted".
- Sentence case. Curly quotes and apostrophes (’ “ ”).

TRUTH
- Never invent numbers, studies, clients, results, quotes or testimonials.
- Facts about the news come only from the topic notes. Say "reported" when the notes say a source is unconfirmed.
- If a post needs a screenshot or a number only the team has, put that piece in [square brackets].

NO CASE STUDIES
- Never mention past clients, past projects, case studies, portfolio work, testimonials or client results, and never ask the team to supply one.
- When an example helps, make it clearly hypothetical ("a typical AI startup page", "say your hero reads…").
- Credibility comes from being useful and specific, not from proof of past work.`;

const CAPTION_CRAFT = `CAPTION CRAFT
- The first line is the hook. Under 110 characters. It must work alone before "see more": a sharp claim, a specific question, or a surprising fact from the notes. Never open with "In today’s", "Did you know", "Here’s", "Let’s talk", "Exciting news" or "As a founder".
- Then short paragraphs of one or two sentences, with a blank line between them.
- One idea per post. Give the reader something they can use or decide today.
- At most three hashtags, on the last line only.
- A post on a founder’s own profile is first person ("I") from that founder. Company page and X posts use "we".
- X posts: under 270 characters in total, no hashtags.`;

const GOAL_RULES = `GOALS
- reach: made to be shared, saved and commented on. A sharp insight, a useful list or a clear opinion for AI-startup founders. No selling and no price. End with one specific question that invites comments.
- orders: made to bring enquiries. Name one specific problem an AI-startup founder has right now, show what good looks like, and end with one soft call to action, such as “Reply ‘kit’ and we’ll send you what’s included” or “The AI Starter Kit is at muzmeshcreative.com”. The price ($500 to set up, $200 a month) may appear in orders posts only.`;

function templateSpec() {
  return `TEMPLATES (each image post is drawn from its fields; keep image text short)
- statement: fields {label (1-3 words), setup (dimmed first half, max 8 words), payoff (second half, max 8 words)}. One bold idea.
- newsTake: fields {label ("In the news"), news (what happened, max 14 words), take (our view, max 10 words), source (publisher and date)}. Only for news topics.
- list: fields {label (1-3 words), head (dimmed, max 6 words), headPayoff (max 6 words), items (3 to 6 lines separated by \\n, max 7 words each)}.
- oneFix: fields {label ("One fix"), problem (max 12 words), fix (max 12 words)}. Before and after screenshots of a mockup are added later.
- text: fields {}. Caption only, no image.`;
}
const ANGLES = ['hot take', 'plain explainer', 'founder checklist', 'myth vs fact', 'how-to in steps', 'what we would do', 'one question for founders', 'prediction (marked as our opinion)', 'how we work at MuzMesh', 'mistake to avoid', 'comparison', 'quick tip'];

function topicNotes(t) {
  if (!t) return '';
  const src = (t.sources || []).map(s => `- ${s.title || ''} (${s.publisher || ''}${s.date ? ', ' + s.date : ''})`).join('\n');
  return `TOPIC: ${t.title}
Topic goal: ${goalOfTopic(t)}
${t.summary ? 'What it is about: ' + t.summary + '\n' : ''}${t.whyNow ? 'Why it matters now: ' + t.whyNow + '\n' : ''}${t.angle ? 'Suggested MuzMesh angle: ' + t.angle + '\n' : ''}${t.verify ? 'Source caution: ' + t.verify + '\n' : ''}${src ? 'Sources:\n' + src : 'This is an evergreen topic, not news. Do not present it as news and do not use the newsTake template.'}`;
}
function slotLine(sl, i) { return `${i + 1}. ${sl.time} · ${sl.channel} (${CHANNEL_LABEL[sl.channel] || sl.channel}) · goal: ${sl.goal}`; }
function genPrompt(t, slots, date, existing, extra) {
  return `You write social posts for MuzMesh Creative.

${BRAND_BRIEF}

${CAPTION_CRAFT}

${GOAL_RULES}

${templateSpec()}

${topicNotes(t)}

TASK
Write exactly ${slots.length} post${slots.length === 1 ? '' : 's'} about this topic for ${fmtDay(date)}, one for each slot below, in the same order. Write each for its slot’s channel and goal.
${slots.map(slotLine).join('\n')}
- Every post takes a different angle. Choose from: ${ANGLES.join(', ')}.
- Use an image template for at least ${Math.ceil(slots.length * 0.6)} of them and vary the templates. Use oneFix at most once.
- Image posts need alt text that describes the card in one sentence.
${existing.length ? '- These posts already exist for that day. Do not repeat them:\n' + existing.map(x => '  - ' + x).join('\n') : ''}
${extra || ''}
Reply with only JSON in this shape, with the posts in slot order:
{"posts":[{"angle":"hot take","template":"statement","pillar":"generated","title":"short working title","fields":{"label":"","setup":"","payoff":""},"caption":"the full caption","alt":"alt text, or empty for text posts","needs":"what the team must add or check, or empty"}]}
pillar is one of: ${PILLARS.map(p => p[0]).join(', ')}.`;
}
function normalizeDraft(raw, slot) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const template = TEMPLATES[r.template] && r.template !== 'aeo' ? r.template : 'text';
  const keys = TEMPLATES[template].fields.filter(f => f.type !== 'image').map(f => f.k);
  const fields = {};
  for (const k of keys) if (typeof r.fields?.[k] === 'string') fields[k] = r.fields[k].slice(0, 400);
  if (template === 'list' && Array.isArray(r.fields?.items)) fields.items = r.fields.items.map(String).join('\n').slice(0, 400);
  const pillar = PILLAR_LABEL[r.pillar] ? r.pillar : TEMPLATES[template].pillar;
  const str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
  return { key: Math.random().toString(36).slice(2), on: true, slot: { time: slot.time, channel: slot.channel, goal: slot.goal }, template, fields, channel: slot.channel, goal: slot.goal, pillar, angle: str(r.angle, 60), title: str(r.title, 140), caption: str(r.caption, CAPTION_MAX), alt: str(r.alt, 400), needs: str(r.needs, 300) };
}
function sampleErrorText(e) {
  switch (e && e.code) {
    case 'cancelled': return 'Stopped.';
    case 'not_granted': return 'Claude is not allowed on this page. Allow it from the page’s Permissions menu, then try again.';
    case 'rate_limited': return 'Too many requests at once. Wait a minute, then try again.';
    case 'invalid_json': return 'Claude’s answer could not be read. Try again.';
    case 'prompt_too_large': return 'The request was too long. Try fewer posts.';
    default: return 'Claude could not write this. Try again in a moment.';
  }
}

/* editor: improve the caption */
const IMPROVE = [
  ['hook', 'Sharper hook', 'Rewrite only the first line so it is a sharper hook (under 110 characters, works alone before “see more”). Keep everything else exactly as it is.'],
  ['shorter', 'Shorter', 'Make the caption about 40% shorter. Keep the hook idea, the main point and the ending.'],
  ['specific', 'More specific', 'Make it more specific and useful: replace vague phrases with concrete examples or steps. Put anything only the team can supply in [square brackets]. Do not invent facts or numbers.'],
  ['voice', 'In our voice', 'Rewrite it in the MuzMesh voice described above, keeping the same facts and point.'],
];
function renderImprove() {
  const box = document.getElementById('improve'); const ed = S.ed; if (!box || !ed) return;
  box.replaceChildren();
  if (!S.sample) return;
  if (ed.improving) {
    box.append(el('span', { class: 'confirm', text: 'Waiting for your Claude reply…' }), el('button', { class: 'btn sm', type: 'button', onclick: () => ed.ctl?.abort() }, 'Stop'));
    return;
  }
  box.append(el('span', { class: 'micro faint', text: 'Improve' }));
  for (const [k, l] of IMPROVE) box.append(el('button', { class: 'btn sm', type: 'button', onclick: () => improveCaption(k) }, l));
  if (ed.prevCaption != null) box.append(el('button', { class: 'btn sm', type: 'button', onclick: () => { const d = ed.draft; d.caption = ed.prevCaption; ed.prevCaption = null; const c = document.getElementById('f-caption'); if (c) c.value = d.caption; markDirty(); onDraftChange(); renderImprove(); } }, 'Undo'));
}
async function improveCaption(kind) {
  const ed = S.ed; if (!ed || !S.sample) return;
  const d = ed.draft;
  if (!(d.caption || '').trim()) { toast('Write a caption first, or use the image headline.'); return; }
  const how = IMPROVE.find(x => x[0] === kind)[2];
  const prompt = `${BRAND_BRIEF}\n\n${CAPTION_CRAFT}\n\nThis is a ${CHANNEL_LABEL[d.channel] || 'LinkedIn'} post${TEMPLATES[d.template]?.image ? ` that goes with an image saying: “${TEMPLATES[d.template].head(d.fields || {})}”` : ''}.\n\nINSTRUCTION: ${how}\n\nCAPTION:\n${d.caption}\n\nReply with only the new caption text. No quotes around it, no notes.`;
  ed.improving = true; ed.ctl = new AbortController(); renderImprove();
  try {
    const { text } = await S.sample(prompt, { signal: ed.ctl.signal, cache: false });
    if (S.ed !== ed) return;
    const clean = text.trim().replace(/^```[a-z]*\n?|```$/g, '').replace(/^["“]|["”]$/g, '').trim();
    if (clean) { ed.prevCaption = d.caption; d.caption = clean.slice(0, CAPTION_MAX); const c = document.getElementById('f-caption'); if (c) c.value = d.caption; markDirty(); onDraftChange(); }
  } catch (e) { if (S.ed === ed && e?.code !== 'cancelled') toast(sampleErrorText(e)); }
  if (S.ed === ed) { ed.improving = false; ed.ctl = null; renderImprove(); }
}

/* ---------- day plan ---------- */
const EVERGREEN = [
  { id: 'bank-generated-look', goal: 'orders', pillar: 'generated', title: 'Your landing page looks AI-generated, and buyers can tell', summary: 'Generated pages share the same gradients, card grids and headline shapes. Founders who used a builder to launch fast often look like every competitor.', angle: 'Show the five tells of a generated page and what a designed page does instead. Offer to look at theirs.' },
  { id: 'bank-no-designer', goal: 'orders', pillar: 'launch-kit', title: 'Launching without a designer or a marketer', summary: 'Most early AI startups are two or three technical founders. The landing page, social profiles and tracking get done last, in a rush.', angle: 'What a launch actually needs on day one, and how to get it done in days without hiring.' },
  { id: 'bank-not-cited', goal: 'orders', pillar: 'aeo', title: 'Buyers ask ChatGPT, and your startup is not in the answer', summary: 'More buyers ask AI engines for tool suggestions before they search. Startups with vague pages do not get named.', angle: 'The plain changes that make a page quotable: say what you do, who it is for and what it costs, in words an engine can lift.' },
  { id: 'bank-lost-leads', goal: 'orders', pillar: 'launch-kit', title: 'Leads fill in the form and never hear back', summary: 'Early startups lose warm leads because nobody replies for a day or two, and nothing tracks who came from where.', angle: 'An instant reply, a CRM record and a follow-up for every enquiry. Show the simplest version that works.' },
  { id: 'bank-30-days', goal: 'orders', pillar: 'launch-kit', title: 'Launching in the next 30 days? What has to be live', summary: 'Founders planning a launch, a fundraise or a hiring push need to look credible fast.', angle: 'A short, honest checklist, ending with the offer for founders who want it done for them.' },
  { id: 'bank-hero-model', goal: 'reach', pillar: 'one-fix', title: 'The hero explains the model, not the outcome', summary: 'Many AI startup pages lead with the model or the tech stack instead of the job the product does.', angle: 'Before and after headline rewrites for a typical AI product, framed as examples.' },
  { id: 'bank-hidden-price', goal: 'reach', pillar: 'one-fix', title: 'Pricing hidden behind “book a demo”', summary: 'Hiding the price makes small buyers leave. Showing a starting price filters and builds trust.', angle: 'Why we publish ours, and how to show a price even when deals vary.' },
  { id: 'bank-generated-vs-designed', goal: 'reach', pillar: 'generated', title: 'Generated vs designed: what actually differs', summary: 'AI builders are fine for prototypes. A launch page needs a point of view, a clear offer and a reason to trust.', angle: 'A calm, specific comparison founders can use to decide what they need.' },
  { id: 'bank-studio', goal: 'reach', pillar: 'build', title: 'How a three-person studio runs on AI workflows', summary: 'MuzMesh designs by hand and automates the rest: follow-ups, reports, publishing.', angle: 'What we automate, what we never automate, and why.' },
];
function goalOfTopic(t) { return t && (t.goal === 'orders' || t.goal === 'reach') ? t.goal : (t && ['aeo', 'launch-kit', 'one-fix'].includes(t.pillar) ? 'orders' : 'reach'); }
function goalOfPost(p) { return p.goal === 'orders' || p.goal === 'reach' ? p.goal : (['aeo', 'launch-kit', 'one-fix'].includes(p.pillar) ? 'orders' : 'reach'); }
function newsFor(date) {
  const exact = S.topics.find(d => d.date === date);
  if (exact) return { doc: exact, exact: true };
  if (date > todayStr()) return null;
  const floor = ymd(new Date(parseYmd(date).getTime() - 2 * 864e5));
  const near = S.topics.filter(d => d.date < date && d.date >= floor).sort((a, b) => b.date.localeCompare(a.date))[0];
  return near ? { doc: near, exact: false } : null;
}
function daySlots(date) {
  const ps = postsOn(date); const used = new Set();
  const isDay = S.days.includes(parseYmd(date).getDay());
  const rows = isDay ? S.schedule.map((sl, i) => {
    const p = ps.find(x => !used.has(x.id) && x.time === sl.time);
    if (p) used.add(p.id);
    return { i, time: sl.time, channel: sl.channel, goal: sl.goal, post: p || null };
  }) : [];
  for (const p of ps) if (!used.has(p.id)) rows.push({ i: -1, time: p.time, channel: p.channel, goal: goalOfPost(p), post: p, extra: true });
  return rows.sort((a, b) => (a.time || '').localeCompare(b.time || ''));
}
function openSlotsOf(date) { return daySlots(date).filter(r => r.i >= 0 && !r.post); }
function dayTopics(date) { const d = S.dayDocs[date]; return Array.isArray(d?.topics) ? d.topics : []; }

function openDay(s) {
  if (S.ed) return;
  if (S.day) closeDay();
  S.day = { date: s, topic: null, custom: '', n: 0, gen: null, adding: false, nTouched: false };
  renderDay();
}
function closeDay() {
  if (!S.day) return;
  if (S.day.gen?.ctl) try { S.day.gen.ctl.abort(); } catch {}
  S.day = null; $('#day-root').replaceChildren(); if (!S.ed) document.body.style.overflow = '';
}
function renderDay() {
  const day = S.day; if (!day) return;
  document.body.style.overflow = 'hidden';
  const head = el('div', { class: 'sheet-head' },
    el('div', { class: 'l' }, el('span', { class: 'label', text: `Day plan · ${fmtDay(day.date)}` }), el('h2', { id: 'day-title', text: demo ? 'Schedule and topics' : 'Daily schedule' })),
    el('div', { style: 'display:flex;gap:8px;align-items:center' },
      el('button', { class: 'btn sm', type: 'button', onclick: () => { const s = day.date; shiftDay(s, -1); } }, 'Previous day'),
      el('button', { class: 'btn sm', type: 'button', onclick: () => { const s = day.date; shiftDay(s, 1); } }, 'Next day'),
      el('button', { class: 'btn iconbtn', type: 'button', 'aria-label': 'Close', onclick: () => closeDay() }, svgIcon('M4 4l8 8M12 4l-8 8'))));
  const body = el('div', { class: 'sheet-body' },
    el('div', { class: 'day' },
      el('div', { class: 'daycol' }, el('div', { id: 'day-count', class: 'fs' }), el('div', { id: 'day-gen', class: 'fs' }), el('div', { id: 'day-slots', class: 'fs' })),
      demo && el('div', { class: 'daycol' }, el('div', { id: 'day-topics', class: 'fs' }))));
  const foot = demo && el('div', { class: 'sheet-foot', id: 'day-foot' });
  const sheet = el('div', { class: 'sheet wide', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'day-title' }, head, body, foot);
  const ov = el('div', { class: 'overlay' }, sheet);
  ov.addEventListener('mousedown', e => { if (e.target === ov) closeDay(); });
  $('#day-root').replaceChildren(ov);
  renderDayCount(); renderDayTopics(); renderDayGen(); renderDaySlots(); renderDayFoot();
}
function shiftDay(s, n) {
  if (S.day?.gen?.status === 'running' || (S.day?.gen?.status === 'done' && S.day.gen.drafts.some(d => d.on))) { toast('Add or discard the drafts first.'); return; }
  const d = parseYmd(s); d.setDate(d.getDate() + n); openDay(ymd(d));
}
function renderDayCount() {
  const box = document.getElementById('day-count'); if (!box || !S.day) return;
  const date = S.day.date;
  const ps = postsOn(date), target = targetFor(date), left = toGo(date);
  const reach = ps.filter(p => goalOfPost(p) === 'reach').length, orders = ps.length - reach;
  const tps = dayTopics(date);
  box.replaceChildren(
    el('h3', { class: 'dayhead' }, el('span', { class: 'dimtxt', text: target ? `${ps.length} of ${target} planned.` : `${ps.length} planned. Not a post day.` }), ' ', target ? (left ? `${left} to go.` : 'The day is full.') : ''),
    el('div', { class: 'stats' },
      el('div', { class: 'stat' }, el('span', { class: 'micro faint', text: 'Reach' }), el('b', { text: String(reach) })),
      el('div', { class: 'stat' }, el('span', { class: 'micro faint', text: 'Orders' }), el('b', { text: String(orders) })),
      el('div', { class: 'stat' }, el('span', { class: 'micro faint', text: 'Ready' }), el('b', { text: String(ps.filter(p => p.status === 'ready' || p.status === 'posted').length) }))),
    demo && (tps.length ? el('p', { class: 'note' }, el('span', { class: 'micro', text: 'Topics today  ' }), tps.map(t => t.title).join(' · ')) : el('p', { class: 'note', text: 'No topic chosen for this day yet. Pick one on the right.' })));
}
function topicCard(t, kind, docDate) {
  const day = S.day;
  const sel = day.topic && day.topic.id === t.id;
  const done = dayTopics(day.date).some(x => x.id === t.id);
  const goal = goalOfTopic(t);
  const src = el('div', { class: 'src' });
  for (const s of (t.sources || []).slice(0, 4)) {
    const url = typeof s.url === 'string' && s.url.startsWith('https://') ? s.url : null;
    const label = `${s.publisher || ''}${s.date ? ' · ' + s.date : ''}${s.title ? ' · ' + s.title : ''}`;
    src.append(url ? el('a', { href: url, target: '_blank', rel: 'noopener noreferrer', text: label }) : el('span', { class: 'note', text: label }));
  }
  return el('article', { class: 'topic' + (sel ? ' sel' : '') },
    el('div', { class: 'sechead' },
      el('span', { class: 'micro goal g-' + goal, text: goal === 'orders' ? 'Orders' : 'Reach' }),
      el('span', { class: 'micro faint', text: [kind === 'news' ? (t.heat || 'news') : 'Evergreen', PILLAR_LABEL[t.pillar] || ''].filter(Boolean).join(' · ') })),
    el('h4', { text: t.title || '' }),
    t.summary ? el('p', { text: t.summary }) : null,
    t.angle ? el('p', { class: 'angle', text: 'Our angle: ' + t.angle }) : null,
    t.verify ? el('p', { class: 'warn', text: t.verify }) : null,
    (t.sources || []).length ? src : null,
    el('div', { style: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap' },
      el('button', { class: 'btn sm' + (sel ? ' solid' : ''), type: 'button', onclick: () => chooseTopic({ ...t, kind, docDate: docDate || '' }) }, sel ? 'Chosen' : 'Use this topic'),
      done ? el('span', { class: 'micro faint', text: 'Used today' }) : null));
}
function chooseTopic(t) {
  const day = S.day; if (!day) return;
  if (day.gen?.status === 'running') { toast('Wait for the drafts, or press Stop.'); return; }
  if (day.gen?.status === 'done' && day.gen.drafts.some(d => d.on)) { toast('Add or discard the current drafts first.'); return; }
  day.topic = t; day.gen = null; day.nTouched = false;
  renderDayTopics(); renderDayGen(); renderDaySlots(); renderDayFoot();
  const g = document.getElementById('day-gen'); if (g && g.scrollIntoView) g.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
function renderDayTopics() {
  const box = document.getElementById('day-topics'); const day = S.day; if (!box || !day) return;
  box.replaceChildren();
  const news = newsFor(day.date);
  box.append(el('div', { class: 'sechead' }, el('span', { class: 'label', text: 'Topics for this day' }),
    el('span', { class: 'micro faint', text: news ? (news.exact ? `News researched ${fmtDay(news.doc.date)}` : `Latest news: ${fmtDay(news.doc.date)}`) : 'News not researched yet' })));
  if (!news) box.append(el('p', { class: 'note', text: 'There are no saved news topics for this day. Use a topic from the bank below, or add your own.' }));
  if (news && !news.exact) box.append(el('p', { class: 'note', text: 'Today’s research has not arrived yet, so these are from the latest run.' }));
  if (news) {
    const items = [...(news.doc.items || [])].sort((a, b) => (goalOfTopic(a) === 'orders' ? 0 : 1) - (goalOfTopic(b) === 'orders' ? 0 : 1));
    const g = el('div', { class: 'topics' }); items.forEach(t => g.append(topicCard(t, 'news', news.doc.date))); box.append(g);
  }
  box.append(el('div', { class: 'sechead', style: 'margin-top:12px' }, el('span', { class: 'label', text: 'Topic bank' }), el('span', { class: 'micro faint', text: 'Evergreen · no case studies needed' })));
  const bank = el('div', { class: 'topics' });
  EVERGREEN.forEach(t => bank.append(topicCard(t, 'bank')));
  box.append(bank);
  const ta = el('textarea', { class: 'in', id: 'day-custom', rows: '3', placeholder: 'Your own topic in a sentence or two. For example: why AI startups should publish their price.' });
  ta.value = day.custom || '';
  ta.addEventListener('input', () => { day.custom = ta.value; });
  const goalSel = el('select', { class: 'in', id: 'day-custom-goal', style: 'width:auto' }, el('option', { value: 'orders', text: 'Goal: orders' }), el('option', { value: 'reach', text: 'Goal: reach' }));
  goalSel.value = day.customGoal || 'orders';
  goalSel.addEventListener('change', () => { day.customGoal = goalSel.value; });
  box.append(el('article', { class: 'topic' + (day.topic?.id === 'custom' ? ' sel' : '') },
    el('span', { class: 'micro heat', text: 'Your own topic' }),
    el('label', { class: 'sr', for: 'day-custom', text: 'Your own topic' }), ta,
    el('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;align-items:center' }, el('label', { class: 'sr', for: 'day-custom-goal', text: 'Goal' }), goalSel,
      el('button', { class: 'btn sm' + (day.topic?.id === 'custom' ? ' solid' : ''), type: 'button', onclick: () => {
        const v = (day.custom || '').trim(); if (v.length < 8) { toast('Describe the topic in a sentence first.'); return; }
        chooseTopic({ id: 'custom', title: v.slice(0, 160), summary: v, goal: day.customGoal || 'orders', sources: [], kind: 'custom' });
      } }, day.topic?.id === 'custom' ? 'Chosen' : 'Use this topic'))));
}
function renderDayGen() {
  const box = document.getElementById('day-gen'); const day = S.day; if (!box || !day) return;
  box.replaceChildren();
  const open = openSlotsOf(day.date);
  if (!day.topic) {
    box.append(el('div', { class: 'callout' }, el('span', { class: 'label', text: 'Write posts' }),
      el('p', { class: 'note', text: open.length ? `Pick a topic on the right. Claude writes a post for each open time slot below (${open.length} open), matched to the slot’s channel and goal.` : 'Every time slot on this day has a post. Delete or move a post to free a slot.' })));
    return;
  }
  const g = day.gen;
  const head = el('div', { class: 'callout' }, el('span', { class: 'label', text: 'Write posts' }), el('h4', { class: 'cur', text: day.topic.title }));
  box.append(head);
  if (!S.sample) return;
  if (!open.length && (!g || g.status !== 'done')) { head.append(el('p', { class: 'note', text: 'There are no open slots on this day. Delete or move a post, or add time slots in the daily schedule.' })); return; }
  if (!g || g.status === 'error') {
    if (!day.nTouched) day.n = Math.min(open.length, 10);
    const num = el('input', { class: 'in', id: 'day-n', type: 'number', min: '1', max: String(Math.min(open.length, 10)), value: String(day.n), style: 'width:80px' });
    const writeBtn = el('button', { class: 'btn solid', type: 'button', onclick: () => generate() }, `Write ${day.n} post${day.n === 1 ? '' : 's'}`);
    num.addEventListener('change', () => { const v = Math.round(Number(num.value)); day.n = Math.max(1, Math.min(open.length, 10, Number.isFinite(v) ? v : 1)); day.nTouched = true; num.value = String(day.n); writeBtn.textContent = `Write ${day.n} post${day.n === 1 ? '' : 's'}`; renderDaySlots(); });
    const first = open.slice(0, day.n);
    head.append(el('div', { class: 'genopts' }, el('label', { class: 'perday', for: 'day-n' }, 'Fill the next', num, 'open slots'), writeBtn),
      el('p', { class: 'note', text: `Slots: ${first.map(s => s.time).join(', ')}. ${first.filter(s => s.goal === 'orders').length} for orders, ${first.filter(s => s.goal === 'reach').length} for reach.` }));
    if (g?.status === 'error') head.append(el('p', { class: 'warn', style: 'color:var(--danger);margin:0;font-size:14px', text: g.message }));
    return;
  }
  if (g.status === 'running') {
    head.append(el('div', { class: 'genstatus' }, el('span', { class: 'live', 'aria-hidden': 'true' }),
      el('span', { id: 'gen-progress', text: g.progress ? `Writing post ${Math.min(g.progress, g.slots.length)} of ${g.slots.length}…` : 'Waiting for your Claude reply…' }),
      el('button', { class: 'btn sm', type: 'button', onclick: () => g.ctl?.abort() }, 'Stop')));
    return;
  }
  const on = g.drafts.filter(d => d.on).length;
  head.append(el('div', { class: 'genstatus' }, el('span', { text: `${g.drafts.length} drafts are in their time slots below. ${on} selected.` }),
    el('button', { class: 'btn sm', type: 'button', onclick: () => { day.gen = null; renderDayGen(); renderDaySlots(); renderDayFoot(); } }, 'Discard drafts')));
}
function draftEl(d) {
  const day = S.day; const g = day.gen;
  const cb = el('input', { type: 'checkbox', id: 'dr-' + d.key, 'aria-label': 'Include this post' }); cb.checked = d.on;
  cb.addEventListener('change', () => { d.on = cb.checked; renderDaySlots(); renderDayGen(); renderDayFoot(); });
  let thumb;
  if (TEMPLATES[d.template].image) { thumb = el('canvas', { 'aria-hidden': 'true' }); drawPost(thumb, d.template, d.fields, {}, 96 / W); }
  else thumb = el('div', { class: 'noimg micro', text: 'Text' });
  const issues = brandIssues({ ...d, status: 'drafting' }).filter(x => !x.startsWith('Fill in'));
  return el('div', { class: 'draft' + (d.on ? '' : ' off') }, cb, thumb,
    el('div', { class: 'body' },
      el('div', { class: 'tags' }, el('span', { class: 'micro', text: 'Draft' }), el('span', { class: 'micro', text: TEMPLATES[d.template].short }), d.angle ? el('span', { class: 'micro', text: d.angle }) : null),
      el('b', { text: d.title || titleOf(d) }),
      el('p', { text: d.caption }),
      d.needs ? el('p', { class: 'needs', text: 'Needs: ' + d.needs }) : null,
      issues.length ? el('p', { class: 'needs', text: 'Brand check: ' + issues.join(' ') }) : null,
      el('div', { class: 'acts' }, d.redoing ? el('span', { class: 'note', text: 'Rewriting this one…' }) : el('button', { class: 'btn sm', type: 'button', onclick: () => redoDraft(g.drafts.indexOf(d)) }, 'Write a different one'))));
}
function renderDaySlots() {
  const box = document.getElementById('day-slots'); const day = S.day; if (!box || !day) return;
  const rows = daySlots(day.date);
  const g = day.gen;
  const draftAt = t => g?.status === 'done' ? g.drafts.find(d => d.slot.time === t) : null;
  const pending = g && g.status !== 'done' && g.status !== 'error' ? new Set(g.slots.map(s => s.time)) : (!g && day.topic ? new Set(openSlotsOf(day.date).slice(0, day.n || 0).map(s => s.time)) : new Set());
  box.replaceChildren(el('div', { class: 'sechead' }, el('span', { class: 'label', text: 'Schedule' }),
    el('span', { style: 'display:flex;gap:8px;align-items:center' }, el('span', { class: 'micro faint', text: 'Times are Pakistan time' }), demo && el('button', { class: 'btn sm', type: 'button', onclick: () => openSchedule() }, 'Edit daily schedule'))));
  if (!rows.length) { box.append(el('p', { class: 'empty', text: demo ? 'This is not a post day. Turn the day on in the calendar’s post days, or add a post yourself.' : 'No posts are scheduled for this day.' })); }
  const list = el('div', { class: 'slots' });
  for (const r of rows) {
    const meta = el('div', { class: 'slotmeta' },
      el('span', { class: 'micro', text: (CHANNEL_LABEL[r.channel] || r.channel || '').replace('LinkedIn · ', 'LI · ') }),
      el('span', { class: 'micro goal g-' + r.goal, text: r.goal === 'orders' ? 'Orders' : 'Reach' }),
      r.extra ? el('span', { class: 'micro faint', text: 'Extra' }) : null);
    let content;
    if (r.post) content = cardEl(r.post);
    else if (!demo) content = el('span', { class: 'slotopen', text: 'Open slot' });
    else {
      const d = draftAt(r.time);
      if (d) content = draftEl(d);
      else if (pending.has(r.time)) content = el('div', { class: 'slotopen next', text: g?.status === 'running' ? 'Writing…' : 'Will be written for this topic' });
      else content = el('button', { class: 'slotopen', type: 'button', onclick: () => { const s = day.date; const sl = r; closeDay(); openEditor(null, s, { time: sl.time, channel: sl.channel, goal: sl.goal }); } }, 'Open slot · write one yourself');
    }
    list.append(el('div', { class: 'slotrow' + (r.post ? ' filled' : '') }, el('div', { class: 'slottime', text: r.time || '--:--' }), meta, content));
  }
  box.append(list);
}
function renderDayFoot() {
  const foot = document.getElementById('day-foot'); const day = S.day; if (!foot || !day) return;
  const g = day.gen; const sel = g?.status === 'done' ? g.drafts.filter(d => d.on) : [];
  foot.replaceChildren(
    el('div', { class: 'grp' }, el('span', { class: 'note', text: 'New posts are saved as Drafting in their time slots. Open any post to edit it, export its image or improve the caption.' })),
    el('div', { class: 'grp' }, el('button', { class: 'btn primary', type: 'button', disabled: !sel.length || day.adding || !S.canWrite, onclick: addDrafts }, day.adding ? 'Adding…' : sel.length ? `Add ${sel.length} post${sel.length === 1 ? '' : 's'} to ${fmtDay(day.date)}` : 'Add posts')));
}
function renderDayAll() { if (!S.day) return; renderDayCount(); renderDayGen(); renderDaySlots(); renderDayFoot(); }
async function generate() {
  const day = S.day; if (!day || !day.topic || !S.sample) return;
  const slots = openSlotsOf(day.date).slice(0, Math.max(1, day.n)).map(s => ({ time: s.time, channel: s.channel, goal: s.goal }));
  if (!slots.length) return;
  const existing = postsOn(day.date).map(titleOf).slice(0, 20);
  const g = { status: 'running', slots, progress: 0, drafts: [], ctl: new AbortController() };
  day.gen = g; renderDayGen(); renderDaySlots(); renderDayFoot();
  try {
    const res = await S.sample.json(genPrompt(day.topic, slots, day.date, existing), {
      modelTier: 'complex', signal: g.ctl.signal, cache: false,
      onText: ({ text }) => {
        const k = (text.match(/"caption"\s*:/g) || []).length;
        if (k !== g.progress) { g.progress = k; const p = document.getElementById('gen-progress'); if (p) p.textContent = `Writing post ${Math.min(k, slots.length)} of ${slots.length}…`; }
      },
    });
    const arr = Array.isArray(res?.posts) ? res.posts : Array.isArray(res) ? res : [];
    if (!arr.length) throw { code: 'invalid_json' };
    g.drafts = slots.map((sl, i) => arr[i] ? normalizeDraft(arr[i], sl) : null).filter(Boolean);
    g.status = 'done';
  } catch (e) {
    g.status = 'error'; g.message = sampleErrorText(e);
  }
  g.ctl = null;
  if (S.day === day) renderDayAll();
}
async function redoDraft(i) {
  const day = S.day; const g = day?.gen; if (!g || !S.sample || i < 0) return;
  const d = g.drafts[i]; d.redoing = true; renderDaySlots();
  const others = g.drafts.filter((_, j) => j !== i).map(x => `${x.angle}: ${x.title}`);
  const prompt = genPrompt(day.topic, [d.slot], day.date, [...postsOn(day.date).map(titleOf), ...others], '- Use an angle that none of the listed posts use.');
  try {
    const res = await S.sample.json(prompt, { modelTier: 'default', cache: false });
    const r = Array.isArray(res?.posts) ? res.posts[0] : res;
    if (!r) throw { code: 'invalid_json' };
    g.drafts[i] = normalizeDraft(r, d.slot);
  } catch (e) { d.redoing = false; toast(sampleErrorText(e)); }
  if (S.day === day) renderDaySlots();
}
async function addDrafts() {
  const day = S.day; const g = day?.gen; if (!g || day.adding) return;
  if (!S.canWrite || !S.db) return;
  const sel = g.drafts.filter(d => d.on); if (!sel.length) return;
  day.adding = true; renderDayFoot();
  const t = day.topic; let ok = 0;
  const taken = new Set(postsOn(day.date).map(p => p.time));
  for (let i = 0; i < sel.length; i++) {
    const d = sel[i]; const now = new Date().toISOString();
    if (taken.has(d.slot.time)) continue;
    const notes = [d.needs ? 'Needs: ' + d.needs : '', `Topic: ${t.title}`, ...(t.sources || []).filter(s => typeof s.url === 'string' && s.url.startsWith('https://')).map(s => s.url)].filter(Boolean).join('\n');
    const post = { title: d.title, date: day.date, time: d.slot.time, channel: d.slot.channel, goal: d.slot.goal, owner: CHANNEL_OWNER[d.slot.channel] || TEAM[i % TEAM.length], status: 'drafting', pillar: d.pillar, template: d.template, fields: d.fields, caption: d.caption, alt: d.alt, notes, assets: {}, topic: { id: t.id, title: t.title, kind: t.kind || 'news', researched: t.docDate || '' }, createdAt: now, updatedAt: now };
    try { await S.db.collection('posts').add(post); ok++; d.added = true; taken.add(d.slot.time); }
    catch (e) { if (e?.code === 'invalid_argument') S.canWrite = false; break; }
  }
  if (ok) {
    const list = dayTopics(day.date).filter(x => x.id !== t.id);
    list.push({ id: t.id, title: t.title, goal: goalOfTopic(t), kind: t.kind || 'news' });
    try { await S.db.doc('days/' + day.date).set({ date: day.date, topics: list.slice(-6), updatedAt: new Date().toISOString() }); } catch {}
  }
  day.adding = false;
  const skipped = sel.filter(d => !d.added).length;
  if (!skipped) { toast(`Added ${ok} post${ok === 1 ? '' : 's'} to ${fmtDay(day.date)}`); day.gen = null; day.topic = null; }
  else { g.drafts = g.drafts.filter(d => !d.added); toast(ok ? `Added ${ok}. ${skipped} did not save, or their slot was taken.` : 'The posts did not save. Check your access and try again.'); }
  if (S.day === day) { renderDayTopics(); renderDayAll(); }
}

/* ---------- daily schedule editor ---------- */
function openSchedule() {
  if (S.sch) return;
  S.sch = { rows: S.schedule.map(s => ({ ...s })) };
  renderSchedule();
}
function closeSchedule() { S.sch = null; $('#sched-root').replaceChildren(); if (!S.day && !S.ed) document.body.style.overflow = ''; }
function renderSchedule() {
  const st = S.sch; if (!st) return;
  document.body.style.overflow = 'hidden';
  const rows = el('div', { class: 'schedrows' });
  st.rows.forEach((r, i) => {
    const time = el('input', { class: 'in', type: 'time', id: 'sc-t' + i, value: r.time }); time.value = r.time;
    time.addEventListener('change', () => { r.time = time.value; });
    const ch = el('select', { class: 'in', id: 'sc-c' + i }); for (const [v, l] of CHANNELS) ch.append(el('option', { value: v, text: l })); ch.value = r.channel;
    ch.addEventListener('change', () => { r.channel = ch.value; });
    const go = el('select', { class: 'in', id: 'sc-g' + i }); for (const [v, l] of GOALS) go.append(el('option', { value: v, text: l })); go.value = r.goal;
    go.addEventListener('change', () => { r.goal = go.value; renderScheduleSummary(); });
    rows.append(el('div', { class: 'schedrow' }, el('span', { class: 'micro faint', text: pad(i + 1) }),
      el('label', { class: 'sr', for: 'sc-t' + i, text: 'Time' }), time, el('label', { class: 'sr', for: 'sc-c' + i, text: 'Channel' }), ch, el('label', { class: 'sr', for: 'sc-g' + i, text: 'Goal' }), go,
      el('button', { class: 'btn sm danger', type: 'button', 'aria-label': `Remove slot ${i + 1}`, onclick: () => { st.rows.splice(i, 1); renderSchedule(); } }, 'Remove')));
  });
  const sheet = el('div', { class: 'sheet', style: 'width:min(760px,100%)', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'sc-title' },
    el('div', { class: 'sheet-head' }, el('div', { class: 'l' }, el('span', { class: 'label', text: 'Daily schedule' }), el('h2', { id: 'sc-title', text: 'Time slots for every post day' })),
      el('button', { class: 'btn iconbtn', type: 'button', 'aria-label': 'Close', onclick: closeSchedule }, svgIcon('M4 4l8 8M12 4l-8 8'))),
    el('div', { class: 'sheet-body' }, el('div', { class: 'fs' },
      el('p', { class: 'note', text: 'Each post day gets these slots. Claude writes each post for its slot’s channel and goal. Reach posts are made to be shared; orders posts end with a soft call to action. Times are Pakistan time.' }),
      el('p', { class: 'note', id: 'sc-sum' }),
      rows,
      el('div', {}, el('button', { class: 'btn sm', type: 'button', disabled: st.rows.length >= 20, onclick: () => { const last = st.rows[st.rows.length - 1]; st.rows.push({ time: last ? last.time : '09:00', channel: 'linkedin-company', goal: 'reach' }); renderSchedule(); } }, 'Add a slot')))),
    el('div', { class: 'sheet-foot' }, el('div', { class: 'grp' }, el('button', { class: 'btn sm', type: 'button', onclick: () => { st.rows = DEFAULT_SCHEDULE.map(s => ({ ...s })); renderSchedule(); } }, 'Reset to the suggested 10')),
      el('div', { class: 'grp' }, el('button', { class: 'btn sm', type: 'button', onclick: closeSchedule }, 'Cancel'), el('button', { class: 'btn primary', type: 'button', onclick: saveSchedule }, 'Save schedule'))));
  const ov = el('div', { class: 'overlay top' }, sheet);
  ov.addEventListener('mousedown', e => { if (e.target === ov) closeSchedule(); });
  $('#sched-root').replaceChildren(ov);
  renderScheduleSummary();
}
function renderScheduleSummary() {
  const s = document.getElementById('sc-sum'); if (!s || !S.sch) return;
  const r = S.sch.rows; const o = r.filter(x => x.goal === 'orders').length;
  s.textContent = `${r.length} slots a day: ${r.length - o} for reach, ${o} for orders.`;
}
async function saveSchedule() {
  const st = S.sch; if (!st) return;
  const rows = st.rows.filter(r => /^\d{2}:\d{2}$/.test(r.time));
  if (!rows.length) { toast('Add at least one time slot.'); return; }
  const times = rows.map(r => r.time);
  if (new Set(times).size !== times.length) { toast('Two slots share a time. Give each slot its own time.'); return; }
  rows.sort((a, b) => a.time.localeCompare(b.time));
  const ok = await writeGuard(() => S.db.doc('settings/schedule').set({ slots: rows, updatedAt: new Date().toISOString() }), 'Schedule saved');
  if (ok) { S.schedule = rows; closeSchedule(); render(); renderDayAll(); }
}

/* ---------- events ---------- */
$('#prev').addEventListener('click', () => { S.month = addMonths(S.month, -1); render(); });
$('#next').addEventListener('click', () => { S.month = addMonths(S.month, 1); render(); });
$('#today').addEventListener('click', () => { S.month = firstOf(new Date()); render(); });
$('#v-month').addEventListener('click', () => { S.view = 'month'; store.set('view', 'month'); render(); });
$('#v-list').addEventListener('click', () => { S.view = 'list'; store.set('view', 'list'); render(); });
$('#newpost').addEventListener('click', () => openEditor(null, ''));
dropZone($('#rail'), '');
$('#ideaform').addEventListener('submit', async e => {
  e.preventDefault();
  const i = $('#ideainput'); const text = i.value.trim(); if (!text) return;
  const now = new Date().toISOString();
  const p = { ...blankPost(''), title: text, template: 'text', pillar: '', createdAt: now, updatedAt: now };
  const ok = await writeGuard(() => S.db.collection('posts').add(p), 'Idea added');
  if (ok) i.value = '';
});
document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (S.sch) closeSchedule(); else if (S.ed) closeEditor(); else if (S.day) closeDay(); });
$('#plantoday').addEventListener('click', () => openDay(todayStr()));
$('#editschedule').addEventListener('click', () => openSchedule());

/* ---------- boot ---------- */
if (!demo) {
  document.body.classList.add('calendar-public');
  $('#plantoday').lastChild.textContent = 'Today’s schedule';
  $('#rail .help').textContent = 'Ideas without a scheduled date.';
}
render();
try {
  Promise.all([
    document.fonts.load('500 64px "Inter Tight Variable"'), document.fonts.load('400 32px "Inter Tight Variable"'),
    document.fonts.load('400 22px "JetBrains Mono Variable"'), document.fonts.load('500 22px "JetBrains Mono Variable"'),
  ]).then(() => { redrawAll(); document.querySelectorAll('.tcard canvas').forEach((cv, i) => { const k = Object.keys(TEMPLATES)[i]; drawPost(cv, k, TEMPLATES[k].sample, {}, .5); }); }).catch(() => {});
} catch {}

(async () => {
  let db;
  try { db = openCalendarStorage(); }
  catch (error) {
    S.loaded = true;
    S.canWrite = false;
    showNotice(error.message);
    render();
    return;
  }
  S.assets = db.assets;
  S.downloads = { save: downloadFile };
  S.sample = demo ? createPromptSampler() : null;
  S.db = db;
  if (S.ed) renderImprove();
  if (S.day) renderDayGen();
  const timer = setTimeout(() => { if (!S.loaded) showNotice('The calendar can’t be reached yet. It will appear when the connection comes back.'); }, 10000);
  db.collection('posts').onSnapshot(snap => {
    S.posts = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    if (!snap.metadata.fromCache) { clearTimeout(timer); $('#notice').hidden = true; S.loaded = true; S.canWrite = demo; }
    if (!S.jumped && S.loaded) {
      S.jumped = true;
      const t = todayStr();
      if (!S.posts.some(p => sameMonth(p.date, S.month) && p.date >= t) && S.posts.some(p => sameMonth(p.date, addMonths(S.month, 1)))) S.month = addMonths(S.month, 1);
    }
    render();
    if (S.day) renderDayAll();
  }, () => { clearTimeout(timer); S.loaded = true; S.canWrite = false; showNotice('Could not load the calendar. Reload the page to reconnect.'); render(); });
  db.doc('settings/cadence').onSnapshot(snap => {
    if (!snap.exists) return;
    const v = snap.data();
    if (Array.isArray(v.days)) S.days = v.days.filter(n => Number.isInteger(n) && n >= 0 && n <= 6);
    render(); if (S.day) renderDayCount();
  }, () => {});
  db.doc('settings/schedule').onSnapshot(snap => {
    if (!snap.exists) return;
    const sl = snap.data().slots;
    if (Array.isArray(sl)) {
      const ok = sl.filter(x => x && /^\d{2}:\d{2}$/.test(x.time) && CHANNEL_LABEL[x.channel] && (x.goal === 'reach' || x.goal === 'orders')).slice(0, 20);
      if (ok.length) { S.schedule = ok.sort((a, b) => a.time.localeCompare(b.time)); render(); renderDayAll(); }
    }
  }, () => {});
  if (!demo) return;
  db.collection('days').onSnapshot(snap => {
    S.dayDocs = Object.fromEntries(snap.docs.map(d => [d.id, d.data()]));
    render(); if (S.day) renderDayCount();
  }, () => {});
  db.collection('topics').onSnapshot(snap => {
    S.topics = snap.docs.map(d => ({ ...d.data(), date: d.data().date || d.id })).filter(d => Array.isArray(d.items));
    if (S.day) renderDayTopics();
  }, () => {});
})();
