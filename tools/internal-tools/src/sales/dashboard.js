import { createLead, deleteLead, demo, patchLead, readLeads, storageKey } from './storage';

const STAGES = ['To contact', 'Contacted', 'Replied', 'Call booked', 'Proposal sent', 'Won', 'Closed'];
const STAGE_CLS = { 'Contacted': 'st-contacted', 'Replied': 'st-replied', 'Call booked': 'st-call', 'Proposal sent': 'st-proposal', 'Won': 'st-won', 'Closed': 'st-closed' };
/* icons come from the brand set in docs/brand/icons */
const ric = (p) => `<svg class="ric" viewBox="0 0 16 16" aria-hidden="true">${p}</svg>`;
const ICON = {
  up: ric('<path d="M4.5 11.5l7-7M5.5 4.5h6v6"/>'),
  right: ric('<path d="M3 8h9.5M8.5 3.5 13 8l-4.5 4.5"/>'),
  down: ric('<path d="M8 3v9.5M3.5 8.5 8 13l4.5-4.5"/>'),
  info: ric('<circle cx="8" cy="8" r="5.5"/><path d="M8 7.3V11M8 5h.01"/>'),
  check: ric('<path d="M3 8.5l3.2 3L13 4.5"/>'),
  close: ric('<path d="M4 4l8 8M12 4l-8 8"/>'),
  minus: ric('<path d="M3 8h10"/>'),
  plus: ric('<path d="M8 3v10M3 8h10"/>'),
  globe: ric('<circle cx="8" cy="8" r="5.5"/><path d="M2.5 8h11M8 2.5c1.6 1.6 2.3 3.5 2.3 5.5S9.6 11.9 8 13.5M8 2.5C6.4 4.1 5.7 6 5.7 8s.7 3.9 2.3 5.5"/>'),
  users: ric('<circle cx="6" cy="6" r="2.2"/><path d="M2.5 12.5c.5-2 1.9-3 3.5-3s3 1 3.5 3"/><circle cx="11" cy="5.5" r="1.8"/><path d="M10.6 9.3c1.5 0 2.5.9 2.9 2.7"/>'),
  mail: ric('<rect x="2.5" y="3.5" width="11" height="9" rx="1.5"/><path d="M3 5l5 4 5-4"/>'),
};

const RATES = {
  best: { label: 'Best', icon: ICON.up, help: 'Best: a clear problem, a contact who can get it approved, and interest or past work with us.' },
  good: { label: 'Good', icon: ICON.right, help: 'Good: a clear problem, plus a contact who can get it approved, interest, or past work with us.' },
  info: { label: 'Needs info', icon: ICON.info, help: 'Needs info: all three questions are answered, but there is more to find out.' },
  weak: { label: 'Weak', icon: ICON.down, help: 'Weak: no problem we can fix, or no decision-maker and no interest.' },
  none: { label: 'Not rated', icon: ICON.minus, help: 'Not rated: these leads still have questions to answer.' },
};
const MARK = { Yes: ICON.check, No: ICON.close, '': ICON.minus, 'Not sure': ICON.info };
/* The three questions used to rate each lead. */
const QUESTIONS = [
  ['Clear problem', 'Do they have a clear problem we can fix?'],
  ['Decision-maker', 'Can our contact approve the work, or introduce someone who can?'],
  ['Interested', 'Have they shown interest, such as replying or asking for a call or quote?'],
];
const ANSWERS = ['Yes', 'No', 'Not sure'];

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* Allow bare domains and open external sites over HTTPS. */
const webUrl = (u) => { u = (typeof u === 'string' ? u : '').trim(); if (!u || /\s/.test(u)) return ''; if (/^http:\/\//i.test(u)) u = 'https://' + u.slice(7); if (!/^https:\/\//i.test(u)) { if (/^[a-z][a-z0-9+.-]*:/i.test(u) || !/^[^/]+\.[a-z]{2,}/i.test(u)) return ''; u = 'https://' + u; } try { new URL(u); return u; } catch { return ''; } };
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
const fmtDate = (d) => { if (!d) return ''; const x = new Date(d.length <= 10 ? d + 'T00:00:00' : d); return isNaN(x) ? '' : x.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); };
/* Render linked labels and shorten bare URLs. */
const shortUrl = (u) => { try { const x = new URL(u); const p = (x.hostname.replace(/^www\./, '') + x.pathname).replace(/\/$/, ''); return p.length > 32 ? p.slice(0, 31) + '…' : p; } catch { return u; } };
const LINK_RE = /\[([^\]]+)\]\(([^)\s]+)\)|(https?:\/\/[^\s)\]]+)/g;
function rich(s) {
  let out = '', last = 0, m; LINK_RE.lastIndex = 0;
  while ((m = LINK_RE.exec(s))) {
    out += esc(s.slice(last, m.index));
    const url = (m[2] || m[3]).replace(/^http:\/\//i, 'https://');
    let label = m[1] || m[3];
    if (/^https?:\/\//i.test(label)) label = shortUrl(label);
    out += /^https:\/\//i.test(url) ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(label)}</a>` : esc(label);
    last = LINK_RE.lastIndex;
  }
  return out + esc(s.slice(last));
}
const plain = (s) => s.replace(LINK_RE, (all, a, b, c) => a || c || all);
const expanded = new Set();
const isoLocal = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const today = () => isoLocal(new Date());
const addDays = (s, n) => { const d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + n); return isoLocal(d); };
const FOLLOW_UP_DAYS = 4;
const keyOf = (lead) => lead.id;
const draftOpen = new Set();

const state = { leads: [], stage: '', rate: 'all', sort: 'best', q: '', view: 'cards' };

function monogram(name) {
  const w = name.replace(/[^\p{L}\p{N}\s/]/gu, '').split(/[\s/]+/).filter(Boolean);
  return ((w[0]?.[0] || '?') + (w[1]?.[0] || '')).toUpperCase();
}
const isOver = (l) => ['Won', 'Closed'].includes(l.status);
const isPast = (l) => l.rel === 'Past client';
const checkOpen = new Map();
const answerOf = (lead, question) => lead.ans[question] || '';
/* Blank and Not sure are distinct from No. */
function rating(l) {
  if (isOver(l)) return '';
  const [p, d, i] = QUESTIONS.map(([q]) => answerOf(l, q));
  if (p === 'No' || (d === 'No' && i === 'No')) return 'weak';
  if (p === 'Yes' && d === 'Yes' && (i === 'Yes' || isPast(l))) return 'best';
  if (p === 'Yes' && (d === 'Yes' || i === 'Yes' || isPast(l))) return 'good';
  return p && d && i ? 'info' : 'none';
}
function rateHint(l) {
  const [p, d] = QUESTIONS.map(([q]) => answerOf(l, q));
  switch (rating(l)) {
    case 'best': return 'Give this lead priority.';
    case 'good': return 'To reach Best: ' + (d === 'Yes' ? 'get a reply, or a request for a call or quote.' : d === 'No' ? 'get introduced to someone who can approve the work.' : 'find out who approves the work.');
    case 'weak': return p === 'No' ? 'No clear problem we can fix.' : 'No decision-maker and no interest yet.';
    case 'none': return QUESTIONS.some(([q]) => answerOf(l, q)) ? 'Answer the remaining questions to rate this lead.' : 'Answer three questions to rate this lead.';
    case 'info': return 'Next: ' + (p !== 'Yes' ? 'find out if they have a problem we can fix.' : d === 'No' ? 'find out if they are interested.' : 'find out who approves the work.');
  }
  return '';
}
const shownRate = (l) => checkOpen.has(keyOf(l)) ? checkOpen.get(keyOf(l)) : rating(l);
const RANK = { best: 0, good: 1, info: 2, none: 3, weak: 4 };
const rankOf = (l) => isOver(l) ? 5 : RANK[shownRate(l)] ?? 2;
function rateText(lead) {
  const rate = rating(lead);
  return !rate || rate === 'none' ? `${lead.name} is not rated yet` : `${lead.name} is rated ${RATES[rate].label}`;
}
const ratePill = (l) => { const r = RATES[rating(l)]; return r ? `<span class="pill micro rate r-${rating(l)}">${r.icon}${r.label}</span>` : ''; };
const bestCls = (l) => rating(l) === 'best' ? 'best' : '';
const relLabel = (r) => r === 'No prior client work' ? 'New contact' : r;
const relCls = (r) => r === 'Past client' ? 'past' : r === 'Current project' ? 'current' : '';

function filtered() {
  const q = state.q.toLowerCase();
  return state.leads.filter((l) =>
    (!state.stage || l.status === state.stage) &&
    (state.rate === 'all' || shownRate(l) === state.rate) &&
    (!q || [l.name, l.context, l.next, l.email, host(l.site), l.notes].join(' ').toLowerCase().includes(q)));
}

function renderTop() {
  const L = state.leads, n = L.length;
  const cnt = (k) => k === 'all' ? n : L.filter((l) => rating(l) === k).length;
  const past = L.filter((l) => l.rel === 'Past client' || l.rel === 'Current project').length;
  const active = L.filter((l) => !['To contact', 'Won', 'Closed'].includes(l.status)).length;
  const due = L.filter((l) => l.follow && l.follow <= today() && !['Won', 'Closed'].includes(l.status)).length;
  const toContact = L.filter((l) => l.status === 'To contact').length;
  $('#headline').innerHTML = n
    ? `<span class="dim">${n} ${n === 1 ? 'lead' : 'leads'} in the pipeline.</span> ${past ? `${past} already know our work` : 'Time to start the first conversation'}<span class="stop">.</span>`
    : `<span class="dim">No leads yet.</span> Add the first one<span class="stop">.</span>`;
  const canRate = L.filter(rating).length, rated = canRate - cnt('none');
  const progress = canRate && rated === canRate ? `All ${canRate} rated` : `${rated} of ${canRate} rated`;
  const stat = (k, v, s) => `<div class="stat"><span class="micro">${esc(k)}</span><b class="num">${v}</b><small>${esc(s)}</small></div>`;
  $('#stats').innerHTML =
    stat('Total leads', n, `${toContact} still to contact`) +
    stat('Best leads', cnt('best'), canRate ? progress : 'No leads to rate') +
    stat('In conversation', active, 'Contacted through proposal') +
    stat('Follow-ups due', due, due ? 'Today or overdue' : 'Nothing overdue');

  const max = Math.max(1, ...STAGES.map((s) => L.filter((l) => l.status === s).length));
  $('#track').innerHTML = STAGES.map((s) => {
    const c = L.filter((l) => l.status === s).length;
    const cls = ['stage', c ? '' : 'zero', s === 'Won' ? 'won' : '', s === 'Closed' ? 'closed' : ''].join(' ');
    return `<button type="button" class="${cls}" data-stage="${esc(s)}" aria-pressed="${state.stage === s}"><span class="micro">${esc(s)}</span><b class="num">${c}</b><span class="bar"><i style="width:${(c / max) * 100}%"></i></span></button>`;
  }).join('');
  $('#stageHint').textContent = state.stage ? `Showing ${state.stage}. Pick it again to clear.` : 'Pick a stage to filter';

  $('#rateSeg').innerHTML = ['all', ...Object.keys(RATES)].map((k) =>
    `<button type="button" data-rate="${k}" aria-pressed="${state.rate === k}">${k === 'all' ? 'All' : RATES[k].icon + RATES[k].label}<span class="num">${cnt(k)}</span></button>`).join('');
  $('#rateDone').hidden = !canRate;
  $('#rateDone').innerHTML = `<span class="num">${progress}</span><span class="bar" aria-hidden="true"><i style="width:${canRate ? (rated / canRate) * 100 : 0}%"></i></span>`;
  $('#rateHelp').textContent = state.rate === 'all' ? 'Won and Closed leads are not rated.' : RATES[state.rate].help;
}

const long = (t, n) => (t || '').length > n;
function card(l) {
  const key = keyOf(l);
  const open = expanded.has(key);
  const pills = [
    ratePill(l),
    picker(l, 'rel', 'card'),
    picker(l, 'status', 'card'),
  ].join('');
  const facts = [
    l.last ? `<span class="micro">Last contact <b>${esc(fmtDate(l.last))}</b></span>` : '',
  ].join('');
  const links = [
    l.site ? `<a class="chip" href="${esc(l.site)}" target="_blank" rel="noopener">${ICON.globe}${esc(host(l.site))}</a>` : '',
    l.social ? `<a class="chip" href="${esc(l.social)}" target="_blank" rel="noopener">${ICON.users}${esc(host(l.social).split('.')[0] || 'Profile')}</a>` : '',
  ].join('');
  return `<article class="card ${bestCls(l)}" data-lead="${esc(key)}">
    <div class="cardhead"><span class="mono" aria-hidden="true">${esc(monogram(l.name))}</span>
      <div class="who"><h3>${esc(l.name)}</h3><span>${esc(host(l.site) || (l.email ? l.email.split('@')[1] : '') || 'No website yet')}</span></div></div>
    <div class="pills">${pills}</div>
    <div class="body">
      ${checkBlock(l)}
      ${l.context ? `<p class="ctx ${long(l.context, 150) && !open ? 'clamp' : ''}">${rich(l.context)}</p>` : ''}
      ${(long(l.context, 150) || long(l.notes, 110)) ? `<button type="button" class="more" data-more="${esc(key)}">${open ? 'Show less' : 'Show more'}</button>` : ''}
      ${l.next ? `<div class="next"><span class="label">Next step</span><p>${rich(l.next)}</p></div>` : ''}
      ${l.notes ? `<p class="note ${long(l.notes, 110) && !open ? 'clamp' : ''}">${rich(l.notes)}</p>` : ''}
      ${draftBlock(l)}
      ${facts ? `<div class="facts">${facts}</div>` : ''}
      ${dateEdit(l)}
    </div>
    <div class="contact">
      <div class="email ${l.email ? '' : 'none'}">
        <code>${esc(l.email || 'No email on file')}</code>
        ${l.email ? `<button type="button" class="chip" data-copy="${esc(l.email)}" aria-label="Copy email for ${esc(l.name)}">Copy</button>` : ''}
      </div>
      ${links ? `<div class="links">${links}</div>` : ''}
      ${actions(l, 'card')}
    </div>
  </article>`;
}

function board(list) {
  return `<div class="board-scroll"><div class="board">${STAGES.map((s) => {
    const items = list.filter((l) => l.status === s);
    return `<div class="col"><div class="colhead micro"><span>${esc(s)}</span><span class="num">${items.length}</span></div>
      ${items.map((l) => `<div class="mini ${bestCls(l)}"><div class="minilink">
        <strong>${esc(l.name)}</strong><p>${esc(plain(l.next || l.context || ''))}</p>
        <span class="pills">${ratePill(l)}${l.rel === 'Past client' ? '<span class="pill micro past"><i></i>Past client</span>' : ''}</span></div>${picker(l, 'status', 'board')}${pickButton(l, 'board', 'linkbtn')}${delButton(l, 'linkbtn')}</div>`).join('') || '<span class="colempty">No leads</span>'}</div>`;
  }).join('')}</div></div>`;
}

function renderList() {
  const list = filtered().sort((a, b) =>
    (state.sort === 'best' ? rankOf(a) - rankOf(b) || isPast(b) - isPast(a) : 0) ||
    (state.sort === 'name' ? 0 : STAGES.indexOf(b.status) - STAGES.indexOf(a.status)) || a.name.localeCompare(b.name));
  $('#leadCount').textContent = `${list.length} of ${state.leads.length}`;
  if (!list.length) { $('#out').innerHTML = `<div class="empty">${state.rate === 'none' && !state.stage && !state.q ? 'Every open lead is rated.' : 'No leads match these filters.'}</div>`; return; }
  $('#out').innerHTML = state.view === 'board' ? board(list) : `<div class="grid">${list.map(card).join('')}</div>`;
}
/* ---------- today ---------- */
/* they replied, and we haven't planned a later follow-up */
const waiting = (l) => l.status === 'Replied' && !(l.follow && l.follow > today());
/* 1: waiting for a reply or follow-up due. Then new leads: 2 Best, 3 Good, 4 past clients, 5 others (Needs info or Not rated). Weak stays out. */
function todayRank(l) {
  const t = today();
  if (isOver(l)) return 9;
  if (waiting(l) || (l.follow && l.follow <= t)) return 1;
  if (l.status !== 'To contact' || l.follow > t) return 9;
  return { best: 2, good: 3, weak: 9 }[rating(l)] || (isPast(l) ? 4 : 5);
}
const isPicked = (l) => l.pick && !isOver(l);
/* every pick shows first; automatic leads only fill the spots left, up to 3 */
function todayPicks() {
  const order = (a, b) => todayRank(a) - todayRank(b) || waiting(b) - waiting(a) || (a.follow || '9').localeCompare(b.follow || '9') || a.name.localeCompare(b.name);
  const mine = state.leads.filter(isPicked).sort(order);
  const auto = state.leads.filter((l) => !isPicked(l) && todayRank(l) < 9).sort(order);
  return [...mine, ...auto.slice(0, Math.max(0, TODAY_SIZE - mine.length))];
}
const TODAY_SIZE = 3;
function reason(l) {
  const t = today();
  if (waiting(l)) return 'They replied. Your turn to answer';
  if (l.follow && l.follow < t) return `Follow-up overdue since ${fmtDate(l.follow)}`;
  if (l.follow === t) return 'Follow-up due today';
  if (l.status !== 'To contact' || l.follow) return [l.status, l.follow ? `follow-up ${fmtDate(l.follow)}` : ''].filter(Boolean).join(', ');
  if (isPast(l)) return 'Past client, not contacted yet';
  if (l.rel === 'Current project') return 'Current client, not contacted yet';
  return 'New contact, not contacted yet';
}
function renderToday() {
  const picks = todayPicks();
  const left = state.leads.filter((l) => l.status === 'To contact').length;
  const mine = picks.filter(isPicked).length, rest = picks.length - mine;
  const missed = state.leads.filter((l) => todayRank(l) === 1 && !picks.includes(l)).length;
  $('#todayMore').hidden = !missed;
  $('#todayMore').textContent = missed ? `${missed} more ${missed === 1 ? 'lead needs' : 'leads need'} a reply or follow-up.` : '';
  $('#todayHint').textContent = mine ? [`${mine} picked`, rest ? `${rest} automatic` : ''].filter(Boolean).join(' · ') : picks.length ? `${picks.length} to write to today · replies and follow-ups first, then best leads` : '';
  if (!picks.length) { $('#todayList').innerHTML = `<div class="empty">Nobody to write to today. ${left ? '' : 'Follow-ups show up here on their day.'}</div>`; return; }
  $('#todayList').innerHTML = picks.map((l) => `<article class="titem ${bestCls(l)}">
    <div class="cardhead"><span class="mono" aria-hidden="true">${esc(monogram(l.name))}</span>
      <div class="who"><h3>${esc(l.name)}</h3><span>${esc(reason(l))}</span></div></div>
    <div class="pills">${ratePill(l)}${picker(l, 'status', 'today')}<span class="pill micro how">${isPicked(l) ? 'Picked' : 'Automatic'}</span></div>
    ${l.next ? `<p class="tnext">${rich(l.next)}</p>` : ''}
    ${l.email ? `<div class="email"><code>${esc(l.email)}</code><button type="button" class="chip" data-copy="${esc(l.email)}" aria-label="Copy email for ${esc(l.name)}">Copy</button></div>` : ''}
    ${draftBlock(l)}
    ${actions(l, 'today')}
  </article>`).join('');
}

/* ---------- quick check: three answers decide the rating ---------- */
function checkBlock(l) {
  if (!rating(l)) return '';
  const k = keyOf(l), open = checkOpen.has(k);
  const any = QUESTIONS.some(([q]) => answerOf(l, q));
  const inner = open
    ? QUESTIONS.map(([q, text]) => `<div class="q"><p>${esc(text)}</p><div class="seg" role="group" aria-label="${esc(text)}">${ANSWERS.map((v) =>
        `<button type="button" data-ans="${v}" data-q="${esc(q)}" data-k="${esc(k)}" aria-pressed="${answerOf(l, q) === v}">${v}</button>`).join('')}</div></div>`).join('')
    : `<ul class="checks">${QUESTIONS.map(([q]) => { const v = answerOf(l, q); return `<li class="${v === 'Yes' ? 'yes' : ''}">${MARK[v]}<span>${esc(q)}</span><span>${v || 'Not answered'}</span></li>`; }).join('')}</ul>`;
  return `<div class="check" data-checkbox="${esc(k)}">${inner}
    <p class="hintline">${esc(rateHint(l))}</p>
    ${open ? '<p class="note">Select an answer again to clear it.</p>' : ''}
    <button type="button" class="chip" data-check="${esc(k)}" aria-expanded="${open}">${open ? 'Done' : rating(l) !== 'none' ? 'Change answers' : any ? 'Finish rating' : 'Rate this lead'}</button>
  </div>`;
}

async function answer(key, question, value) {
  const lead = find(key);
  if (!lead || isOver(lead) || !QUESTIONS.some(([name]) => name === question)) return;
  const oldRating = rating(lead);
  if (await update(lead, { ans: { ...lead.ans, [question]: answerOf(lead, question) === value ? '' : value } })) {
    render(key);
    const current = find(key);
    if (current && rating(current) !== oldRating) $('#rateLive').textContent = rateText(current);
  }
}

/* Done: the lead can move to its new place in the list. The page stays put, and the next lead takes its spot. */
function closeCheck(l) {
  const k = keyOf(l), cards = () => [...document.querySelectorAll('#out [data-lead]')];
  const old = cards(), i = old.findIndex((c) => c.dataset.lead === k);
  const top = old[i]?.getBoundingClientRect().top;
  const near = [...old.slice(i + 1), ...old.slice(0, Math.max(i, 0)).reverse()].map((c) => c.dataset.lead);
  checkOpen.delete(k); render();
  if (i < 0) return;
  const now = cards(), stayed = now[i]?.dataset.lead === k;
  const next = stayed ? now[i] : near.map((n) => now.find((c) => c.dataset.lead === n)).find(Boolean);
  if (next) window.scrollBy({ top: next.getBoundingClientRect().top - top, behavior: 'instant' });
  if (stayed) return;
  (next?.querySelector('[data-check]') || $('#rateSeg [aria-pressed="true"]')).focus({ preventScroll: true });
  if (rating(l)) toast(rateText(l));
}
function draftBlock(lead) {
  if (!draftOpen.has(lead.id)) return '';
  const { subject, body } = lead.draft || {};
  const key = esc(lead.id);
  const inner = body
    ? `${subject ? `<div class="dsub"><span class="micro">Subject</span><strong>${esc(subject)}</strong><button type="button" class="chip" data-copydraft="${key}" data-part="subject" aria-label="Copy subject">Copy</button></div>` : ''}
      <p class="dbody">${esc(body)}</p>
      <div class="acts"><button type="button" class="chip strong" data-copydraft="${key}" data-part="body">Copy email</button>${lead.email ? `<span class="note">To ${esc(lead.email)}</span>` : ''}</div>`
    : '<p class="note">No draft on this lead yet.</p>';
  return `<div class="draft"><span class="label">First email draft</span>${inner}</div>`;
}

function markAction(l) {
  if (l.status === 'To contact') return { label: 'Mark contacted', status: 'Contacted' };
  if (['Won', 'Closed'].includes(l.status)) return null;
  if (waiting(l) || (l.follow && l.follow <= today())) return { label: 'Mark followed up' };
  return null;
}
function actions(l, at) {
  const k = keyOf(l), open = draftOpen.has(k), act = markAction(l);
  return `<div class="acts">
    <button type="button" class="chip" data-draft="${esc(k)}" aria-expanded="${open}">${ICON.mail}${open ? 'Hide draft' : 'Email draft'}</button>
    ${act ? `<button type="button" class="chip strong" data-mark="${esc(k)}">${ICON.check}${esc(act.label)}</button>` : ''}
    ${pickButton(l, at, 'chip')}
    ${delButton(l, 'chip')}
  </div>`;
}
function delButton(lead, cls) {
  return `<button type="button" class="${cls}" data-del="${esc(lead.id)}" aria-haspopup="dialog" aria-label="Delete ${esc(lead.name)}">Delete</button>`;
}

const RELS = ['No prior client work', 'Past client', 'Current project'];
const find = (id) => state.leads.find(lead => lead.id === id);

const pendingLeads = new Set();
let accessGeneration = 0;
let active = false;

async function update(lead, changes) {
  if (!active || pendingLeads.has(lead.id)) return false;
  pendingLeads.add(lead.id);
  const generation = accessGeneration;
  try {
    const updated = await patchLead(lead, changes);
    if (generation !== accessGeneration) return false;
    if (!updated) {
      await refresh();
      toast('This lead changed elsewhere. Check the latest version and try again.');
      return false;
    }
    state.leads = state.leads.map(item => item.id === lead.id ? updated : item);
    return true;
  } catch {
    toast('The change could not be saved. Try again.');
    return false;
  } finally {
    pendingLeads.delete(lead.id);
  }
}

async function save(key, changes, message, undoing = false) {
  const lead = find(key);
  if (!lead) return;
  const previous = Object.fromEntries(Object.keys(changes).map(field => [field, lead[field]]));
  const saved = await update(lead, changes);
  render();
  if (!saved) return;
  toast(typeof message === 'function' ? message() : message, undoing ? null : {
    label: 'Undo',
    run: () => {
      const current = find(key);
      if (!current || Object.keys(changes).some(field => current[field] !== changes[field])) {
        toast('The lead has changed since that edit.');
        return;
      }
      save(key, previous, 'Change undone.', true);
    },
  });
}

function mark(l) {
  const act = markAction(l);
  if (!act) return;
  const t = today(), f = addDays(t, FOLLOW_UP_DAYS);
  return save(keyOf(l), { ...(act.status ? { status: act.status } : {}), last: t, follow: f, ...(l.pick ? { pick: false } : {}) }, `${l.name} ${act.status ? 'marked contacted' : 'followed up'}. Next follow-up ${fmtDate(f)}.`);
}
function edit(k, f, v) {
  const l = find(k);
  if (!l) return;
  if (v === l[f]) return;
  const msg = f === 'follow' ? (v ? `${l.name}: follow-up set for ${fmtDate(v)}` : `${l.name}: follow-up cleared`)
    : `${l.name}: ${f === 'rel' ? 'relationship' : 'stage'} is now ${f === 'rel' ? relLabel(v) : v}`;
  /* a finished lead gives up its place in Today */
  return save(k, { [f]: v, ...(f === 'status' && ['Won', 'Closed'].includes(v) && l.pick ? { pick: false } : {}) }, msg);
}
/* ---------- choose who is in Today ---------- */
const canPick = (l) => !isOver(l);
const pickEl = (d) => [...document.querySelectorAll('[data-pick]')].find((e) => e.dataset.k === d.k && e.dataset.at === d.at);
function pickButton(l, at, cls) {
  if (!canPick(l)) return '';
  const k = keyOf(l), on = l.pick;
  const [text, name] = on ? (at === 'today' ? ['Remove', `Remove ${l.name} from Today`] : ['Remove from Today', `Remove from Today: ${l.name}`])
    : at === 'today' ? ['Keep', `Keep ${l.name} in Today`] : ['Add to Today', `Add to Today: ${l.name}`];
  return `<button type="button" class="${cls}" data-pick="${on ? 'off' : 'on'}" data-k="${esc(k)}" data-at="${at}" aria-label="${esc(name)}">${cls === 'linkbtn' ? '' : on ? ICON.minus : ICON.plus}${text}</button>`;
}
function setPick(k, on) {
  const l = find(k);
  if (!l || !canPick(l) || l.pick === on) return;
  return save(k, { pick: on }, () => on ? `${l.name} is picked for Today`
    : todayPicks().some((x) => keyOf(x) === k) ? `${l.name} is no longer picked, but still fits Today automatically` : `${l.name} removed from Today`);
}
const editEl = (d) => [...document.querySelectorAll('[data-edit]')].find((e) => e.dataset.edit === d.edit && e.dataset.k === d.k && e.dataset.at === d.at);
function picker(l, f, at) {
  const v = l[f], k = keyOf(l);
  const opts = f === 'status' ? STAGES : RELS.includes(v) || !v ? RELS : [v, ...RELS];
  const cls = f === 'status' ? STAGE_CLS[v] || '' : relCls(v);
  return `<span class="edit ${cls}"><i></i><select class="sales-select" data-edit="${f}" data-k="${esc(k)}" data-at="${at}" aria-label="${f === 'status' ? 'Stage' : 'Relationship'} for ${esc(l.name)}">${v ? '' : '<option value="" selected disabled hidden>Relationship</option>'}${
    opts.map((o) => `<option value="${esc(o)}" ${o === v ? 'selected' : ''}>${esc(f === 'rel' ? relLabel(o) : o)}</option>`).join('')}</select></span>`;
}
function dateEdit(l) {
  const k = keyOf(l);
  return `<label class="dateedit"><span class="micro">Follow up</span><input type="date" class="num" min="2020-01-01" max="2099-12-31" data-edit="follow" data-k="${esc(k)}" data-at="card" value="${esc(l.follow)}" aria-label="Follow-up date for ${esc(l.name)}"></label>`;
}
/* While someone is choosing, a background refresh waits, so it can't close the menu or wipe a half-typed date. */
let editing = null, waitingDraw = false, dateTimer = 0;
const isEdit = (e) => e.target instanceof Element && e.target.matches('[data-edit]');
for (const type of ['pointerdown', 'keydown']) document.addEventListener(type, (e) => { if (isEdit(e) && !e.target.disabled) editing = e.target; });
function commitDate(el) {
  clearTimeout(dateTimer);
  /* half-typed, or a year still being typed */
  if (!el.validity.valid) return false;
  if (editing === el) editing = null;
  edit(el.dataset.k, 'follow', el.value);
  return true;
}
document.addEventListener('change', (e) => {
  if (!isEdit(e)) return;
  const el = e.target;
  if (el.type === 'date') { editing = el; clearTimeout(dateTimer); dateTimer = setTimeout(() => { if (el.isConnected) commitDate(el); }, 1200); return; }
  editing = null;
  edit(el.dataset.k, el.dataset.edit, el.value);
});
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && isEdit(e) && e.target.type === 'date') { e.preventDefault(); commitDate(e.target); } });
document.addEventListener('focusout', (e) => {
  if (!editing || e.target !== editing) return;
  const el = editing, d = { ...el.dataset }, v = el.value, good = el.type === 'date' && el.validity.valid;
  editing = null; clearTimeout(dateTimer);
  /* a short wait, so redrawing can't swallow the click that moved focus */
  setTimeout(() => {
    if (good) edit(d.k, 'follow', v);
    if (waitingDraw || el.type === 'date') render();
  }, 400);
});

const delDialog = $('#delDialog');
let delKey = '';
function openDelete(key) {
  const lead = find(key);
  if (!lead) return;
  delKey = key;
  $('#delName').textContent = lead.name;
  $('#delErr').textContent = '';
  delDialog.showModal();
}
$('#delCancel').addEventListener('click', () => delDialog.close());
$('#delYes').addEventListener('click', async () => {
  const lead = find(delKey);
  if (!lead) { delDialog.close(); return; }
  if (pendingLeads.has(lead.id)) return;
  pendingLeads.add(lead.id);
  const generation = accessGeneration;
  $('#delYes').disabled = true;
  try {
    const deleted = await deleteLead(lead);
    if (generation !== accessGeneration) return;
    if (!deleted) {
      await refresh();
      $('#delErr').textContent = 'This lead changed elsewhere. Close this dialog and check the latest version.';
      return;
    }
    state.leads = state.leads.filter(item => item.id !== lead.id);
  } catch {
    $('#delErr').textContent = 'The lead could not be deleted. Try again.';
    return;
  } finally {
    pendingLeads.delete(lead.id);
    $('#delYes').disabled = false;
  }
  for (const open of [draftOpen, expanded, checkOpen]) open.delete(delKey);
  delDialog.close();
  render();
  $('#viewSeg [aria-pressed="true"]').focus({ preventScroll: true });
  toast(`${lead.name} deleted`);
});

/* Redraws the page. Keeps keyboard focus in the questions, and keeps the open card where it was on screen. */
function render(key) {
  if (editing && editing.isConnected) { waitingDraw = true; return; }
  editing = null; waitingDraw = false;
  const a = document.activeElement, d = a && a.dataset ? { ...a.dataset } : {};
  const k = key || (d.ans ? d.k : d.check) || '';
  /* only follow a card while its questions are open: once closed, it can move far up or down the list */
  const box = () => checkOpen.has(k) ? [...document.querySelectorAll('[data-checkbox]')].find((e) => e.dataset.checkbox === k) : null;
  /* Today can grow or shrink: if it's mostly off screen above, keep the list where it is */
  const spot = () => box() || (listInView ? $('#out') : null);
  const listInView = $('#todayList').getBoundingClientRect().bottom < innerHeight / 2 && scrollY > 0;
  const before = spot()?.getBoundingClientRect().top;
  renderTop(); renderToday(); renderList();
  if (d.edit) editEl(d)?.focus({ preventScroll: true });
  if (d.ans || d.check) [...document.querySelectorAll('[data-ans], [data-check]')].find((e) => d.ans ? e.dataset.k === d.k && e.dataset.q === d.q && e.dataset.ans === d.ans : e.dataset.check === d.check)?.focus({ preventScroll: true });
  if (d.pick) pickEl(d)?.focus({ preventScroll: true });
  const after = spot()?.getBoundingClientRect().top;
  if (before !== undefined && after !== undefined && Math.abs(after - before) > 1) window.scrollBy({ top: after - before, behavior: 'instant' });
}

document.addEventListener('click', async (e) => {
  const st = e.target.closest('[data-stage]');
  if (st) {
    state.stage = state.stage === st.dataset.stage ? '' : st.dataset.stage;
    render();
    [...document.querySelectorAll('[data-stage]')].find(button => button.dataset.stage === st.dataset.stage)?.focus({ preventScroll: true });
    return;
  }
  const rt = e.target.closest('[data-rate]');
  if (rt) { state.rate = rt.dataset.rate; settle(); render(); [...document.querySelectorAll('[data-rate]')].find((b) => b.dataset.rate === state.rate).focus({ preventScroll: true }); return; }
  const an = e.target.closest('[data-ans]');
  if (an) return answer(an.dataset.k, an.dataset.q, an.dataset.ans);
  const ck = e.target.closest('[data-check]');
  if (ck) { const k = ck.dataset.check, l = state.leads.find((x) => keyOf(x) === k); if (!l) return; if (checkOpen.has(k)) return closeCheck(l); checkOpen.set(k, rating(l)); return render(k); }
  const vw = e.target.closest('[data-view]');
  if (vw) { state.view = vw.dataset.view; document.querySelectorAll('#viewSeg button').forEach((b) => b.setAttribute('aria-pressed', b === vw)); try { localStorage.setItem('mm-sales-view', state.view); } catch {} return renderList(); }
  const dr = e.target.closest('[data-draft]');
  if (dr) {
    const key = dr.dataset.draft;
    if (draftOpen.has(key)) draftOpen.delete(key);
    else draftOpen.add(key);
    const panel = dr.closest('.titem, .card');
    render();
    const selector = panel.classList.contains('titem') ? '.titem' : '.card';
    [...document.querySelectorAll(selector + ' [data-draft]')].find(button => button.dataset.draft === key)?.focus({ preventScroll: true });
    return;
  }
  const dl = e.target.closest('[data-del]');
  if (dl) return openDelete(dl.dataset.del);
  const pk = e.target.closest('[data-pick]');
  if (pk) return setPick(pk.dataset.k, pk.dataset.pick === 'on');
  const mk = e.target.closest('[data-mark]');
  if (mk) { const l = find(mk.dataset.mark); if (l) mark(l); return; }
  const draft = e.target.closest('[data-copydraft]');
  if (draft) {
    const part = draft.dataset.part;
    const text = find(draft.dataset.copydraft)?.draft?.[part];
    const element = draft.closest('.draft').querySelector(part === 'subject' ? '.dsub strong' : '.dbody');
    if (text) await copyText(text, element, part === 'subject' ? 'Subject copied' : 'Email copied');
    return;
  }
  const more = e.target.closest('[data-more]');
  if (more) {
    const key = more.dataset.more;
    if (expanded.has(key)) expanded.delete(key);
    else expanded.add(key);
    renderList();
    [...document.querySelectorAll('[data-more]')].find(button => button.dataset.more === key)?.focus({ preventScroll: true });
    return;
  }
  const email = e.target.closest('[data-copy]');
  if (email) await copyText(email.dataset.copy, email.closest('.email').querySelector('code'), 'Email copied');
});

async function copyText(text, element, success) {
  try {
    await navigator.clipboard.writeText(text);
    toast(success);
  } catch {
    const selection = window.getSelection();
    if (!selection || !element) return;
    const range = document.createRange();
    range.selectNodeContents(element);
    selection.removeAllRanges();
    selection.addRange(range);
    toast('Copy the selected text.');
  }
}

/* a new filter or sort uses the latest ratings, even for open cards */
function settle() { for (const l of state.leads) if (checkOpen.has(keyOf(l))) checkOpen.set(keyOf(l), rating(l)); }
try { const v = localStorage.getItem('mm-sales-sort'); if ([...$('#sort').options].some((o) => o.value === v)) state.sort = v; } catch {}
$('#sort').value = state.sort;
$('#sort').addEventListener('change', (e) => { state.sort = e.target.value; settle(); try { localStorage.setItem('mm-sales-sort', state.sort); } catch {} renderList(); });
$('#q').addEventListener('input', (e) => { state.q = e.target.value.trim(); renderList(); });
try { const v = localStorage.getItem('mm-sales-view'); if (v === 'board' || v === 'cards') { state.view = v; document.querySelectorAll('#viewSeg button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.view === v)); } } catch {}

let toastTimer;
function toast(msg, action, ms) {
  let el = $('.toast');
  if (!el) { el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.textContent = msg; el.hidden = false;
  if (action) { const b = document.createElement('button'); b.type = 'button'; b.className = 'toastbtn'; b.textContent = action.label; b.addEventListener('click', () => { el.hidden = true; action.run(); }); el.append(b); }
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, ms || (action ? 8000 : 2200));
}

const addDialog = $('#addModal');
const form = $('#addForm');
$('#f-status').innerHTML = STAGES.map(stage => `<option>${esc(stage)}</option>`).join('');
$('#addBtn').addEventListener('click', () => {
  formMsg('');
  addDialog.showModal();
  $('#f-name').focus();
});
for (const id of ['#addCancel', '#addClose']) $(id).addEventListener('click', () => addDialog.close());
addDialog.addEventListener('click', event => {
  if (event.target === addDialog) addDialog.close();
});

function formMsg(text, error = false) {
  $('#addMsg').textContent = text;
  $('#addMsg').classList.toggle('err', error);
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  const button = $('#addSave');
  if (!active || button.disabled) return;
  const value = id => $(id).value.trim();
  const name = value('#f-name');
  const email = value('#f-email');
  const site = webUrl(value('#f-site'));
  const social = webUrl(value('#f-social'));
  let invalid;
  if (!name) invalid = ['#f-name', 'Add a name for the lead.'];
  else if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) invalid = ['#f-email', 'Check the email address.'];
  else if (value('#f-site') && !site) invalid = ['#f-site', 'Check the website address.'];
  else if (value('#f-social') && !social) invalid = ['#f-social', 'Check the profile link.'];
  else if (!$('#f-follow').validity.valid) invalid = ['#f-follow', 'Check the follow-up date.'];
  if (invalid) {
    formMsg(invalid[1], true);
    $(invalid[0]).focus();
    return;
  }

  if (!form.dataset.dupOk && state.leads.some(lead => lead.name.toLowerCase() === name.toLowerCase())) {
    form.dataset.dupOk = '1';
    formMsg(`${name} is already in the list. Press Save lead again to add it anyway.`, true);
    return;
  }

  const lead = {
    id: crypto.randomUUID(), name, email, site, social, status: value('#f-status'),
    type: value('#f-type'), rel: value('#f-rel'), follow: value('#f-follow'),
    context: value('#f-ctx'), next: value('#f-next'), notes: '', last: '', pick: false, ans: {},
  };
  const generation = accessGeneration;
  button.disabled = true;
  try {
    const created = await createLead(lead);
    if (generation !== accessGeneration) return;
    if (!state.leads.some(item => item.id === created.id)) state.leads.unshift(created);
  } catch {
    formMsg('The lead could not be saved. Refresh the list before trying again.', true);
    return;
  } finally {
    button.disabled = false;
  }
  state.q = '';
  state.stage = '';
  state.rate = 'all';
  $('#q').value = '';
  form.reset();
  delete form.dataset.dupOk;
  addDialog.close();
  render();
  toast(`${name} added`);
});
$('#f-name').addEventListener('input', () => { delete form.dataset.dupOk; });

let refreshId = 0;
export async function refresh() {
  active = true;
  const request = ++refreshId;
  $('#syncText').textContent = 'Loading leads';
  try {
    const leads = await readLeads();
    if (request !== refreshId) return;
    state.leads = leads;
    $('#syncText').textContent = demo ? 'Fictional demo data' : 'Live workspace';
    render();
  } catch {
    if (request !== refreshId) return;
    $('#syncText').textContent = 'Could not load leads';
    toast('Sales Prospects could not load. Try refreshing.');
  }
}

export function clear() {
  accessGeneration++;
  refreshId++;
  active = false;
  state.leads = [];
  state.q = '';
  $('#q').value = '';
  form.reset();
  delete form.dataset.dupOk;
  $('#addMsg').textContent = '';
  $('#delName').textContent = '';
  $('#delErr').textContent = '';
  $('#rateLive').textContent = '';
  addDialog.close();
  delDialog.close();
  editing = null;
  for (const open of [draftOpen, expanded, checkOpen]) open.clear();
  render();
  const status = $('.toast');
  if (status) {
    status.textContent = '';
    status.hidden = true;
  }
}

$('#salesSaveHint').textContent = demo ? 'Demo changes save in this browser.' : 'Changes save for the team.';
$('#refreshBtn').hidden = false;
$('#refreshBtn').addEventListener('click', refresh);
window.addEventListener('storage', event => {
  if (demo && event.key === storageKey) refresh();
});
