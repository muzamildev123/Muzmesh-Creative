import '@fontsource-variable/inter-tight'
import '@fontsource-variable/jetbrains-mono'
import './planning.css'
import { demo, supabase } from '../workspace'
import { readPlanning, changePlanning, demoPeople } from './storage'

/* UI from the MuzMesh Goals & Tasks reference. The workspace owns its storage. */
let TEAM = demo ? demoPeople : {};
let readOnly = false;
let taskOnly = false;
const taskEditorEmail = import.meta.env.VITE_TASK_EDITOR_EMAIL;
const TASK_STATUSES = ['To do', 'Doing', 'Blocked', 'Done'];
const VIEWS = ['today', 'week', 'board', 'goals'];
const requestedView = new URLSearchParams(location.search).get('view');
const DAY_LIMIT = 3; /* planned tasks per person per day */
const TRAY_SHORT = 12;
/* Goals also offer a Pipeline area. */
const CATEGORIES = ['Sales', 'Development', 'Social media', 'Design', 'Content', 'Brand', 'Client work', 'Ops'];
/* the team's three roles: these always have a lane, even before a goal is set */
const CORE_CATS = ['Sales', 'Development', 'Social media'];
const GOAL_STATUSES = ['On track', 'At risk', 'Off track', 'Done'];

/* filters only change what is shown; progress and the daily limit always count every task */
const TASK_FILTERS = {
  all: ['All', () => true],
  open: ['Open', (t) => t.status !== 'Done'],
  unplanned: ['Not planned', (t) => t.status !== 'Done' && (!t.planned || isLeft(t))],
  doing: ['In progress', (t) => t.status === 'Doing'],
  done: ['Done', (t) => t.status === 'Done'],
};
/* Keep the legacy status code for import compatibility. */
const statusName = (s) => (s === 'Doing' ? 'In progress' : s);

/* ---------- helpers ---------- */
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeUrl = (u) => (typeof u === 'string' && u.startsWith('https://') ? u : '');
const hexIds = (v) => {
  const s = Array.isArray(v) ? v.join(' ') : String(v ?? '');
  const out = [];
  s.replace(/[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}/gi, (m) => { out.push(m.replace(/-/g, '').toLowerCase()); return m; });
  return out;
};
const pad = (n) => String(n).padStart(2, '0');
const isoDay = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
let TODAY = isoDay(new Date());
const addDays = (iso, n) => { const [y, m, d] = iso.split('-').map(Number); return isoDay(new Date(y, m - 1, d + n)); };
/* weeks run Monday to Sunday */
const weekStart = (iso) => { const [y, m, d] = iso.split('-').map(Number); return addDays(iso, -((new Date(y, m - 1, d).getDay() + 6) % 7)); };
const weekEnd = (mon) => addDays(mon, 6);
const monthKey = (iso) => (iso || '').slice(0, 7);
const monthLabel = (key) => { const [y, m] = key.split('-').map(Number); return new Date(y, m - 1, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }); };
const shiftMonth = (key, n) => { const [y, m] = key.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
const fmtDay = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); };
const fmtShort = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); };
const name = (id) => TEAM[id] || 'Teammate';
const userRef = (id) => id;
const initials = (n) => n.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };

/* ---------- state ---------- */
const state = {
  goals: [], tasks: [], milestones: [], loaded: { goals: false, tasks: false, milestones: false },
  month: null, monthSet: false, view: VIEWS.includes(requestedView) ? requestedView : VIEWS.includes(store.get('gt.view2')) ? store.get('gt.view2') : 'today',
  day: TODAY, weekOf: weekStart(TODAY), trayAll: false, off: false,
  who: store.get('gt.who') === 'all' || TEAM[store.get('gt.who')] ? store.get('gt.who') : 'all',
  taskF: Object.hasOwn(TASK_FILTERS, store.get('gt.taskF') || '') ? store.get('gt.taskF') : 'all',
  doneOpen: store.get('gt.doneOpen') === '1',
  catF: ['none', ...CATEGORIES].includes(store.get('gt.catF')) ? store.get('gt.catF') : 'all', editDaily: null, dGoalSet: false,
  group: store.get('gt.group') === 'person' ? 'person' : 'cat',
  goalF: GOAL_STATUSES.includes(store.get('gt.goalF')) ? store.get('gt.goalF') : 'all',
};

function toGoal(r) {
  return {
    id: r.id, url: safeUrl(r.sourceUrl), name: r.Goal || 'Untitled goal',
    month: monthKey(r['date:Month:start']), area: r.Area || '', status: r.Status || 'On track',
    target: typeof r.Target === 'number' ? r.Target : (r.Target ? Number(r.Target) : null),
    current: typeof r.Current === 'number' ? r.Current : (r.Current ? Number(r.Current) : 0),
    measure: r.Measure || '', owners: hexIds(r.Owner),
  };
}
function toTask(r) {
  return {
    id: r.id, url: safeUrl(r.sourceUrl), name: r.Task || 'Untitled task',
    goalIds: hexIds(r.Goal), milestoneIds: hexIds(r.Milestone), owners: hexIds(r.Owner), due: r['date:Due:start'] ? r['date:Due:start'].slice(0, 10) : '',
    planned: r['date:Planned for:start'] ? r['date:Planned for:start'].slice(0, 10) : '',
    status: r.Status || 'To do', priority: r.Priority || 'Normal', link: safeUrl(r.Link), blockedBy: r['Blocked by'] || '', category: r.Category || '',
  };
}

function toMile(r) {
  return {
    id: r.id, url: safeUrl(r.sourceUrl), name: r.Milestone || 'Untitled milestone',
    goalId: hexIds(r.Goal)[0] || '', due: r['date:Due:start'] ? r['date:Due:start'].slice(0, 10) : '',
    done: r.Done === '__YES__' || r.Done === true, weekly: r.Weekly === '__YES__' || r.Weekly === true,
    daily: r.Daily === '__YES__' || r.Daily === true, category: r.Category || '', owners: hexIds(r.Owner),
  };
}
const PARSERS = { goals: toGoal, tasks: toTask, milestones: toMile };
const mileById = (id) => state.milestones.find((m) => m.id === id);
/* daily goals share the Milestones database but stay out of milestone lists and menus */
const milesOf = (goalId) => state.milestones.filter((m) => !m.daily && m.goalId === goalId)
  .sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999') || a.name.localeCompare(b.name));

/* ---------- planning rules ---------- */
const inWeek = (iso, mon) => !!iso && iso >= mon && iso <= weekEnd(mon);
const byDue = (a, b) => (a.due || '9999').localeCompare(b.due || '9999') || a.name.localeCompare(b.name);
const dueInWeek = (mon) => state.milestones.filter((m) => !m.daily && inWeek(m.due, mon)).sort(byDue);
const dailiesOn = (day) => state.milestones.filter((m) => m.daily && m.due === day).sort(byDue);
const dailiesInWeek = (mon) => state.milestones.filter((m) => m.daily && inWeek(m.due, mon)).sort(byDue);
const isMissed = (m) => !m.done && !!m.due && m.due < TODAY;
const weekliesOf = (mon) => dueInWeek(mon).filter((m) => m.weekly);
const bannerWeek = () => (state.view === 'today' ? weekStart(state.day) : state.view === 'week' ? state.weekOf : weekStart(TODAY));
const teamOwners = (t) => t.owners.filter((o) => TEAM[o]);
const isLeft = (t) => t.status !== 'Done' && !!t.planned && t.planned < TODAY;
const plannedOn = (who, day) => state.tasks.filter((t) => t.planned === day && (who === 'none' ? !teamOwners(t).length : t.owners.includes(who)));
/* a shared task takes a place in each owner's day */
function fullFor(owners, day, exceptId) {
  return owners.find((o) => TEAM[o] && plannedOn(o, day).filter((t) => t.id !== exceptId).length >= DAY_LIMIT) || null;
}
function planProblem(owners, day, exceptId) {
  if (!/^20\d\d-\d\d-\d\d$/.test(day) || day < TODAY) return 'Pick today or a later day.';
  const full = fullFor(owners, day, exceptId);
  return full ? `${name(full).split(' ')[0]} already has ${DAY_LIMIT} tasks planned for ${fmtDay(day)}.` : '';
}
const planProps = (day) => (day
  ? { 'date:Planned for:start': day, 'date:Planned for:end': null, 'date:Planned for:is_datetime': 0 }
  : { 'date:Planned for:start': null });
/* Moving a shared task to another person's lane keeps its existing co-owners. */
const ownersForPlan = (t, who) => (!who || t.owners.includes(who) ? t.owners
  : t.owners.length > 1 ? [...t.owners, who] : [who]);
function planTask(id, day, who) {
  const t = state.tasks.find((x) => x.id === id); if (!t) return;
  const owners = ownersForPlan(t, who);
  if (t.planned === day && owners === t.owners) return;
  const problem = planProblem(owners, day, id);
  if (problem) { toast(problem); render(); return; }
  const props = planProps(day); const local = { planned: day };
  if (owners !== t.owners) { props.Owner = owners.map(userRef); local.owners = owners; }
  return setTask(id, props, local, `Planned for ${fmtDay(day)}`);
}
function unplanTask(id) {
  const t = state.tasks.find((x) => x.id === id); if (!t || !t.planned) return;
  return setTask(id, planProps(''), { planned: '' }, 'Removed from the plan');
}
/* one weekly milestone per week: tick the new one, then untick the others */
let weeklyBusy = false;
async function setWeekly(id, mon, okText) {
  if (weeklyBusy) return;
  weeklyBusy = true; render();
  try {
    await write({ action: 'weekly', id, firstDay: mon, lastDay: weekEnd(mon) });
    publish(snapshot);
    toast(okText || (id ? 'Weekly milestone set' : 'Weekly milestone cleared'));
  } catch (e) { toast(writeErrorText(e)); }
  weeklyBusy = false; render(); refresh();
}
/* Friday of that week, kept inside the goal's month and not in the past */
function suggestDue(mon, month) {
  let d = addDays(mon, 4);
  if (month) {
    const first = `${month}-01`, last = addDays(`${shiftMonth(month, 1)}-01`, -1);
    if (d < first) d = first;
    if (d > last) d = last;
  }
  if (inWeek(TODAY, mon) && d < TODAY) d = TODAY;
  return d;
}

/* ---------- rendering ---------- */
const ICON_CHECK = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

function goalsOfMonth() { return state.goals.filter((g) => g.month === state.month); }
function goalById(id) { return state.goals.find((g) => g.id === id); }

function pickMonth() {
  const now = monthKey(TODAY);
  const months = [...new Set(state.goals.map((g) => g.month).filter(Boolean))].sort();
  if (!months.length || months.includes(now)) return now;
  return months.find((m) => m > now) || months[months.length - 1];
}

function renderSummary() {
  const ready = state.loaded.goals && state.loaded.tasks;
  const gIds = new Set(goalsOfMonth().map((g) => g.id));
  const scoped = state.tasks.filter((t) => t.goalIds.some((id) => gIds.has(id)));
  const open = scoped.filter((t) => t.status !== 'Done');
  const late = open.filter((t) => t.due && t.due < TODAY);
  const blocked = open.filter((t) => t.status === 'Blocked');
  $('#sGoals').textContent = ready ? gIds.size : '–';
  $('#sOpen').textContent = ready ? open.length : '–';
  $('#sLate').textContent = ready ? late.length : '–';
  $('#sBlocked').textContent = ready ? blocked.length : '–';
  $('#sLateBox').classList.toggle('alert', ready && late.length > 0);
  $('#sBlockedBox').classList.toggle('alert', ready && blocked.length > 0);
  $('#monthName').textContent = state.month ? monthLabel(state.month) : 'Month';
  $('#gFormMonth').textContent = state.month ? monthLabel(state.month) : '';
}

function statusSelect(t) {
  return `<select class="st" data-status="${esc(t.id)}" data-v="${esc(t.status)}" aria-label="Status of ${esc(t.name)}">${TASK_STATUSES.map((s) => `<option value="${esc(s)}"${s === t.status ? ' selected' : ''}>${esc(statusName(s))}</option>`).join('')}</select>`;
}
function dueChip(t) {
  if (!t.due) return '<span>No due date</span>';
  if (t.status !== 'Done' && t.due < TODAY) return `<span class="due late">Overdue · ${esc(fmtDay(t.due))}</span>`;
  if (t.due === TODAY) return '<span class="due today">Due today</span>';
  return `<span class="due">${esc(fmtDay(t.due))}</span>`;
}
const catOptions = (value, list = CATEGORIES) => ['', ...list, ...(value && !list.includes(value) ? [value] : [])]
  .map((c) => `<option value="${esc(c)}"${c === value ? ' selected' : ''}>${esc(c || 'No category')}</option>`).join('');
const goalCats = [...CATEGORIES, 'Pipeline'];
/* kind: t = task, m = milestone, g = goal */
const CAT_ICONS = {
  'Sales': '<path d="M2.5 13.5h11M4.5 11V8M8 11V4.5M11.5 11V6.5"/>',
  'Development': '<rect x="2" y="3" width="12" height="10" rx="1.5"/><path d="M2 6h12"/>',
  'Social media': '<circle cx="8" cy="8" r="5.5"/><path d="M2.5 8h11M8 2.5c1.6 1.6 2.3 3.5 2.3 5.5S9.6 11.9 8 13.5M8 2.5C6.4 4.1 5.7 6 5.7 8s.7 3.9 2.3 5.5"/>',
  'Design': '<path d="M10.2 3.3l2.5 2.5-6.9 6.9-3.1.6.6-3.1z"/><path d="M8.7 4.8l2.5 2.5"/>',
  'Content': '<path d="M3 3.5h10v7H7.5L4.5 13v-2.5H3z"/>',
  'Brand': '<path d="M8 2.5l5.5 3-5.5 3-5.5-3z"/><path d="M2.5 8.5l5.5 3 5.5-3M2.5 11l5.5 3 5.5-3"/>',
  'Client work': '<circle cx="6" cy="6" r="2.2"/><path d="M2.5 12.5c.5-2 1.9-3 3.5-3s3 1 3.5 3"/><circle cx="11" cy="5.5" r="1.8"/><path d="M10.6 9.3c1.5 0 2.5.9 2.9 2.7"/>',
  'Ops': '<path d="M2.5 4.5h11v2.2a1.3 1.3 0 0 0 0 2.6v2.2h-11V9.3a1.3 1.3 0 0 0 0-2.6z"/><path d="M9.5 5v1.2M9.5 7.4v1.2M9.5 9.8V11"/>',
  'Pipeline': '<path d="M4.5 11.5l7-7M5.5 4.5h6v6"/>',
  '': '<path d="M8 3v10M3 8h10"/>',
  'chevron': '<path d="M4 6l4 4 4-4"/>',
};
const catIcon = (value) => `<svg viewBox="0 0 16 16" aria-hidden="true">${CAT_ICONS[value] || CAT_ICONS.Ops}</svg>`;
const catTag = (value) => (value ? `<span class="cat">${catIcon(value)}${esc(value)}</span>` : '');
const catSelect = (kind, x, value) => `<span class="cat${value ? '' : ' nocat'}">${catIcon(value)}<span aria-hidden="true">${esc(value || 'No category')}</span><svg class="chev" viewBox="0 0 16 16" aria-hidden="true">${CAT_ICONS.chevron}</svg><select data-cat="${kind}|${esc(x.id)}" aria-label="Category of ${esc(x.name)}">${catOptions(value, kind === 'g' ? goalCats : CATEGORIES)}</select></span>`;
function setCategory(kind, id, value) {
  if (kind === 't') return setTask(id, { Category: value || null }, { category: value }, 'Category saved');
  if (kind === 'm') return setMile(id, { Category: value || null }, { category: value }, 'Category saved');
  return setGoal(id, { Area: value || null }, { area: value });
}
function ownerButton(kind, item) {
  const full = item.owners.length ? item.owners.map(name).join(', ') : 'No owner';
  /* shared items show first names so they fit on narrow cards */
  const label = item.owners.length > 1 ? item.owners.map((id) => name(id).split(' ')[0]).join(', ') : full;
  return `<button class="linkbtn own${item.owners.length ? '' : ' none'}" type="button" data-editowners="${kind}|${esc(item.id)}" aria-haspopup="dialog" aria-label="Edit owners for ${esc(item.name)}. ${esc(full)}">${esc(label)} <svg viewBox="0 0 16 16" aria-hidden="true">${CAT_ICONS.chevron}</svg></button>`;
}
function fillOwners(selector, owners = []) {
  const ids = [...new Set([...Object.keys(TEAM), ...owners])];
  $(selector).innerHTML = ids.map((id) => `<label><input type="checkbox" value="${esc(id)}"${owners.includes(id) ? ' checked' : ''}> ${esc(name(id))}</label>`).join('');
}
const selectedOwners = (selector) => [...$(selector).querySelectorAll('input:checked')].map((input) => input.value);
const ownerProperty = (owners) => owners.length ? owners.map(userRef) : null;
const nameButton = (t) => `<button class="tname" type="button" data-details="${esc(t.id)}">${esc(t.name)}</button>`;
const deleteButton = (t) => `<button class="linkbtn" type="button" data-del="${esc(t.id)}" aria-haspopup="dialog" aria-label="Delete ${esc(t.name)}">Delete</button>`;
function taskRow(t, showGoal, inLane = false) {
  const g = showGoal ? goalById(t.goalIds[0]) : null;
  const ms = t.milestoneIds && t.milestoneIds.length ? mileById(t.milestoneIds[0]) : null;
  const done = t.status === 'Done';
  const flat = inLane && !!t.category;
  const facts = ownerButton('tasks', t) + (t.due ? dueChip(t) : '')
    + (t.priority === 'High' ? '<span class="prio">High priority</span>' : '');
  /* a milestone already belongs to a goal, so show one or the other */
  const ctx = ms ? `<span class="mtag">${esc(ms.name)}</span>` : g ? `<span>${esc(g.name)}</span>` : '';
  return `<li class="task${done ? ' done' : ''}${flat ? ' flat' : ''}" data-task="${esc(t.id)}" title="Drag to move">
    ${flat ? '' : catSelect('t', t, t.category)}
    ${statusSelect(t)}
    <button class="check" type="button" data-done="${esc(t.id)}" aria-pressed="${done}" aria-label="${done ? 'Mark not done' : 'Mark done'}: ${esc(t.name)}">${ICON_CHECK}</button>
    ${nameButton(t)}
    <span class="tmeta">
      ${facts || ctx}
      <span class="tacts">${t.link ? `<a href="${esc(t.link)}" target="_blank" rel="noopener">Link</a>` : ''}${deleteButton(t)}</span>
    </span>
    ${facts && ctx && !inLane ? `<span class="tctx">${ctx}</span>` : ''}
    ${t.status === 'Blocked' && t.blockedBy ? `<span class="blocked">Blocked by: ${esc(t.blockedBy)}</span>` : ''}
  </li>`;
}

/* Board has no task filter: its columns already show status */
const inCat = (value) => state.catF === 'all' || (value || 'none') === state.catF;
const matches = (t) => inCat(t.category) && (state.view === 'board' || TASK_FILTERS[state.taskF][1](t));
const goalMatches = (g) => state.goalF === 'all' || g.status === state.goalF;
/* the tasks this tab can show for a person, before the task filter */
function tabTasks(who, goals) {
  const mine = (t) => who === 'all' || t.owners.includes(who);
  if (state.view === 'board' || state.view === 'goals') {
    const ids = new Set(goals.map((g) => g.id));
    return state.tasks.filter((t) => mine(t) && t.goalIds.some((id) => ids.has(id)));
  }
  const from = state.view === 'today' ? state.day : state.weekOf;
  const to = state.view === 'today' ? state.day : weekEnd(state.weekOf);
  return state.tasks.filter((t) => {
    if (t.planned && t.planned >= from && t.planned <= to) return mine(t);
    if (t.status === 'Done' || (t.planned && !isLeft(t))) return false;
    /* today's leftovers sit on their owner's card; everything else waits in the shared tray */
    if (isLeft(t) && state.view === 'today' && state.day === TODAY) return mine(t);
    return mine(t) || !teamOwners(t).length;
  });
}
const activeFilters = () => [
  state.who !== 'all' && 'who',
  state.catF !== 'all' && 'catF',
  state.view !== 'board' && state.taskF !== 'all' && 'taskF',
  state.view === 'goals' && state.goalF !== 'all' && 'goalF',
].filter(Boolean);
function renderFilters() {
  const ready = planReady() && !state.off;
  const onGoals = state.view === 'goals';
  const goals = goalsOfMonth();
  const tasks = tabTasks(state.who, onGoals ? goals.filter(goalMatches) : goals);
  const shown = tasks.filter(matches).length;
  $('#taskFilter').hidden = state.view === 'board';
  $('#taskFilter').innerHTML = Object.entries(TASK_FILTERS).map(([k, [label]]) => {
    const on = state.taskF === k;
    return `<button class="segbtn" type="button" data-taskf="${k}" aria-pressed="${on}">${esc(label)}${on && ready ? `<span class="num">${shown}</span>` : ''}</button>`;
  }).join('');
  $('#catFilter').innerHTML = [['all', 'All'], ...CATEGORIES.map((c) => [c, c]), ['none', 'No category']]
    .map(([k, label]) => `<option value="${esc(k)}"${state.catF === k ? ' selected' : ''}>${esc(label)}</option>`).join('');
  $('#goalRow').hidden = !onGoals;
  $('#goalFilter').innerHTML = ['all', ...GOAL_STATUSES].map((k) => {
    const n = k === 'all' ? goals.length : goals.filter((g) => g.status === k).length;
    return `<option value="${esc(k)}"${state.goalF === k ? ' selected' : ''}>${esc(k === 'all' ? 'All' : k)}${ready ? ` (${n})` : ''}</option>`;
  }).join('');
  const active = activeFilters().length > 0;
  $('#clearBtn').hidden = !active;
  const text = ready && active ? `Showing ${onGoals ? `${visibleGoals().length} of ${goals.length} goals and ` : ''}${shown} of ${tabTasks('all', goals).length} tasks` : '';
  if ($('#filterNote').textContent !== text) $('#filterNote').textContent = text;
}
const goalTasks = (g) => state.tasks.filter((t) => t.goalIds.includes(g.id) && (state.who === 'all' || t.owners.includes(state.who)) && matches(t));
/* a goal shows when it has a matching task. With no task filter, its owner also sees it. */
function visibleGoals() {
  return goalsOfMonth().filter((g) => goalMatches(g)
    && ((state.taskF === 'all' && inCat(g.area) && (state.who === 'all' || g.owners.includes(state.who))) || goalTasks(g).length > 0));
}
/* tell people when a new item is saved but their filters hide it */
const addedText = (what, shown) => (shown ? `${what} added` : `${what} added. Your filters are hiding it.`);

function renderPeople() {
  $('#people').innerHTML = `<button class="who-all" type="button" data-who="all" aria-pressed="${state.who === 'all'}">Everyone</button>`
    + Object.entries(TEAM).map(([id, n]) => `<button class="who-one" type="button" data-who="${esc(id)}" aria-pressed="${state.who === id}" aria-label="${esc(n)}" title="${esc(n)}">${esc(initials(n))}</button>`).join('');
}

function renderBoard() {
  if (!state.loaded.tasks || !state.loaded.goals) { $('#board').innerHTML = '<div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div>'; return; }
  const gIds = new Set(goalsOfMonth().map((g) => g.id));
  const scoped = state.tasks.filter((t) => t.goalIds.some((id) => gIds.has(id)) && matches(t) && (state.who === 'all' || t.owners.includes(state.who)))
    .sort((a, b) => (a.priority === 'High' ? 0 : 1) - (b.priority === 'High' ? 0 : 1) || (a.due || '9999').localeCompare(b.due || '9999'));
  $('#board').classList.toggle('doneopen', state.doneOpen);
  $('#board').innerHTML = TASK_STATUSES.map((s) => {
    const list = scoped.filter((t) => t.status === s);
    const isDone = s === 'Done', folded = isDone && !state.doneOpen;
    const toggle = isDone ? `<div class="fold"><button class="linkbtn" type="button" data-fold="1" aria-expanded="${!folded}" aria-label="${folded ? 'Show' : 'Hide'} done tasks">${folded ? 'Show' : 'Hide'}</button></div>` : '';
    const body = folded ? '' : list.length ? `<ul class="tasks">${list.map((t) => taskRow(t, true)).join('')}</ul>` : `<p class="empty">${readOnly ? 'No tasks in this column.' : 'Drop a task here.'}</p>`;
    return `<section class="col${folded ? ' folded' : ''}" data-drop="status" data-value="${esc(s)}" aria-label="${esc(statusName(s))}">
      <header><span class="micro">${esc(statusName(s))}</span><span class="num">${list.length}</span></header>${toggle}${body}
    </section>`;
  }).join('');
}

function renderWeekly() {
  const box = $('#weekly');
  if (!state.loaded.milestones || !state.loaded.tasks || !state.loaded.goals) { box.innerHTML = '<div class="skeleton"></div>'; return; }
  const mon = bannerWeek();
  const current = mon === weekStart(TODAY);
  const options = dueInWeek(mon); const picked = weekliesOf(mon); const m = picked[0];
  const range = `${fmtShort(mon)} to ${fmtShort(weekEnd(mon))}`;
  const label = `<span class="label">${current ? 'This week’s milestone' : 'Weekly milestone'} / ${esc(range)}</span>`;
  const select = options.length ? `<select class="pick" id="weeklyPick" data-weekly="${mon}" aria-label="Choose the weekly milestone"${weeklyBusy ? ' disabled' : ''}>
      ${picked.length > 1 ? '<option value="" selected disabled>Choose one</option>' : `<option value=""${m ? '' : ' selected'}>${m ? 'No weekly milestone' : 'Choose a milestone'}</option>`}
      ${options.map((o) => `<option value="${esc(o.id)}"${picked.length === 1 && o === m ? ' selected' : ''}>${esc(o.name)}</option>`).join('')}
    </select>` : '';
  const add = `<button class="btn small" type="button" data-addweekly="${mon}">Add milestone</button>`;
  if (!m) {
    box.innerHTML = `<div class="weekly"><div class="what">${label}<h2 style="display:block">No milestone chosen yet</h2>
      <p class="note">${options.length ? 'Choose the one the whole team will work towards.' : 'No milestones are due this week. Add one, or give an existing milestone a due date in this week.'}</p></div>
      <div class="side">${select}<div>${add}</div></div></div>`;
    return;
  }
  const g = goalById(m.goalId);
  const tasks = state.tasks.filter((t) => t.milestoneIds.includes(m.id));
  const doneN = tasks.filter((t) => t.status === 'Done').length;
  /* only daily goals under the milestone's own monthly goal count towards it */
  const days = dailiesInWeek(mon).filter((d) => m.goalId && d.goalId === m.goalId);
  const pct = tasks.length ? Math.round((doneN / tasks.length) * 100) : 0;
  const due = !m.done && m.due < TODAY ? `<span class="due late">Overdue · ${esc(fmtDay(m.due))}</span>` : `<span>${m.due === TODAY ? 'Due today' : `Due ${esc(fmtDay(m.due))}`}</span>`;
  box.innerHTML = `<div class="weekly${m.done ? ' reached' : ''}"><div class="what">${label}
      <h2><button class="check diamond" type="button" data-mdone="${esc(m.id)}" aria-pressed="${m.done}" aria-label="${m.done ? 'Mark not reached' : 'Mark reached'}: ${esc(m.name)}">${ICON_CHECK}</button><span>${esc(m.name)}</span></h2>
      ${g ? `<span class="note">Goal: ${esc(g.name)}</span>` : ''}
      ${picked.length > 1 ? `<p class="warnline">${picked.length} milestones are marked as weekly for this week. Choose one.</p>` : ''}</div>
    <div class="side"><div class="prow"><span class="num">${tasks.length ? `${doneN} of ${tasks.length} tasks done` : 'No tasks linked yet'}</span>${due}</div>
      <div class="track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="Weekly milestone progress"><i style="width:${pct}%"></i></div>
      ${days.length ? `<span class="note num">${days.filter((d) => d.done).length} of ${days.length} daily goals reached</span>` : ''}
      ${select}</div></div>`;
}

/* ---------- daily goals ---------- */
const dailyState = (m) => (m.done ? '<span class="reachedtxt">Reached</span>'
  : isMissed(m) ? '<span class="due late">Missed</span>'
  : m.due === TODAY ? '<span class="due today">Due today</span>' : '');
const dailyCheck = (m) => `<button class="check round" type="button" data-mdone="${esc(m.id)}" aria-pressed="${m.done}" aria-label="${m.done ? 'Mark not reached' : 'Mark reached'}: ${esc(m.name)}">${ICON_CHECK}</button>`;
const catOrder = (list) => [...new Set(list)].sort((a, b) => {
  const at = (c) => (!c ? 999 : CATEGORIES.includes(c) ? CATEGORIES.indexOf(c) : 99);
  return at(a) - at(b) || a.localeCompare(b);
});
const showCats = (list) => catOrder([...list, ...(CATEGORIES.includes(state.catF) ? [state.catF] : [])]).filter(inCat);
const dayTasks = (day, cat) => state.tasks.filter((t) => t.planned === day && t.category === cat);
const dailyFor = (day, cat) => dailiesOn(day).filter((m) => m.category === cat);
const freeCat = (day) => CATEGORIES.find((c) => !dailyFor(day, c).length) || '';

/* today's tasks for the chosen person and category. The status filter never changes these totals, and a shared task counts once. */
function dayCount(day) {
  const inScope = (t) => (state.who === 'all' || t.owners.includes(state.who)) && inCat(t.category);
  const tasks = state.tasks.filter((t) => t.planned === day && inScope(t));
  return { total: tasks.length, done: tasks.filter((t) => t.status === 'Done').length, left: day === TODAY ? state.tasks.filter((t) => isLeft(t) && inScope(t)).length : 0 };
}
function dayHead(day) {
  const n = dayCount(day);
  const scope = [state.who === 'all' ? '' : name(state.who).split(' ')[0], state.catF === 'all' ? '' : state.catF === 'none' ? 'No category' : state.catF].filter(Boolean).join(', ');
  const list = dailiesOn(day), doneN = list.filter((m) => m.done).length;
  const [wd, dd] = fmtDay(day).replace(',', '').split(' ');
  const tabs = [['cat', 'By category'], ['person', 'By person']].map(([k, text]) => `<button class="segbtn" type="button" data-group="${k}" aria-pressed="${state.group === k}">${text}</button>`).join('');
  return `<div class="dayhead${day === TODAY ? '' : ' notday'}${list.some(isMissed) ? ' missed' : ''}">
    <div class="dateblk" aria-hidden="true"><span class="micro">${esc(wd)}</span><b class="num">${esc(dd)}</b></div>
    <div class="what"><span class="micro">${day === TODAY ? 'Today’s goals' : 'Daily goals'}<span class="sr">, ${esc(fmtDay(day))}</span></span>
      <h2 class="num">${list.length ? `${doneN} of ${list.length} reached` : 'No goals set'}</h2></div>
    <div class="what" id="dayTasks"><span class="micro">${day === TODAY ? 'Today’s tasks' : 'Planned tasks'}${scope ? ` / ${esc(scope)}` : ''}<span class="sr">, ${esc(fmtDay(day))}</span></span>
      <div class="dcount"><h2 class="num">${n.total ? `${n.done} of ${n.total} done` : 'No tasks planned'}</h2>${n.left ? `<span class="note num">${n.left} left from earlier</span>` : ''}</div></div>
    <div class="seg" role="group" aria-label="Group today by">${tabs}</div></div>`;
}
function goalBox(m) {
  const tasks = dayTasks(m.due, m.category);
  const doneN = tasks.filter((t) => t.status === 'Done').length;
  return `<div class="dgoalbox${m.done ? ' reached' : ''}"><h3>${dailyCheck(m)}<span>${esc(m.name)}</span></h3>
    <div class="dlinks"><span class="num">${tasks.length ? `${doneN} of ${tasks.length} tasks done` : 'No tasks planned'}</span>${dailyState(m)}${ownerButton('milestones', m)}</div>
    <div class="dlinks"><button class="linkbtn" type="button" data-editdaily="${esc(m.id)}" aria-label="Edit ${esc(m.name)}">Edit</button>
      ${m.url ? `<a href="${esc(m.url)}" target="_blank" rel="noopener">Source</a>` : ''}
      ${state.confirmDelete === m.id
        ? `<span class="confirm">Delete this daily goal? <button class="linkbtn danger" type="button" data-mdelyes="${esc(m.id)}">Delete</button><button class="linkbtn" type="button" data-delno="1">Cancel</button></span>`
        : `<button class="linkbtn" type="button" data-mdel="${esc(m.id)}" aria-label="Delete ${esc(m.name)}">Delete</button>`}</div></div>`;
}
const twoGoals = (goals) => (goals.length > 1 ? `<p class="warnline">${goals.length} goals are set for this category. Keep one.</p>` : '');
const noCat = '<span class="cat nocat">No category</span>';
const leftBlock = (left) => (left.length ? `<div class="left"><span class="micro">Left from earlier</span>${left.map((t) => `<div class="slot" data-task="${esc(t.id)}">${nameButton(t)}<span class="note">Planned for ${esc(fmtDay(t.planned))}</span>
        <span class="planrow"><button class="linkbtn" type="button" data-done="${esc(t.id)}">Mark done</button><button class="linkbtn" type="button" data-today="${esc(t.id)}">Move to today</button><button class="linkbtn" type="button" data-unplan="${esc(t.id)}">Unplan</button>${deleteButton(t)}</span></div>`).join('')}</div>` : '');
const addOther = (day) => (day >= TODAY && freeCat(day) ? `<button class="btn small" type="button" data-adddaily="${day}">Add a goal for another category</button>` : '');

function lanesHtml(day, order) {
  const canPlan = day >= TODAY;
  const mine = (t) => state.who === 'all' || t.owners.includes(state.who);
  const planned = state.tasks.filter((t) => t.planned === day && mine(t));
  const left = day === TODAY ? state.tasks.filter((t) => isLeft(t) && mine(t) && matches(t)) : [];
  const cats = showCats([...(canPlan ? CORE_CATS : []), ...dailiesOn(day).map((m) => m.category), ...planned.map((t) => t.category), ...left.map((t) => t.category)]);
  const lanes = cats.map((cat) => {
    const goals = dailyFor(day, cat);
    const list = planned.filter((t) => t.category === cat).sort((a, b) => (a.status === 'Done') - (b.status === 'Done') || order(a, b));
    const shown = list.filter(matches), late = left.filter((t) => t.category === cat);
    const picks = canPlan && !['doing', 'done'].includes(state.taskF)
      ? state.tasks.filter((t) => t.status !== 'Done' && !t.planned && t.category === cat && (mine(t) || !teamOwners(t).length) && !fullFor(t.owners, day, t.id)).sort(order) : [];
    const goalHtml = goals.length ? goals.map(goalBox).join('') + twoGoals(goals)
      : cat ? `<p class="note">No goal for this day.</p>${canPlan ? `<button class="btn small" type="button" data-adddaily="${day}" data-forcat="${esc(cat)}" aria-label="Add a ${esc(cat)} goal">Add goal</button>` : ''}`
      : '<p class="note">Choose a category to move a task into its lane.</p>';
    const add = canPlan ? `<div class="ladd">${picks.length ? `<select class="pick" data-picklane="1" aria-label="Pick a task for ${esc(cat || 'No category')}"><option value="">Pick a task</option>${picks.map((t) => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('')}</select>` : ''}
        <button class="linkbtn" type="button" data-newlane="${esc(cat)}" aria-label="Add a task for ${esc(cat || 'No category')}">Add task</button></div>` : '';
    return `<article class="lane" aria-label="${esc(cat || 'No category')}"${canPlan ? ` data-drop="lane" data-value="${esc(`${day}|${cat}`)}"` : ''}>
      <div class="lgoal">${catTag(cat) || noCat}${goalHtml}</div>
      <div class="lwork">${shown.length ? `<ul class="tasks">${shown.map((t) => taskRow(t, true, true)).join('')}</ul>`
        : late.length && !list.length ? '' : `<p class="empty">${list.length ? `No planned tasks match this filter. ${list.length} hidden.` : 'No tasks planned.'}</p>`}${leftBlock(late)}${add}</div></article>`;
  }).join('');
  return `<div class="lanes">${lanes || '<p class="note">No goals or tasks for this day.</p>'}${addOther(day)}</div>`;
}
/* by person: goals first, then the people */
function goalListHtml(day) {
  const cats = showCats([...(day >= TODAY ? CORE_CATS : []), ...dailiesOn(day).map((m) => m.category)]);
  const items = cats.map((cat) => {
    const goals = dailyFor(day, cat);
    if (!goals.length && !cat) return '';
    return `<div>${catTag(cat) || noCat}${goals.length ? goals.map(goalBox).join('') + twoGoals(goals)
      : `<p class="note">No goal for this day.</p>${day >= TODAY ? `<button class="linkbtn" type="button" data-adddaily="${day}" data-forcat="${esc(cat)}" aria-label="Add a ${esc(cat)} goal">Add goal</button>` : ''}`}</div>`;
  }).join('');
  return items ? `<section class="glist" aria-label="Daily goals">${items}</section>` : '';
}
/* This week: one row of daily goals per category */
function dailyCell(day, cat) {
  const list = dailyFor(day, cat);
  const body = list.length ? `<ul class="miles">${list.map((m) => `<li class="mile${m.done ? ' done' : ''}">${dailyCheck(m)}<span class="mname">${esc(m.name)}</span>
      <span class="mmeta">${dailyState(m)}${ownerButton('milestones', m)}<button class="linkbtn" type="button" data-editdaily="${esc(m.id)}" aria-label="Edit ${esc(m.name)}">Edit</button></span></li>`).join('')}</ul>${twoGoals(list)}`
    : cat && day >= TODAY ? `<button class="linkbtn" type="button" data-adddaily="${day}" data-forcat="${esc(cat)}" aria-label="Add a ${esc(cat)} goal for ${esc(fmtDay(day))}">Add goal</button>` : '<span class="note">No goal</span>';
  return `<div class="dgoal${day === TODAY ? ' now' : ''}" role="group" aria-label="${esc(`${cat || 'No category'} goal, ${fmtDay(day)}`)}">${body}</div>`;
}
function goalRowsHtml(days, mon) {
  const cats = showCats([...(weekEnd(mon) >= TODAY ? CORE_CATS : []), ...dailiesInWeek(mon).map((m) => m.category)]);
  return cats.map((cat) => `<div class="who">${catTag(cat) || noCat}</div>${days.map((d) => dailyCell(d, cat)).join('')}`).join('');
}
/* the weekly milestone's goal when the category matches, then an open monthly goal in that category. Otherwise you choose. */
function goalFor(day, cat) {
  const week = weekliesOf(weekStart(day))[0];
  if (week && cat && week.category === cat) return week.goalId;
  const g = cat && goalsOfMonth().find((x) => x.area === cat && x.status !== 'Done');
  return g ? g.id : '';
}
function openDaily(day, id, cat) {
  const m = id ? mileById(id) : null;
  state.editDaily = m ? m.id : null; state.dGoalSet = !!m;
  openPanel('dailyForm');
  const pick = m ? m.category : cat || (CATEGORIES.includes(state.catF) && !dailyFor(day, state.catF).length ? state.catF : freeCat(day));
  $('#dailyFormHead').textContent = m ? 'Edit the daily goal' : 'Add a daily goal';
  $('#dSave').textContent = m ? 'Save changes' : 'Add daily goal';
  fillOwners('#dOwner', m ? m.owners : []);
  $('#dName').value = m ? m.name : '';
  $('#dDay').value = m ? m.due : day;
  $('#dCat').innerHTML = catOptions(pick); $('#dCat').value = pick;
  fillDailyGoal(m ? m.goalId : goalFor(day, pick));
  $('#dName').focus();
}
/* goals from any month, so editing never moves a daily goal to another one */
function fillDailyGoal(want) {
  const keep = want === undefined ? $('#dGoal').value : want;
  const goals = [...state.goals].sort((a, b) => (b.month === state.month) - (a.month === state.month));
  $('#dGoal').innerHTML = `<option value="">${goals.length ? 'Choose a monthly goal' : 'Add a goal first'}</option>` + goals.map((g) => `<option value="${esc(g.id)}">${esc(g.name)}</option>`).join('');
  $('#dGoal').value = goals.some((g) => g.id === keep) ? keep : '';
}
function openLaneTask(cat) {
  const daily = dailyFor(state.day, cat)[0];
  const want = daily ? daily.goalId : goalFor(state.day, cat);
  const goalId = goalsOfMonth().some((g) => g.id === want) ? want : null;
  const week = weekliesOf(weekStart(state.day))[0];
  openPanel('taskForm', goalId, { plan: state.day, cat, mile: week && !week.done && goalId && week.goalId === goalId ? week.id : '' });
}

/* every drag has a menu that does the same thing */
function moveSelect(t, days) {
  const open = days.filter((d) => d >= TODAY);
  if (!open.length && !t.planned) return '';
  const groups = Object.entries(TEAM).map(([id, n]) => {
    const first = n.split(' ')[0];
    const owners = ownersForPlan(t, id);
    const opts = open.map((d) => `<option value="${id}|${d}"${fullFor(owners, d, t.id) ? ' disabled' : ''}>${esc(`${first}, ${fmtDay(d)}`)}</option>`).join('');
    return opts ? `<optgroup label="${esc(first)}">${opts}</optgroup>` : '';
  }).join('');
  return `<select class="pick" data-move="${esc(t.id)}" aria-label="Plan ${esc(t.name)}"><option value="">${t.planned ? 'Move' : 'Plan for'}</option>${groups}${t.planned ? '<option value="unplan">Unplan</option>' : ''}</select>`;
}
function taskCard(t, days) {
  const done = t.status === 'Done';
  const ms = mileById(t.milestoneIds[0]);
  const bits = [
    isLeft(t) ? `<span>Left from ${esc(fmtDay(t.planned))}</span>` : '',
    !done && t.due ? dueChip(t).replace('class="due">', 'class="due">Due ') : '',
    t.status === 'Blocked' ? '<span class="isblocked">Blocked</span>' : '',
    t.priority === 'High' && !done ? '<span class="prio">High priority</span>' : '',
    ownerButton('tasks', t),
    ms ? `<span class="mtag">${esc(ms.name)}</span>` : '',
    t.url ? `<a href="${esc(t.url)}" target="_blank" rel="noopener">Source</a>` : '',
    deleteButton(t),
  ].join('');
  return `<li class="tcard${done ? ' done' : ''}" data-task="${esc(t.id)}">
    ${catTag(t.category)}
    <button class="check" type="button" data-done="${esc(t.id)}" aria-pressed="${done}" aria-label="${done ? 'Mark not done' : 'Mark done'}: ${esc(t.name)}">${ICON_CHECK}</button>
    ${nameButton(t)}<span class="more">${bits}</span>${done ? '' : moveSelect(t, days)}</li>`;
}
function traySort(mon) {
  const weekly = new Set(weekliesOf(mon).map((m) => m.id));
  const rank = (t) => (t.milestoneIds.some((id) => weekly.has(id)) ? '0' : '1') + (isLeft(t) || (t.due && t.due < TODAY) ? '0' : '1') + (t.priority === 'High' ? '0' : '1') + (t.due || '9999');
  return (a, b) => rank(a).localeCompare(rank(b)) || a.name.localeCompare(b.name);
}
function trayHtml(days, mon, hideLeft) {
  if (state.taskF === 'done') return '';
  const list = state.tasks.filter((t) => t.status !== 'Done' && matches(t) && (!t.planned || (isLeft(t) && !days.includes(t.planned) && !hideLeft))
    && (state.who === 'all' || !teamOwners(t).length || t.owners.includes(state.who))).sort(traySort(mon));
  const shown = state.trayAll ? list : list.slice(0, TRAY_SHORT);
  return `<section class="tray" data-drop="unplan" data-value="1" aria-label="Not planned yet"><span class="label">Not planned yet / ${list.length}</span>
    ${list.length ? `<ul class="cards">${shown.map((t) => taskCard(t, days)).join('')}</ul>` : `<p class="note">${state.taskF === 'all' && state.who === 'all' && state.catF === 'all' ? 'No open tasks are waiting to be planned. Use Add task to create one.' : 'No unplanned tasks match these filters.'}</p>`}
    ${list.length > TRAY_SHORT ? `<button class="btn small" type="button" data-tray="1">${state.trayAll ? 'Show fewer' : `Show all ${list.length}`}</button>` : ''}</section>`;
}
const dateNav = (kind, text, isNow) => `<div class="datenav"><button class="btn small" type="button" data-nav="${kind}|-1" aria-label="Previous ${kind}">Back</button><b class="num">${esc(text)}</b><button class="btn small" type="button" data-nav="${kind}|1" aria-label="Next ${kind}">Next</button>${isNow ? '' : `<button class="btn small" type="button" data-nav="${kind}|0">${kind === 'day' ? 'Go to today' : 'Go to this week'}</button>`}</div>`;
const planReady = () => state.loaded.tasks && state.loaded.milestones && state.loaded.goals;

function renderToday() {
  if (!planReady()) { $('#today').innerHTML = '<div class="week"><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div></div>'; return; }
  const day = state.day, mon = weekStart(day), canPlan = day >= TODAY;
  const order = traySort(mon);
  const head = dateNav('day', fmtDay(day), day === TODAY) + dayHead(day);
  if (state.group === 'cat') { $('#today').innerHTML = head + lanesHtml(day, order) + trayHtml([day], mon, day === TODAY); return; }
  const leftover = (id) => (day === TODAY ? state.tasks.filter((t) => isLeft(t) && (id === 'none' ? !teamOwners(t).length : t.owners.includes(id)) && matches(t)) : []);
  const ids = state.who === 'all' ? [...Object.keys(TEAM), 'none'] : [state.who];
  const cards = ids.map((id) => {
    const list = plannedOn(id, day).sort((a, b) => (a.status === 'Done') - (b.status === 'Done') || order(a, b));
    const shown = list.filter(matches);
    const left = leftover(id);
    if (id === 'none' && !shown.length && !left.length) return '';
    const n = id === 'none' ? 'No team owner' : name(id);
    const doneN = list.filter((t) => t.status === 'Done').length;
    let slot = '';
    if (canPlan && id !== 'none' && list.length < DAY_LIMIT && !['doing', 'done'].includes(state.taskF)) {
      const picks = state.tasks.filter((t) => t.status !== 'Done' && !t.planned && (!teamOwners(t).length || t.owners.includes(id)) && !fullFor(t.owners, day, t.id)).sort(order);
      slot = `<div class="slot">${picks.length ? `<select class="pick" data-pickfor="${id}" aria-label="Pick a task for ${esc(n)}"><option value="">Pick a task</option>${picks.map((t) => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('')}</select>` : '<span>No unplanned tasks to pick from.</span>'}
        <button class="linkbtn" type="button" data-newfor="${id}">Add a new task</button></div>`;
    }
    const leftHtml = leftBlock(left);
    const over = id !== 'none' && list.length > DAY_LIMIT ? `<p class="empty warnline">${list.length} tasks are planned. The limit is ${DAY_LIMIT}.</p>` : '';
    const drop = canPlan && id !== 'none' ? ` data-drop="plan" data-value="${id}|${day}"` : '';
    return `<article class="person"${drop}><header><h3><span class="avatar" aria-hidden="true">${id === 'none' ? '?' : esc(initials(n))}</span>${esc(n)}</h3><span class="micro num">${doneN} of ${list.length} done</span></header>
      ${shown.length ? `<ul class="tasks">${shown.map((t) => taskRow(t, true)).join('')}</ul>` : `<p class="empty">${list.length ? `No planned tasks match this filter. ${list.length} hidden.` : 'Nothing planned for this day.'}</p>`}${over}${leftHtml}${slot}</article>`;
  }).join('');
  $('#today').innerHTML = head + goalListHtml(day) + `<div class="week">${cards}</div>` + trayHtml([day], mon, day === TODAY);
}

function renderWeek() {
  if (!planReady()) { $('#week').innerHTML = '<div class="skeleton"></div>'; return; }
  const mon = state.weekOf, m = weekliesOf(mon)[0];
  const ids = state.who === 'all' ? [...Object.keys(TEAM), 'none'] : [state.who];
  /* weekend columns appear only when something falls there */
  const needed = (d) => d === TODAY || (m && m.due === d) || dailiesOn(d).length > 0 || state.tasks.some((t) => t.planned === d);
  const all = Array.from({ length: 7 }, (_, i) => addDays(mon, i));
  const days = all.slice(0, needed(all[6]) ? 7 : needed(all[5]) ? 6 : 5);
  const order = traySort(mon);
  const rows = ids.map((id) => {
    const lists = days.map((d) => plannedOn(id, d).filter(matches).sort(order));
    if (id === 'none' && !lists.some((l) => l.length)) return '';
    return `<div class="who">${esc(id === 'none' ? 'No team owner' : name(id).split(' ')[0])}</div>` + days.map((d, i) => {
      const drop = d >= TODAY && id !== 'none' ? ` data-drop="plan" data-value="${id}|${d}"` : '';
      return `<div class="cell${d === TODAY ? ' now' : ''}"${drop} role="group" aria-label="${esc(`${id === 'none' ? 'No team owner' : name(id)}, ${fmtDay(d)}`)}">${lists[i].length ? `<ul class="cards">${lists[i].map((t) => taskCard(t, days)).join('')}</ul>` : ''}</div>`;
    }).join('');
  }).join('');
  let post = '';
  if (m) {
    const at = days.indexOf(m.due);
    post = `<div class="micro dayh">Milestone</div><div class="postrow${m.done ? ' reached' : ''}" style="grid-column:2 / span ${at + 1}" role="img" aria-label="${esc(`${m.name}, due ${fmtDay(m.due)}`)}"><i></i></div>${at + 1 < days.length ? `<div class="rest" style="grid-column:span ${days.length - at - 1}"></div>` : ''}`;
  }
  const head = '<div></div>' + days.map((d) => `<div class="micro dayh${d === TODAY ? ' now' : ''}">${esc(fmtDay(d))}${d === TODAY ? '<br>Today' : ''}</div>`).join('');
  $('#week').innerHTML = dateNav('week', `${fmtShort(mon)} to ${fmtShort(weekEnd(mon))}`, mon === weekStart(TODAY))
    + `<div class="boardwrap"><div class="planner" style="--pw:${160 + days.length * 170}px;grid-template-columns:160px repeat(${days.length}, minmax(0, 1fr))">${post}${head}${goalRowsHtml(days, mon)}${rows}</div></div>` + (weekEnd(mon) >= TODAY ? `<div class="planfoot">${addOther(mon > TODAY ? mon : TODAY)}</div>` : '') + trayHtml(days, mon, false);
}

function renderGoals() {
  if (!state.loaded.goals) { $('#goals').innerHTML = '<div class="skeleton"></div><div class="skeleton"></div>'; return; }
  if (!goalsOfMonth().length) {
    $('#goals').innerHTML = `<div class="notice"><h2>No goals for ${esc(monthLabel(state.month))} yet</h2><p>Pick three to five outcomes the team commits to this month. Each one gets a number if it has one, and the tasks that move it.</p><button class="btn primary" type="button" data-open="goalForm">Add the first goal</button></div>`;
    return;
  }
  const list = visibleGoals();
  if (!list.length) {
    $('#goals').innerHTML = '<div class="notice"><h2>No goals match these filters</h2><p>Try another filter, or clear them to see every goal this month.</p><button class="btn" type="button" data-clearfilters="1">Clear filters</button></div>';
    return;
  }
  $('#goals').innerHTML = list.map((g) => {
    const tasks = state.tasks.filter((t) => t.goalIds.includes(g.id)).sort((a, b) => (a.status === 'Done') - (b.status === 'Done') || (a.due || '9999').localeCompare(b.due || '9999'));
    const shown = new Set(goalTasks(g));
    const rows = tasks.filter((t) => shown.has(t));
    const doneN = tasks.filter((t) => t.status === 'Done').length;
    let pct, big, sub;
    if (g.target) {
      pct = Math.min(100, Math.round((g.current / g.target) * 100));
      big = `${g.current}<small> / ${g.target}</small>`; sub = g.measure || 'progress';
    } else {
      pct = tasks.length ? Math.round((doneN / tasks.length) * 100) : 0;
      big = `${doneN}<small> / ${tasks.length}</small>`; sub = 'tasks done';
    }
    const cls = { 'At risk': 'risk', 'Off track': 'off', 'Done': 'gdone' }[g.status] || '';
    return `<article class="goal ${cls}" data-drop="goal" data-value="${esc(g.id)}">
      <div class="gtop">
        <div class="ghead">${catSelect('g', g, g.area)}
          <select class="gst" data-gstatus="${esc(g.id)}" data-v="${esc(g.status)}" aria-label="Status of ${esc(g.name)}">${GOAL_STATUSES.map((s) => `<option${s === g.status ? ' selected' : ''}>${s}</option>`).join('')}</select></div>
        <h3>${esc(g.name)}</h3>
        <span class="gowner">${ownerButton('goals', g)}</span>
        <div class="progress">
          <div class="prow"><strong class="num">${big}</strong><span>${esc(sub)}</span></div>
          <div class="track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="${esc(g.name)} progress"><i style="width:${pct}%"></i></div>
          ${g.target ? `<label class="curr" for="cur-${esc(g.id)}">Current <input id="cur-${esc(g.id)}" type="number" min="0" step="1" class="num" value="${esc(g.current)}" data-current="${esc(g.id)}"> of ${esc(g.target)}</label>` : ''}
        </div>
      </div>
      ${mileBlock(g)}
      ${rows.length ? `<ul class="tasks">${rows.map((t) => taskRow(t, false)).join('')}</ul>` : `<p class="empty">${tasks.length ? 'No tasks match these filters.' : 'No tasks yet.'}</p>`}
      <div class="gfoot">
        <span class="actions"><button class="btn small" type="button" data-addtask="${esc(g.id)}">Add task</button><button class="btn small" type="button" data-addmile="${esc(g.id)}">Add milestone</button></span>
        ${g.url ? `<a href="${esc(g.url)}" target="_blank" rel="noopener">Open source record</a>` : ''}
      </div>
    </article>`;
  }).join('');
}

function mileRow(m) {
  const tasks = state.tasks.filter((t) => t.milestoneIds.includes(m.id));
  const tDone = tasks.filter((t) => t.status === 'Done').length;
  let due = `<label class="planin">Due <input type="date" id="md-${esc(m.id)}" data-mdue="${esc(m.id)}" aria-label="Due date for ${esc(m.name)}"></label>`;
  if (m.due) due = !m.done && m.due < TODAY ? `<span class="due late">Overdue · ${esc(fmtDay(m.due))}</span>` : m.due === TODAY ? '<span class="due today">Due today</span>' : `<span>${esc(fmtDay(m.due))}</span>`;
  return `<li class="mile${m.done ? ' done' : ''}" data-drop="milestone" data-value="${esc(m.id)}">
      <button class="check diamond" type="button" data-mdone="${esc(m.id)}" aria-pressed="${m.done}" aria-label="${m.done ? 'Mark not reached' : 'Mark reached'}: ${esc(m.name)}">${ICON_CHECK}</button>
      <span class="mname">${esc(m.name)}</span>
      <span class="mmeta">
        ${catSelect('m', m, m.category)}
        ${due}
        <span class="num">${tasks.length ? `${tDone}/${tasks.length} tasks done` : 'No tasks yet'}</span>
        ${m.owners.length ? `<span>${esc(m.owners.map(name).join(', '))}</span>` : ''}
        ${m.due ? (m.weekly ? '<span class="prio">Weekly milestone</span>' : m.done ? '' : `<button class="linkbtn" type="button" data-setweekly="${esc(m.id)}"${weeklyBusy ? ' disabled' : ''}>Make weekly</button>`) : ''}
        ${m.url ? `<a href="${esc(m.url)}" target="_blank" rel="noopener">Source</a>` : ''}
        ${state.confirmDelete === m.id
          ? `<span class="confirm">Delete this milestone? <button class="linkbtn danger" type="button" data-mdelyes="${esc(m.id)}">Delete</button><button class="linkbtn" type="button" data-delno="1">Cancel</button></span>`
          : `<button class="linkbtn" type="button" data-mdel="${esc(m.id)}" aria-label="Delete ${esc(m.name)}">Delete</button>`}
      </span>
    </li>`;
}
function mileBlock(g) {
  const miles = milesOf(g.id);
  const weeks = [];
  const last = addDays(`${shiftMonth(g.month, 1)}-01`, -1);
  for (let mon = weekStart(`${g.month}-01`); mon <= last; mon = addDays(mon, 7)) weeks.push(mon);
  const end = weekEnd(weeks[weeks.length - 1]);
  const items = weeks.map((mon) => {
    const list = miles.filter((m) => inWeek(m.due, mon));
    const now = inWeek(TODAY, mon);
    const past = weekEnd(mon) < TODAY;
    const body = list.length ? `<ul class="miles">${list.map(mileRow).join('')}</ul>`
      : past ? '<p class="gap">No milestone</p>'
      : `<button class="linkbtn gap" type="button" data-addmile="${esc(g.id)}" data-due="${suggestDue(mon, g.month)}" aria-label="Add a milestone for the week of ${esc(fmtShort(mon))}">Add milestone</button>`;
    return `<li class="${now ? 'now' : ''}"><span class="micro wk">${esc(fmtShort(mon))}${now ? ' / This week' : ''}</span>${body}</li>`;
  }).join('');
  const group = (title, list) => (list.length ? `<div class="undated"><span class="micro">${title}</span><ul class="miles">${list.map(mileRow).join('')}</ul></div>` : '');
  const doneN = miles.filter((m) => m.done).length;
  return `<div class="mhead"><span class="micro">Milestones by week</span><span class="micro num">${doneN}/${miles.length} reached</span></div>
    <div class="pathwrap"><ol class="path" style="--weeks:${weeks.length}">${items}</ol>
    ${group('No date yet', miles.filter((m) => !m.due))}${group('Outside this month', miles.filter((m) => m.due && (m.due < weeks[0] || m.due > end)))}</div>`;
}

function renderTabs() {
  for (const v of VIEWS) {
    const key = v[0].toUpperCase() + v.slice(1);
    $(`#tab${key}`).setAttribute('aria-selected', state.view === v);
    $(`#view${key}`).hidden = state.view !== v;
  }
}

function fillSelects() {
  const ownerOpts = '<option value="">No owner</option>' + Object.entries(TEAM).map(([id, n]) => `<option value="${esc(id)}">${esc(n)}</option>`).join('');
  const milestoneOwner = $('#mOwner').value;
  $('#mOwner').innerHTML = ownerOpts; $('#mOwner').value = milestoneOwner;
  const goals = goalsOfMonth().length ? goalsOfMonth() : state.goals;
  const v = $('#tGoal').value;
  $('#tGoal').innerHTML = goals.length ? goals.map((g) => `<option value="${esc(g.id)}">${esc(g.name)}</option>`).join('') : '<option value="">Add a goal first</option>';
  if (v && goals.some((g) => g.id === v)) $('#tGoal').value = v;
  const mv = $('#mGoal').value;
  $('#mGoal').innerHTML = $('#tGoal').innerHTML;
  if (mv && goals.some((g) => g.id === mv)) $('#mGoal').value = mv;
  fillDailyGoal();
  for (const [sel, list] of [['#tCat', CATEGORIES], ['#mCat', CATEGORIES], ['#gArea', goalCats]]) { const c = $(sel).value; $(sel).innerHTML = catOptions('', list); $(sel).value = c; }
  fillMileSelect();
}
function fillMileSelect() {
  const v = $('#tMile').value;
  const miles = milesOf($('#tGoal').value).filter((m) => !m.done || m.id === v);
  $('#tMile').innerHTML = '<option value="">No milestone</option>' + miles.map((m) => `<option value="${esc(m.id)}">${esc(m.name)}</option>`).join('');
  if (v && miles.some((m) => m.id === v)) $('#tMile').value = v;
}

/* keep the agenda on the right day if the page stays open overnight */
function rollDay() {
  const now = isoDay(new Date()); if (now === TODAY) return false;
  if (state.day === TODAY) state.day = now;
  if (state.weekOf === weekStart(TODAY)) state.weekOf = weekStart(now);
  TODAY = now; return true;
}
function render() {
  /* choose the month once the goals have loaded, unless someone already changed it */
  if (!state.monthSet && state.loaded.goals && !state.off) { state.month = pickMonth(); state.monthSet = true; }
  if (!state.month) state.month = monthKey(TODAY);
  if (drag.active) { drag.pending = true; return; }
  rollDay();
  renderSummary(); renderTabs(); renderPeople(); renderFilters(); fillSelects();
  if (state.off) { for (const id of ['#weekly', '#today', '#week', '#board', '#goals']) $(id).innerHTML = ''; fillDetails(); return; }
  renderWeekly(); renderToday(); renderWeek(); renderBoard(); renderGoals(); fillDetails();
  if (readOnly || taskOnly) lockEditingControls();
}

function lockEditingControls() {
  const wrap = $('.wrap');
  if (readOnly) {
    const viewControls = '.tab, [data-nav], [data-tray], [data-fold], [data-who], [data-taskf], [data-clearfilters], [data-group], #prevMonth, #nextMonth, #catFilter, #goalFilter, #openTaskAccess';
    for (const control of wrap.querySelectorAll('button, select, input')) {
      if (!control.matches(viewControls)) control.disabled = true;
    }
    for (const task of wrap.querySelectorAll('[title="Drag to move"]')) task.removeAttribute('title');
  } else {
    const goalControls = '#openDaily, #openMile, #openGoal, [data-open="goalForm"], [data-adddaily], [data-editdaily], [data-addweekly], [data-addmile], [data-setweekly], [data-weekly], [data-mdone], [data-mdel], [data-mdue], [data-gstatus], [data-current], [data-cat^="g|"], [data-cat^="m|"], [data-editowners^="goals|"], [data-editowners^="milestones|"]';
    for (const control of wrap.querySelectorAll(goalControls)) control.disabled = true;
  }
}

/* ---------- sync status + notices ---------- */
function setSync(kind, text) {
  $('#syncDot').className = 'dot' + (kind === 'on' ? ' on' : kind === 'err' ? ' err' : '');
  $('#syncText').textContent = text;
}
function showNotice(html) { const n = $('#notice'); n.innerHTML = html ? `<div class="notice">${html}</div>` : ''; n.hidden = !html; }
let snapshot;
let refreshing = false;
let refreshQueued = false;
let pendingWrites = 0;

function publish(snapshot, repaint = true) {
  TEAM = readOnly
    ? Object.fromEntries(Object.entries(snapshot.people).sort(([, a], [, b]) => a.localeCompare(b)))
    : snapshot.people;
  if (!state.loaded.goals && TEAM[store.get('gt.who')]) state.who = store.get('gt.who');
  if (state.who !== 'all' && !TEAM[state.who]) state.who = 'all';
  for (const kind of Object.keys(PARSERS)) {
    state[kind] = snapshot[kind].map((row) => PARSERS[kind]({ ...row.fields, id: row.id, sourceUrl: row.sourceUrl }));
    state.loaded[kind] = true;
  }
  const activeMilestones = new Set(state.milestones.map((row) => row.id));
  for (const task of state.tasks) task.milestoneIds = task.milestoneIds.filter((id) => activeMilestones.has(id));
  state.off = false;
  showNotice('');
  setSync('on', demo ? 'Demo data · saved in this browser' : `Synced ${new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}${readOnly ? ' · Read-only' : ''}`);
  if (repaint) render();
  if (view.id) loadNotes(view.id);
}

async function refresh() {
  if (refreshing || pendingWrites) { refreshQueued = true; return; }
  refreshing = true;
  try {
    const next = await readPlanning(readOnly);
    if (!pendingWrites && (!snapshot || next.revision >= snapshot.revision)) {
      snapshot = next;
      publish(next);
    }
  } catch (error) {
    if (!snapshot) {
      state.off = true;
      state.loaded = { goals: true, tasks: true, milestones: true };
      showNotice('<h2>Goals &amp; Tasks could not load</h2><p>Check your workspace access and reload to try again.</p>');
      render();
    }
    setSync('err', snapshot ? 'Showing last sync. Workspace did not answer' : 'Workspace unavailable');
  } finally {
    refreshing = false;
    if (refreshQueued && !pendingWrites) { refreshQueued = false; refresh(); }
  }
}

async function write(command) {
  if (readOnly) throw new Error('This board is read-only.');
  pendingWrites++;
  try {
    const next = await changePlanning(command);
    if (!snapshot || next.revision >= snapshot.revision) snapshot = next;
    return next;
  } finally {
    pendingWrites--;
    if (!pendingWrites && refreshQueued) { refreshQueued = false; refresh(); }
  }
}
function writeErrorText(error) {
  return error instanceof Error ? error.message : 'Could not save to the workspace. Try again.';
}

async function setTask(id, props, local, okText) {
  const t = state.tasks.find((x) => x.id === id); if (!t) return false;
  const prev = Object.fromEntries(Object.keys(local).map((k) => [k, t[k]])); Object.assign(t, local); render();
  try { await write({ action: 'update', id: id, fields: props }); toast(okText); refresh(); return true; }
  catch (e) {
    const now = state.tasks.find((x) => x.id === id);
    if (now) for (const k of Object.keys(local)) if (now[k] === local[k]) now[k] = prev[k];
    render(); toast(writeErrorText(e)); return false;
  }
}
function setTaskStatus(id, status) {
  const t = state.tasks.find((x) => x.id === id); if (!t || t.status === status) return;
  return setTask(id, { Status: status }, { status }, status === 'Done' ? 'Marked done' : `Moved to ${statusName(status)}`);
}
function dropTask(id, kind, value) {
  const t = state.tasks.find((x) => x.id === id); if (!t) return;
  if (kind === 'status') return setTaskStatus(id, value);
  if (kind === 'plan') { const [who, day] = value.split('|'); return planTask(id, day, who); }
  if (kind === 'unplan') return unplanTask(id);
  if (kind === 'lane') {
    const at = value.indexOf('|'), day = value.slice(0, at), cat = value.slice(at + 1);
    if (t.planned === day && t.category === cat) return;
    const props = {}, local = {};
    if (t.planned !== day) {
      const problem = planProblem(t.owners, day, id);
      if (problem) { toast(problem); return; }
      Object.assign(props, planProps(day)); local.planned = day;
    }
    if (t.category !== cat) { props.Category = cat || null; local.category = cat; }
    return setTask(id, props, local, `Moved to ${cat || 'No category'}`);
  }
  if (kind === 'goal') {
    if (t.goalIds[0] === value && t.goalIds.length === 1) return;
    const g = goalById(value);
    /* leaving the goal also leaves any milestone of the old goal */
    const keepMile = t.milestoneIds.filter((mid) => (mileById(mid) || {}).goalId === value);
    const props = { Goal: [value] };
    if (keepMile.length !== t.milestoneIds.length) props.Milestone = keepMile.length ? keepMile : null;
    return setTask(id, props, { goalIds: [value], milestoneIds: keepMile }, `Moved to ${g ? g.name : 'goal'}`);
  }
  if (kind === 'milestone') {
    const m = mileById(value); if (!m) return;
    if (t.milestoneIds[0] === value && t.milestoneIds.length === 1) return;
    const props = { Milestone: [value] };
    const local = { milestoneIds: [value] };
    if (m.goalId && !(t.goalIds.length === 1 && t.goalIds[0] === m.goalId)) { props.Goal = [m.goalId]; local.goalIds = [m.goalId]; }
    return setTask(id, props, local, `Added to ${m.name}`);
  }
}

async function setMile(id, props, local, okText) {
  const m = mileById(id); if (!m) return;
  const prev = { ...m }; Object.assign(m, local); render();
  try { await write({ action: 'update', id: id, fields: props }); toast(okText); refresh(); }
  catch (e) { Object.assign(m, prev); render(); toast(writeErrorText(e)); }
}
async function deleteMile(id) {
  const i = state.milestones.findIndex((x) => x.id === id); if (i < 0) return;
  const [m] = state.milestones.splice(i, 1); state.confirmDelete = null;
  const linked = state.tasks.filter((t) => t.milestoneIds.includes(id));
  linked.forEach((t) => { t.milestoneIds = t.milestoneIds.filter((x) => x !== id); });
  render();
  try { await write({ action: 'archive', id }); toast(m.daily ? 'Daily goal deleted. The tasks for that day stay.' : 'Milestone deleted. Its tasks stay on the goal.'); refresh(); }
  catch (e) { state.milestones.splice(i, 0, m); linked.forEach((t) => t.milestoneIds.push(id)); render(); toast(writeErrorText(e)); }
}

/* ---------- drag and drop (pointer events: mouse drag, touch press-and-hold) ---------- */
const drag = { row: null, id: null, pid: null, sx: 0, sy: 0, dx: 0, dy: 0, timer: null, active: false, ghost: null, over: null, pending: false, x: 0, y: 0, raf: 0 };

function beginDrag(x, y) {
  if (!drag.row || !document.body.contains(drag.row)) return cancelDrag();
  const r = drag.row.getBoundingClientRect();
  drag.dx = drag.sx - r.left; drag.dy = drag.sy - r.top;
  drag.ghost = drag.row.cloneNode(true);
  drag.ghost.classList.add('ghost'); drag.ghost.removeAttribute('data-task'); drag.ghost.setAttribute('aria-hidden', 'true');
  drag.ghost.style.width = r.width + 'px';
  document.body.appendChild(drag.ghost);
  drag.row.classList.add('dragging');
  document.body.classList.add('is-dragging');
  drag.active = true;
  if (navigator.vibrate) try { navigator.vibrate(10); } catch {}
  moveDrag(x, y);
}
function moveDrag(x, y) {
  drag.x = x; drag.y = y;
  drag.ghost.style.transform = `translate(${x - drag.dx}px, ${y - drag.dy}px) rotate(1deg)`;
  const hit = document.elementFromPoint(x, y);
  const target = hit && hit.closest('[data-drop]');
  if (target !== drag.over) {
    if (drag.over) drag.over.classList.remove('drop-on');
    drag.over = target;
    if (target) target.classList.add('drop-on');
  }
  if (!drag.raf) drag.raf = requestAnimationFrame(autoScroll);
}
function autoScroll() {
  drag.raf = 0; if (!drag.active) return;
  const edge = 70, h = window.innerHeight; let dy = 0;
  if (drag.y < edge) dy = -Math.ceil((edge - drag.y) / 5); else if (drag.y > h - edge) dy = Math.ceil((drag.y - (h - edge)) / 5);
  const bw = [...document.querySelectorAll('.boardwrap')].find((x) => x.clientWidth); let dx = 0;
  if (bw && bw.scrollWidth > bw.clientWidth) {
    const r = bw.getBoundingClientRect();
    if (drag.x < r.left + 40) dx = -12; else if (drag.x > r.right - 40) dx = 12;
    if (dx) bw.scrollLeft += dx;
  }
  if (dy) window.scrollBy(0, dy);
  if (dy || dx) moveDrag(drag.x, drag.y);
}
function cancelDrag() {
  clearTimeout(drag.timer);
  if (drag.over) drag.over.classList.remove('drop-on');
  if (drag.ghost) drag.ghost.remove();
  if (drag.row) drag.row.classList.remove('dragging');
  document.body.classList.remove('is-dragging');
  const wasActive = drag.active;
  Object.assign(drag, { row: null, id: null, pid: null, active: false, ghost: null, over: null, timer: null });
  if (drag.pending) { drag.pending = false; render(); }
  return wasActive;
}

document.addEventListener('pointerdown', (e) => {
  if (readOnly || e.button !== 0 || drag.row) return;
  const row = e.target.closest('[data-task]'); if (!row) return;
  if (e.target.closest('button:not([data-details]), select, a, input, label')) return;
  Object.assign(drag, { row, id: row.dataset.task, pid: e.pointerId, sx: e.clientX, sy: e.clientY, active: false });
  if (e.pointerType !== 'mouse') drag.timer = setTimeout(() => beginDrag(drag.sx, drag.sy), 320);
});
document.addEventListener('pointermove', (e) => {
  if (!drag.row || e.pointerId !== drag.pid) return;
  if (!drag.active) {
    const d = Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy);
    if (e.pointerType !== 'mouse') { if (d > 10) cancelDrag(); return; }
    if (d < 6) return;
    beginDrag(e.clientX, e.clientY);
  }
  e.preventDefault();
  moveDrag(e.clientX, e.clientY);
});
document.addEventListener('pointerup', (e) => {
  if (!drag.row || e.pointerId !== drag.pid) return;
  const id = drag.id, over = drag.over, active = drag.active;
  cancelDrag();
  if (active) { drag.skip = true; setTimeout(() => { drag.skip = false; }, 0); }
  if (active && over) dropTask(id, over.dataset.drop, over.dataset.value);
});
document.addEventListener('click', (e) => { if (drag.skip) { e.stopPropagation(); e.preventDefault(); } }, true);
document.addEventListener('pointercancel', (e) => { if (drag.row && e.pointerId === drag.pid) cancelDrag(); });
document.addEventListener('touchmove', (e) => { if (drag.active) e.preventDefault(); }, { passive: false });
document.addEventListener('contextmenu', (e) => { if (drag.row) e.preventDefault(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && drag.active) cancelDrag(); });
async function setGoal(id, props, local) {
  const g = state.goals.find((x) => x.id === id); if (!g) return;
  const prev = { ...g }; Object.assign(g, local); render();
  try { await write({ action: 'update', id: id, fields: props }); toast('Goal updated'); refresh(); }
  catch (e) { Object.assign(g, prev); render(); toast(writeErrorText(e)); }
}

/* ---------- events ---------- */
let toastTimer;
function toast(msg) {
  let el = $('.toast');
  if (!el) { el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.textContent = msg; el.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, 2600);
}
function openPanel(id, goalId, pre = {}) {
  for (const p of ['taskForm', 'goalForm', 'mileForm', 'dailyForm']) $('#' + p).hidden = id !== p;
  if (id === 'taskForm') {
    fillSelects();
    if (goalId) { $('#tGoal').value = goalId; fillMileSelect(); }
    if (pre.owner || !$('#tOwner').children.length) {
      const who = pre.owner || state.who;
      fillOwners('#tOwner', TEAM[who] ? [who] : []);
    }
    $('#tPlan').value = pre.plan || '';
    if (pre.cat !== undefined) $('#tCat').value = pre.cat;
    if (pre.mile) $('#tMile').value = pre.mile;
    $('#tName').focus();
  }
  if (id === 'mileForm') { fillSelects(); if (goalId) $('#mGoal').value = goalId; $('#mDue').value = pre.due || ''; $('#mWeekly').checked = !!pre.weekly; $('#mName').focus(); }
  if (id === 'goalForm') { if (!$('#gOwner').children.length) fillOwners('#gOwner'); $('#gName').focus(); }
}
const ownerDialog = $('#ownerDialog');
const findOwnerItem = (kind, id) => state[kind]?.find((item) => item.id === id);
function openOwners(button) {
  const [kind, id] = button.dataset.editowners.split('|');
  const item = findOwnerItem(kind, id); if (!item) return;
  ownerDialog.dataset.editing = button.dataset.editowners; ownerDialog.fromDetails = details.contains(button);
  $('#ownerItem').textContent = item.name;
  $('#ownerError').textContent = '';
  fillOwners('#ownerChoices', item.owners);
  ownerDialog.showModal();
}
$('#cancelOwners').onclick = () => ownerDialog.close();
ownerDialog.addEventListener('cancel', (e) => { if ($('#saveOwners').disabled) e.preventDefault(); });
ownerDialog.addEventListener('close', () => {
  const triggers = document.querySelectorAll(`[data-editowners="${CSS.escape(ownerDialog.dataset.editing)}"]`);
  const trigger = [...triggers].find((button) => button.getClientRects().length && details.contains(button) === ownerDialog.fromDetails);
  (trigger || $('[data-who][aria-pressed="true"]'))?.focus({ preventScroll: true });
});
$('#ownerForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  if ($('#saveOwners').disabled) return;
  const [kind, id] = ownerDialog.dataset.editing.split('|');
  const item = findOwnerItem(kind, id); if (!item) { ownerDialog.close(); return; }
  const owners = selectedOwners('#ownerChoices');
  const added = owners.filter((owner) => !item.owners.includes(owner));
  if (owners.length === item.owners.length && !added.length) { ownerDialog.close(); return; }
  const problem = kind === 'tasks' && item.planned >= TODAY && item.status !== 'Done'
    ? planProblem(added, item.planned, id) : '';
  $('#ownerError').textContent = problem;
  if (problem) return;
  $('#saveOwners').disabled = $('#cancelOwners').disabled = true;
  try {
    await write({ action: 'update', id: id, fields: { Owner: ownerProperty(owners) } });
    const saved = findOwnerItem(kind, id);
    if (saved) saved.owners = owners;
    render(); ownerDialog.close(); toast('Owners saved'); refresh();
  } catch (err) { $('#ownerError').textContent = writeErrorText(err); }
  finally { $('#saveOwners').disabled = $('#cancelOwners').disabled = false; }
});

const deleteDialog = $('#deleteDialog');
const seen = (el) => el.getClientRects().length > 0;
function openDelete(id) {
  const t = state.tasks.find((x) => x.id === id); if (!t) return;
  deleteDialog.dataset.task = id;
  $('#deleteItem').textContent = t.name;
  $('#deleteNote').textContent = `${t.owners.length > 1 ? `This task is shared by ${t.owners.map((o) => name(o).split(' ')[0]).join(', ')}. It will be deleted for everyone. ` : ''}You can restore it from Trash.`;
  $('#deleteError').textContent = '';
  deleteDialog.showModal();
}
$('#cancelDelete').onclick = () => deleteDialog.close();
deleteDialog.addEventListener('cancel', (e) => { if ($('#confirmDelete').disabled) e.preventDefault(); });
/* go back to the button that opened it, or to the current tab once the task is gone */
deleteDialog.addEventListener('close', () => {
  if (document.activeElement && document.activeElement !== document.body && seen(document.activeElement)) return;
  const again = [...document.querySelectorAll(`[data-del="${CSS.escape(deleteDialog.dataset.task)}"]`)].find(seen);
  (again || $('.tab[aria-selected="true"]')).focus({ preventScroll: true });
});
$('#confirmDelete').onclick = async () => {
  if ($('#confirmDelete').disabled) return;
  const id = deleteDialog.dataset.task;
  $('#confirmDelete').disabled = $('#cancelDelete').disabled = true;
  $('#deleteError').textContent = '';
  try {
    await write({ action: 'archive', id });
    state.tasks = state.tasks.filter((x) => x.id !== id);
    render(); deleteDialog.close(); toast('Task deleted'); refresh();
  } catch (err) { $('#deleteError').textContent = writeErrorText(err); }
  finally { $('#confirmDelete').disabled = $('#cancelDelete').disabled = false; }
};

/* ---------- task details panel ---------- */
const details = $('#details');
const view = { id: null, seq: 0 };
const narrow = window.matchMedia('(max-width: 999px)');
const taskById = (id) => state.tasks.find((x) => x.id === id);
const textFields = [...details.querySelectorAll('[data-text]')];
const dateFields = [$('#xDue'), $('#xPlan')];
/* saving redraws the list, so wait until a click has finished or it would be lost */
let pressed = false; const afterClick = [];
const whenIdle = (fn) => { if (pressed) afterClick.push(fn); else fn(); };
document.addEventListener('pointerdown', () => { pressed = true; }, true);
for (const type of ['pointerup', 'pointercancel']) document.addEventListener(type, () => setTimeout(() => { pressed = false; afterClick.splice(0).forEach((fn) => fn()); }, 0), true);

function put(el, html) {
  if (el.lastHtml === html) return;
  const had = el.contains(document.activeElement);
  el.innerHTML = html; el.lastHtml = html;
  if (had) { const next = el.querySelector('select, button'); if (next) next.focus({ preventScroll: true }); }
}
function setValue(el, value) {
  if (el.dataset.dirty || (el === document.activeElement && el.validity.badInput)) return; /* never replace what someone is typing */
  if (el.value !== value) el.value = value;
}
function showError(text) { $('#xErrText').textContent = text; $('#xErr').hidden = !text; }
function fillDetails() {
  document.querySelectorAll('[data-task].viewing').forEach((el) => el.classList.remove('viewing'));
  if (!view.id) return;
  const t = taskById(view.id); if (!t) { hideDetails(); return; }
  document.querySelectorAll(`[data-task="${CSS.escape(t.id)}"]`).forEach((el) => el.classList.add('viewing'));
  for (const el of textFields) setValue(el, t[el.dataset.text]);
  $('#xDue').dataset.duedate = t.id; $('#xPlan').dataset.plandate = t.id;
  setValue($('#xDue'), t.due); setValue($('#xPlan'), t.planned);
  $('#xPlan').disabled = t.status === 'Done';
  put($('#xStatus'), statusSelect(t)); put($('#xCat'), catSelect('t', t, t.category));
  put($('#xOwners'), ownerButton('tasks', t)); put($('#xDel'), deleteButton(t));
  $('#xPrio').value = t.priority;
  const goalId = t.goalIds[0] || '', mileId = t.milestoneIds[0] || '';
  put($('#xGoal'), (goalById(goalId) ? '' : `<option value="${esc(goalId)}" disabled>${goalId ? 'Goal not found' : 'No goal'}</option>`)
    + state.goals.map((g) => `<option value="${esc(g.id)}">${esc(g.name)}${g.month ? ` (${esc(monthLabel(g.month))})` : ''}</option>`).join(''));
  $('#xGoal').value = goalId;
  const miles = milesOf(goalId).filter((m) => !m.done || m.id === mileId);
  const current = mileById(mileId); if (current && !miles.includes(current)) miles.unshift(current);
  put($('#xMile'), '<option value="">No milestone</option>' + (mileId && !current ? `<option value="${esc(mileId)}" disabled>Milestone not found</option>` : '')
    + miles.map((m) => `<option value="${esc(m.id)}">${esc(m.name)}</option>`).join(''));
  $('#xMile').value = mileId;
  for (const [el, url] of [[$('#xLinkOpen'), t.link], [$('#xSource'), t.url]]) { el.hidden = !url; if (url) el.href = url; else el.removeAttribute('href'); }
  const related = state.tasks.filter((x) => x.id !== t.id && (mileId ? x.milestoneIds.includes(mileId) : goalId && x.goalIds.includes(goalId)))
    .sort((a, b) => (a.status === 'Done') - (b.status === 'Done') || byDue(a, b));
  $('#xRelWhy').textContent = !related.length ? `No other tasks share its ${mileId ? 'milestone' : 'goal'}.` : `Same ${mileId ? 'milestone' : 'goal'}${related.length > 6 ? `. Showing 6 of ${related.length}` : ''}`;
  put($('#xRel'), related.slice(0, 6).map((x) => `<li><button class="tname" type="button" data-details="${esc(x.id)}">${esc(x.name)}</button><span>${esc(statusName(x.status))}</span></li>`).join(''));
}
async function saveText(el, id) {
  while (el.saving) await el.saving;
  const t = taskById(id); if (view.id !== id || !t || !el.dataset.dirty) return true;
  const key = el.dataset.text, sent = el.value, value = key === 'link' ? sent.trim() : sent.replace(/\s+/g, ' ').trim();
  if (key === 'name' && !value) { showError('Give the task a name.'); return false; }
  if (key === 'link' && value && !safeUrl(value)) { showError('Links must start with https://'); return false; }
  let ok = true;
  if (value !== t[key]) {
    el.saving = setTask(id, { [{ name: 'Task', blockedBy: 'Blocked by', link: 'Link' }[key]]: value || null }, { [key]: value }, 'Saved');
    ok = await el.saving; el.saving = null;
  }
  if (view.id !== id) return ok;
  if (ok && el.value === sent) delete el.dataset.dirty;
  showError(ok ? '' : 'Not saved. Your text is still here. Try again, or discard it.');
  fillDetails();
  return ok;
}
async function saveAll() {
  const id = view.id; if (!id) return true;
  for (const el of dateFields) if (!(await saveDetailDate(el))) { el.focus(); return false; }
  for (const el of textFields) if (!(await saveText(el, id))) { el.focus(); return false; }
  return true;
}
function discard() { for (const el of [...textFields, ...dateFields]) delete el.dataset.dirty; clearTimeout(dateTimer); showError(''); fillDetails(); }
function setLayout() {
  const open = !!view.id;
  details.hidden = !open; document.body.classList.toggle('paneled', open);
  $('.wrap').inert = open && narrow.matches;
}
narrow.addEventListener('change', setLayout);
function hideDetails() {
  const id = view.id, hadFocus = details.contains(document.activeElement) || document.activeElement === document.body;
  view.id = null; discard(); setLayout();
  if (hadFocus && id) (([...document.querySelectorAll(`.wrap [data-details="${CSS.escape(id)}"]`)].find(seen)) || $('.tab[aria-selected="true"]')).focus({ preventScroll: true });
}
async function closeDetails() { const n = ++view.seq; if (await saveAll() && n === view.seq) hideDetails(); }
async function openDetails(id) {
  const n = ++view.seq;
  if (view.id === id) { details.focus({ preventScroll: true }); return; }
  if (!(await saveAll()) || n !== view.seq || !taskById(id)) return;
  view.id = id; discard(); setLayout();
  details.scrollTop = 0; details.focus({ preventScroll: true });
  loadNotes(id);
}
$('#xClose').onclick = closeDetails;
$('#xDiscard').onclick = () => { discard(); $('#xName').focus(); };
details.addEventListener('input', (e) => { if (e.target.matches('[data-text], input[type="date"]')) e.target.dataset.dirty = '1'; });
details.addEventListener('change', (e) => {
  const el = e.target, id = view.id, t = taskById(id); if (!t) return;
  if (el.dataset.text) whenIdle(() => saveText(el, id));
  else if (el.id === 'xPrio') setTask(id, { Priority: el.value }, { priority: el.value }, 'Priority saved');
  else if (el.id === 'xGoal') dropTask(id, 'goal', el.value);
  else if (el.id === 'xMile') { if (el.value) dropTask(id, 'milestone', el.value); else setTask(id, { Milestone: null }, { milestoneIds: [] }, 'Milestone removed'); }
});
details.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing && e.target.dataset.text) { e.preventDefault(); saveText(e.target, view.id); } });
/* Escape undoes unsaved typing first, then closes the panel */
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || e.isComposing || !view.id || drag.row || !$('#addMenu').hidden || document.querySelector('dialog[open]')) return;
  const el = document.activeElement;
  if (details.contains(el) && el.dataset.dirty) { delete el.dataset.dirty; showError(''); fillDetails(); } else closeDetails();
});

/* Notes are rendered as text and safe links. */
const plain = (s) => s.replace(/(^|[^\\])<\/?[a-z][^>]*>/gi, '$1').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\\([^\w\s])/g, '$1');
function addInline(box, s) {
  for (const part of s.split(/(<b>.*?<\/b>|\*\*.+?\*\*|<date [^>]*>|\[[^\]]+\]\(https:\/\/[^)\s]+\))/)) {
    const bold = part.match(/^(?:<b>(.*)<\/b>|\*\*(.+)\*\*)$/), link = part.match(/^\[([^\]]+)\]\((https:\/\/[^)\s]+)\)$/), date = part.match(/^<date .*?start="(\d{4}-\d\d-\d\d)"/);
    if (bold) { const b = document.createElement('strong'); addInline(b, bold[1] ?? bold[2]); box.append(b); }
    else if (link && safeUrl(link[2])) { const a = document.createElement('a'); a.href = link[2]; a.target = '_blank'; a.rel = 'noopener'; a.textContent = plain(link[1]); box.append(a); }
    else if (date) { const time = part.match(/start-time="([\d:]+)"/); box.append(fmtDay(date[1]) + (time ? `, ${time[1]}` : '')); }
    else if (part) box.append(plain(part));
  }
}
function noteText(text) {
  const p = document.createElement('p');
  p.textContent = text;
  $('#xNotes').replaceChildren(p);
}
function showNotes(body) {
  if (!body.text && !body.cut) { noteText('No notes yet.'); return; }
  const out = []; let pre = null;
  for (const line of body.text.split('\n')) {
    if (/^\s*`{3,}/.test(line)) { if (pre) pre = null; else { pre = document.createElement('pre'); out.push(pre); } continue; }
    if (pre) { pre.append(`${line}\n`); continue; }
    if (!plain(line).trim() && !/<date |<(image|file|video|audio|pdf|embed|bookmark|database|page|folder)\b/.test(line)) continue;
    const el = document.createElement('p');
    if (/^\s*(!\[|<(image|file|video|audio|pdf|embed|bookmark|database|page|folder)\b)/.test(line)) el.textContent = 'There is an attachment or linked page here. Open the source record for the original.';
    else {
      const head = line.match(/^\s*#{1,4}\s+(.*)/), todo = line.match(/^\s*[-*] \[([ x])\]\s+(.*)/), item = line.match(/^\s*[-*]\s+(.*)/);
      if (head) { const b = document.createElement('strong'); addInline(b, head[1]); el.append(b); }
      else if (todo) { el.className = 'li'; addInline(el, `${todo[1] === 'x' ? 'Done: ' : 'To do: '}${todo[2]}`); }
      else if (item) { el.className = 'li'; addInline(el, item[1]); }
      else addInline(el, line.trim());
    }
    out.push(el);
  }
  if (body.cut) { const more = document.createElement('p'); more.textContent = 'Some notes aren’t shown. Open the source record for the original.'; out.push(more); }
  $('#xNotes').replaceChildren(...out);
}
function loadNotes(id) {
  const record = snapshot?.tasks.find((task) => task.id === id);
  showNotes({ text: record?.notes ?? '', cut: record?.notesTruncated ?? false });
}

function showTrash() {
  const items = $('#trashItems');
  items.replaceChildren();
  const archive = (snapshot?.archive ?? []).filter(({ kind }) => !taskOnly || kind === 'tasks');
  if (!archive.length) {
    const empty = document.createElement('p');
    empty.textContent = 'Trash is empty.';
    items.append(empty);
    return;
  }
  for (const { record, kind } of archive) {
    const row = document.createElement('p');
    row.className = 'trash-row';
    const title = document.createElement('span');
    title.textContent = record.fields[kind === 'tasks' ? 'Task' : 'Milestone'] || 'Untitled item';
    const button = document.createElement('button');
    button.className = 'btn small';
    button.type = 'button';
    button.textContent = 'Restore';
    button.setAttribute('aria-label', 'Restore ' + title.textContent);
    button.onclick = async () => {
      button.disabled = true;
      try {
        await write({ action: 'restore', id: record.id });
        publish(snapshot);
        showTrash();
        toast('Restored');
      } catch (error) { button.disabled = false; toast(writeErrorText(error)); }
    };
    row.append(title, button);
    items.append(row);
  }
}
$('#openTrash').onclick = () => { showTrash(); $('#planningTrash').showModal(); };

function toggleAdd(open) {
  $('#addMenu').hidden = !open;
  $('#openAdd').setAttribute('aria-expanded', String(open));
}
document.addEventListener('click', (e) => { if (!e.target.closest('#openAdd')) toggleAdd(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#addMenu').hidden) { toggleAdd(false); $('#openAdd').focus(); } });
$('#addWrap').addEventListener('focusout', (e) => { if (e.relatedTarget && !$('#addWrap').contains(e.relatedTarget)) toggleAdd(false); });

document.addEventListener('click', async (e) => {
  const el = e.target.closest('button, [data-who]'); if (!el) return;
  if (el.classList.contains('tab')) { state.view = el.id.slice(3).toLowerCase(); store.set('gt.view2', state.view); render(); }
  else if (el.dataset.nav) {
    const [kind, n] = el.dataset.nav.split('|');
    if (kind === 'day') state.day = n === '0' ? TODAY : addDays(state.day, Number(n));
    else state.weekOf = n === '0' ? weekStart(TODAY) : addDays(state.weekOf, Number(n) * 7);
    render();
    const again = document.querySelector(`[data-nav="${el.dataset.nav}"]`) || document.querySelector(`[data-nav="${kind}|1"]`); if (again) again.focus({ preventScroll: true });
  }
  else if (el.dataset.details) openDetails(el.dataset.details);
  else if (el.dataset.tray) { state.trayAll = !state.trayAll; render(); }
  else if (el.dataset.today) planTask(el.dataset.today, TODAY);
  else if (el.dataset.unplan) unplanTask(el.dataset.unplan);
  else if (el.dataset.newfor) openPanel('taskForm', null, { owner: el.dataset.newfor, plan: state.day });
  else if (el.dataset.addweekly) openPanel('mileForm', null, { due: suggestDue(el.dataset.addweekly), weekly: true });
  else if (el.dataset.setweekly) { const m = mileById(el.dataset.setweekly); if (m && m.due) setWeekly(m.id, weekStart(m.due)); }
  else if (el.id === 'openAdd') toggleAdd($('#addMenu').hidden);
  else if (el.dataset.fold) { state.doneOpen = !state.doneOpen; store.set('gt.doneOpen', state.doneOpen ? '1' : '0'); render(); $('[data-fold]').focus({ preventScroll: true }); }
  else if (el.dataset.who || el.dataset.taskf) {
    const [attr, key, value] = el.dataset.who ? ['who', 'who', el.dataset.who] : ['taskf', 'taskF', el.dataset.taskf];
    state[key] = value; store.set(`gt.${key}`, value); state.trayAll = false; render();
    const again = document.querySelector(`[data-${attr}="${CSS.escape(value)}"]`); if (again) again.focus({ preventScroll: true });
  }
  else if (el.dataset.clearfilters) {
    for (const key of activeFilters()) { state[key] = 'all'; store.set(`gt.${key}`, 'all'); }
    render();
    $('[data-who="all"]').focus({ preventScroll: true });
  }
  else if (el.id === 'prevMonth') { state.month = shiftMonth(state.month, -1); state.monthSet = true; render(); }
  else if (el.id === 'nextMonth') { state.month = shiftMonth(state.month, 1); state.monthSet = true; render(); }
  else if (el.id === 'openTask') openPanel('taskForm');
  else if (el.id === 'openDaily') openDaily((state.view === 'today' && state.day >= TODAY ? state.day : state.view === 'week' && state.weekOf > TODAY ? state.weekOf : TODAY));
  else if (el.dataset.adddaily) openDaily(el.dataset.adddaily, null, el.dataset.forcat);
  else if (el.dataset.newlane !== undefined) openLaneTask(el.dataset.newlane);
  else if (el.dataset.group) {
    state.group = el.dataset.group; store.set('gt.group', state.group); state.confirmDelete = null; render();
    const again = document.querySelector(`[data-group="${state.group}"]`); if (again) again.focus({ preventScroll: true });
  }
  else if (el.dataset.editdaily) openDaily('', el.dataset.editdaily);
  else if (el.dataset.editowners) openOwners(el);
  else if (el.id === 'openMile') openPanel('mileForm');
  else if (el.dataset.addmile) openPanel('mileForm', el.dataset.addmile, { due: el.dataset.due });
  else if (el.dataset.mdone) { const m = mileById(el.dataset.mdone); if (m) setMile(m.id, { Done: m.done ? '__NO__' : '__YES__' }, { done: !m.done }, `${m.daily ? 'Daily goal' : 'Milestone'} ${m.done ? 'reopened' : 'reached'}`); }
  else if (el.dataset.mdel) { state.confirmDelete = el.dataset.mdel; render(); const yes = document.querySelector(`[data-mdelyes="${CSS.escape(el.dataset.mdel)}"]`); if (yes) yes.focus(); }
  else if (el.dataset.mdelyes) deleteMile(el.dataset.mdelyes);
  else if (el.id === 'openGoal' || el.dataset.open === 'goalForm') openPanel('goalForm');
  else if (el.dataset.addtask) openPanel('taskForm', el.dataset.addtask);
  else if (el.dataset.close) $('#' + el.dataset.close).hidden = true;
  else if (el.dataset.del) openDelete(el.dataset.del);
  else if (el.dataset.delno) { state.confirmDelete = null; render(); }
  else if (el.dataset.done) { const t = state.tasks.find((x) => x.id === el.dataset.done); if (t) setTaskStatus(t.id, t.status === 'Done' ? 'To do' : 'Done'); }

});

document.addEventListener('change', (e) => {
  const el = e.target;
  if (el.dataset.status) setTaskStatus(el.dataset.status, el.value);
  else if (el.dataset.cat) { const [kind, id] = el.dataset.cat.split('|'); setCategory(kind, id, el.value); }
  else if (el.dataset.picklane) { if (el.value) planTask(el.value, state.day); }
  else if (el.id === 'dGoal') state.dGoalSet = true;
  else if (el.id === 'dCat') { if (!state.dGoalSet) fillDailyGoal(goalFor($('#dDay').value || TODAY, el.value)); }
  else if (el.id === 'catFilter') { state.catF = el.value; store.set('gt.catF', el.value); state.trayAll = false; render(); }
  else if (el.id === 'goalFilter') { state.goalF = el.value; store.set('gt.goalF', el.value); render(); }
  else if (el.dataset.weekly) setWeekly(el.value, el.dataset.weekly);
  else if (el.dataset.pickfor) { if (el.value) planTask(el.value, state.day, el.dataset.pickfor); }
  else if (el.dataset.move) { if (el.value === 'unplan') unplanTask(el.dataset.move); else if (el.value) { const [who, day] = el.value.split('|'); planTask(el.dataset.move, day, who); } }
  else if (el.id === 'tGoal') fillMileSelect();
  else if (el.dataset.gstatus) setGoal(el.dataset.gstatus, { Status: el.value }, { status: el.value });
  else if (el.dataset.current) { const n = Number(el.value); if (Number.isFinite(n) && n >= 0) setGoal(el.dataset.current, { Current: n }, { current: n }); }
});

/* date fields save after a short pause, or when you leave them, so a half-typed date is not saved */
let dateTimer;
async function saveDetailDate(el) {
  while (el.saving) await el.saving;
  const t = taskById(view.id);
  if (!t || !el.dataset.dirty) return true;
  const due = el === $('#xDue');
  const key = due ? 'due' : 'planned';
  const value = el.value;
  if (el.validity.badInput || (value && !/^20\d\d-\d\d-\d\d$/.test(value))) {
    showError('Enter a complete date.');
    return false;
  }
  if (value === t[key]) { delete el.dataset.dirty; return true; }
  const problem = !due && value ? planProblem(t.owners, value, t.id) : '';
  if (problem) { showError(problem); return false; }
  const props = due
    ? { 'date:Due:start': value || null, 'date:Due:end': null, 'date:Due:is_datetime': 0 }
    : planProps(value);
  const label = due ? 'Due date' : 'Planned date';
  el.saving = setTask(t.id, props, { [key]: value }, label + (value ? ' saved' : ' removed'));
  const ok = await el.saving;
  el.saving = null;
  if (view.id === t.id) {
    if (ok && el.value === value) delete el.dataset.dirty;
    showError(ok ? '' : 'Date not saved. Try again, or discard the edit.');
  }
  return ok;
}
function saveDate(el) {
  clearTimeout(dateTimer);
  if (details.contains(el)) return saveDetailDate(el);
  if (el.dataset.plandate) {
    const t = taskById(el.dataset.plandate);
    if (!t || el.value === t.planned || el.validity.badInput) return;
    if (el.value) return planTask(t.id, el.value);
    return unplanTask(t.id);
  }
  if (el.dataset.mdue && /^20/.test(el.value)) {
    const m = mileById(el.dataset.mdue);
    if (m && m.due !== el.value) return setMile(m.id, { 'date:Due:start': el.value, 'date:Due:is_datetime': 0 }, { due: el.value }, 'Due date set');
  }
}
document.addEventListener('change', (e) => {
  const el = e.target; if (!el.matches('[data-plandate], [data-duedate], [data-mdue]')) return;
  clearTimeout(dateTimer);
  if (el.value && (!/^20/.test(el.value) || (el.dataset.plandate && el.value < TODAY))) return; /* still typing; checked again on leaving the field */
  dateTimer = setTimeout(() => { if (el.isConnected) saveDate(el); }, 900);
});
document.addEventListener('focusout', (e) => { if (e.target.matches && e.target.matches('[data-plandate], [data-duedate], [data-mdue]') && e.target.isConnected) { const el = e.target; whenIdle(() => { if (el.isConnected) saveDate(el); }); } });
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('[data-plandate], [data-duedate], [data-mdue]')) e.target.blur(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && isoDay(new Date()) !== TODAY) render(); });
setInterval(() => { if (isoDay(new Date()) !== TODAY) render(); }, 60 * 1000);

$('#tForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const goalId = $('#tGoal').value; const title = $('#tName').value.trim();
  if (!title || !goalId) { toast(goalId ? 'Give the task a name.' : 'Add a goal first.'); return; }
  const props = { Task: title, Goal: [goalId], Status: 'To do', Priority: $('#tPrio').value };
  const owners = selectedOwners('#tOwner');
  if (owners.length) props.Owner = ownerProperty(owners);
  if ($('#tDue').value) { props['date:Due:start'] = $('#tDue').value; props['date:Due:is_datetime'] = 0; }
  const link = $('#tLink').value.trim(); if (link) { if (!safeUrl(link)) { toast('Links must start with https://'); return; } props.Link = link; }
  if ($('#tCat').value) props.Category = $('#tCat').value;
  if ($('#tMile').value) props.Milestone = [$('#tMile').value];
  const plan = $('#tPlan').value;
  if (plan) {
    const problem = planProblem(owners, plan);
    if (problem) { toast(problem); return; }
    props['date:Planned for:start'] = plan; props['date:Planned for:is_datetime'] = 0;
  }
  $('#tSave').disabled = true; $('#tNote').textContent = 'Saving…';
  try {
    await write({ action: 'create', kind: 'tasks', fields: props });
    toast(addedText('Task', matches({ status: 'To do', planned: plan, category: $('#tCat').value }) && (state.who === 'all' || owners.includes(state.who)) && (state.view !== 'goals' || goalMatches(goalById(goalId) || {})))); $('#tForm').reset(); $('#tOwner').replaceChildren(); $('#taskForm').hidden = true; refresh();
  } catch (err) { toast(writeErrorText(err)); }
  finally { $('#tSave').disabled = false; $('#tNote').textContent = 'Saves in this workspace.'; }
});

$('#mForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const title = $('#mName').value.trim(); const goalId = $('#mGoal').value;
  if (!title || !goalId) { toast(goalId ? 'Give the milestone a name.' : 'Add a goal first.'); return; }
  const weekly = $('#mWeekly').checked, due = $('#mDue').value;
  if (weekly && !due) { toast('A weekly milestone needs a due date.'); return; }
  const props = { Milestone: title, Goal: [goalId], Done: '__NO__', Weekly: weekly ? '__YES__' : '__NO__' };
  if ($('#mDue').value) { props['date:Due:start'] = $('#mDue').value; props['date:Due:is_datetime'] = 0; }
  if ($('#mCat').value) props.Category = $('#mCat').value;
  if ($('#mOwner').value) props.Owner = [userRef($('#mOwner').value)];
  $('#mSave').disabled = true; $('#mNote').textContent = 'Saving…';
  try {
    await write({ action: 'create', kind: 'milestones', fields: props, week: weekly ? [weekStart(due), weekEnd(weekStart(due))] : undefined });
    $('#mForm').reset(); $('#mileForm').hidden = true; toast('Milestone added');
    if (weekly) publish(snapshot);
    else { state.view = 'goals'; store.set('gt.view2', 'goals'); }
    render(); refresh();
  } catch (err) { toast(writeErrorText(err)); }
  finally { $('#mSave').disabled = false; $('#mNote').textContent = 'Saves in this workspace.'; }
});

$('#dForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = state.editDaily, title = $('#dName').value.trim(), day = $('#dDay').value, goalId = $('#dGoal').value, category = $('#dCat').value;
  if (!title || !goalId) { toast(goalId ? 'Write the result you want by the end of the day.' : 'Choose a monthly goal.'); return; }
  if (!category) { toast('Choose a category.'); return; }
  if (!/^20\d\d-\d\d-\d\d$/.test(day)) { toast('Pick a day.'); return; }
  if (dailyFor(day, category).some((m) => m.id !== id)) { toast(`${category} already has a goal for ${fmtDay(day)}. Edit that one instead.`); return; }
  const props = { Milestone: title, Goal: [goalId], 'date:Due:start': day, 'date:Due:is_datetime': 0 };
  const owners = selectedOwners('#dOwner');
  const oldOwners = mileById(id)?.owners || [];
  const ownersChanged = oldOwners.length !== owners.length || owners.some((owner) => !oldOwners.includes(owner));
  if (ownersChanged) props.Owner = ownerProperty(owners);
  const note = $('#dNote').textContent;
  $('#dSave').disabled = true; $('#dNote').textContent = 'Saving…';
  try {
    if (id) {
      await write({ action: 'update', id: id, fields: { ...props, Category: category || null } });
      const m = mileById(id); if (m) Object.assign(m, { name: title, goalId, due: day, category, ...(ownersChanged ? { owners } : {}) });
    } else {
      await write({ action: 'create', kind: 'milestones', fields: { ...props, Done: '__NO__', Weekly: '__NO__', Daily: '__YES__', ...(category ? { Category: category } : {}) } });
    }
    $('#dForm').reset(); $('#dailyForm').hidden = true; state.editDaily = null;
    toast(id ? 'Daily goal saved' : 'Daily goal added'); render(); refresh();
  } catch (err) { toast(writeErrorText(err)); }
  finally { $('#dSave').disabled = false; $('#dNote').textContent = note; }
});

$('#gForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const title = $('#gName').value.trim(); if (!title) return;
  const props = { Goal: title, Status: 'On track', 'date:Month:start': `${state.month}-01`, 'date:Month:is_datetime': 0, Current: 0 };
  if ($('#gArea').value) props.Area = $('#gArea').value;
  const owners = selectedOwners('#gOwner');
  if (owners.length) props.Owner = ownerProperty(owners);
  const tgt = $('#gTarget').value; if (tgt !== '') props.Target = Number(tgt);
  const m = $('#gMeasure').value.trim(); if (m) props.Measure = m;
  $('#gSave').disabled = true; $('#gNote').textContent = 'Saving…';
  try {
    await write({ action: 'create', kind: 'goals', fields: props });
    toast(addedText('Goal', state.taskF === 'all' && inCat($('#gArea').value) && ['all', 'On track'].includes(state.goalF) && (state.who === 'all' || owners.includes(state.who)))); $('#gForm').reset(); $('#goalForm').hidden = true; state.view = 'goals'; refresh();
  } catch (err) { toast(writeErrorText(err)); }
  finally { $('#gSave').disabled = false; $('#gNote').textContent = 'Saves in this workspace.'; }
});

/* ---------- boot ---------- */
function configureTaskAccess() {
  if (!taskEditorEmail || !supabase) return;
  const open = $('#openTaskAccess');
  const lock = $('#lockTaskAccess');
  const dialog = $('#taskAccessDialog');
  const form = $('#taskAccessForm');
  const code = $('#taskAccessCode');
  const error = $('#taskAccessError');
  const cancel = $('#cancelTaskAccess');
  const submit = form.querySelector('[type=submit]');
  open.hidden = !readOnly;
  lock.hidden = !taskOnly;

  open.onclick = () => {
    form.reset();
    error.hidden = true;
    dialog.showModal();
  };
  cancel.onclick = () => dialog.close();
  dialog.addEventListener('cancel', (event) => { if (submit.disabled) event.preventDefault(); });
  dialog.addEventListener('close', () => form.reset());
  form.onsubmit = async (event) => {
    event.preventDefault();
    if (submit.disabled) return;
    error.hidden = true;
    submit.disabled = cancel.disabled = code.disabled = true;
    try {
      const { error: authError } = await supabase.auth.signInWithPassword({ email: taskEditorEmail, password: code.value.trim() });
      if (authError) throw authError;
      const url = new URL(location.href);
      url.searchParams.set('view', state.view);
      location.replace(url);
    } catch (failure) {
      error.textContent = failure.status === 429 ? 'Too many attempts. Try again in a minute.' : 'Could not start editing. Check the team edit code and try again.';
      error.hidden = false;
    } finally {
      submit.disabled = cancel.disabled = code.disabled = false;
      code.value = '';
    }
  };
  lock.onclick = async () => {
    lock.disabled = true;
    const { error: authError } = await supabase.auth.signOut({ scope: 'local' });
    if (authError) {
      lock.disabled = false;
      toast('Could not lock editing. Try again.');
    }
  };
}

render();

if (demo) {
  await refresh();
  window.addEventListener('storage', (event) => { if (event.key === 'muzmesh-planning-v1') refresh(); });
} else if (supabase) {
  const { data: { session } } = await supabase.auth.getSession();
  if (import.meta.env.VITE_PUBLIC_TASKS === 'true') {
    const membership = session && await supabase.from('workspace_members').select('user_id').eq('user_id', session.user.id).maybeSingle();
    if (session && taskEditorEmail && !membership?.data) {
      const grant = await supabase.from('planning_task_editors').select('user_id').eq('user_id', session.user.id).maybeSingle();
      taskOnly = Boolean(grant.data);
    }
    readOnly = !membership?.data && !taskOnly;
  }
  if (!session && !readOnly) window.location.replace('/?next=goals');
  else {
    if (readOnly) {
      document.body.classList.add('public-board');
      $('.intro .lead').textContent = 'What we’re aiming for this month, this week’s milestone, today’s goals and what each of us is doing. The public board updates from the team workspace.';
      $('#openTrash').hidden = true;
      lockEditingControls();
    }
    configureTaskAccess();
    await refresh();
    const timer = setInterval(refresh, 60_000);
    window.addEventListener('focus', refresh);
    supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        clearInterval(timer);
        window.location.reload();
      }
    });
  }
} else {
  state.off = true;
  state.loaded = { goals: true, tasks: true, milestones: true };
  render();
  setSync('err', 'Workspace setup required');
  showNotice('<h2>Workspace setup required</h2><p>Return to the Tools Hub to check the connection.</p>');
}
