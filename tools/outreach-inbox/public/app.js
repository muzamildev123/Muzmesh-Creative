
const exampleLeads = [
  {id:'northline', name:'Northline Studio', reason:'Follow-up overdue', relation:'Past client · Contacted', next:'Ask if the landing page is still on their roadmap.', last:'Sent a shortlist of landing-page options last week.', subject:'Quick check-in about the landing page', email:'Hi Alex, is the landing page still on your roadmap? Happy to pick up where we left off if the timing works.', action:'Log follow-up'},
  {id:'fern', name:'Fern & Finch', reason:'First outreach', relation:'Warm referral · To contact', next:'Ask about their launch timeline.', last:'Introduced by a former client.', subject:'Quick intro about your launch', email:'Hi Sam, I heard you’re planning a launch. Would it help to compare notes on the timing and what you need for the site?', action:'Log first outreach'},
  {id:'fieldwork', name:'Fieldwork Co.', reason:'First outreach', relation:'Past client · To contact', next:'Check whether the site refresh is still on the list.', last:'Wrapped up the original site last quarter.', subject:'Checking in on the site refresh', email:'Hi Casey, is the site refresh still on your list? I’d be happy to talk through what to tackle first.', action:'Log first outreach'},
  {id:'beacon', name:'Beacon Works', reason:'Follow-up in 3 days', relation:'New lead · Contacted', next:'Check in after they review the scope.', last:'Sent the initial scope.', subject:'Any questions about the scope?', email:'Hi Taylor, checking whether you had any questions about the scope I sent over.', waiting:true}
];
const storageKey = 'muzmesh-outreach-demo-v1';
let leads = structuredClone(exampleLeads);
let previousChange;
let remote = false;
let pending = location.protocol !== 'file:';
try {
  const stored = localStorage.getItem(storageKey);
  if (stored) leads = JSON.parse(stored);
} catch {
  // A restrictive browser can still run the demo for the current visit.
}

const byId = id => document.getElementById(id);
const status = document.querySelector('.status');
let active = leads.find(lead => !lead.waiting) || leads[0];
function renderQueue(container, entries, emptyText) {
  container.replaceChildren();
  if (!entries.length) {
    const message = document.createElement('p');
    message.className = 'empty';
    message.textContent = emptyText;
    container.append(message);
  }
  for (const lead of entries) {
    const row = document.createElement('button');
    const name = document.createElement('strong');
    const reason = document.createElement('small');
    row.type = 'button';
    row.className = 'row';
    row.setAttribute('aria-pressed', lead === active);
    name.textContent = lead.name;
    reason.textContent = lead.reason;
    row.append(name,reason);
    row.addEventListener('click', () => {
      active = lead;
      status.textContent = '';
      render();
      document.querySelector('.row[aria-pressed=true]').focus();
    });
    container.append(row);
  }
}
function render() {
  const ready = leads.filter(lead => !lead.waiting);
  byId('count').textContent = ready.length
    ? ready.length + (ready.length === 1 ? ' action ready' : ' actions ready')
    : 'Queue complete';
  renderQueue(byId('ready'),ready,'You’re caught up.');
  renderQueue(byId('waiting'),leads.filter(lead => lead.waiting),'No leads waiting.');
  for (const field of ['name','next','last','subject','email']) {
    byId(field).textContent = active[field];
  }
  byId('relationship').textContent = active.relation;
  byId('log').hidden = Boolean(active.waiting);
  byId('log').disabled = pending;
  byId('undo').hidden = !previousChange || remote;
  byId('reset').hidden = remote;
  byId('log').textContent = active.action?.replace('Log ', 'Log my ') || '';
}
byId('copy').addEventListener('click',async () => {
  try {
    await navigator.clipboard.writeText(active.subject + '\n\n' + active.email);
    status.textContent = 'Sample draft copied.';
  } catch {
    status.textContent = 'Select the sample draft to copy it.';
  }
});
function persist() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(leads));
  } catch {
    return false;
  }
  return true;
}

function focusSelection() {
  document.querySelector('.row[aria-pressed=true]')?.focus();
}

byId('log').addEventListener('click', async () => {
  if (pending || active.waiting) return;
  const completed = active;
  const before = { ...completed, waiting: Boolean(completed.waiting) };
  if (remote) {
    pending = true;
    render();
    try {
      const response = await fetch('/api/demo', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({lead:completed.id})
      });
      if (!response.ok) throw new Error('Save failed');
    } catch {
      status.textContent = 'The Notion demo could not save the follow-up. Try again.';
      return;
    } finally {
      pending = false;
      render();
    }
  }
  completed.last = 'Outreach logged just now (demo).';
  completed.relation = completed.relation.replace('To contact','Contacted');
  completed.reason = 'Follow-up in 4 days';
  completed.waiting = true;
  completed.next = 'Follow up if there’s no reply.';
  if (!remote) previousChange = { lead:completed, before };
  active = leads.find(lead => !lead.waiting) || completed;
  const saved = remote || persist();
  status.textContent = completed.name + ' moved to Waiting.' + (saved ? '' : ' This browser blocked local storage.');
  render();
  focusSelection();
});

byId('undo').addEventListener('click', () => {
  Object.assign(previousChange.lead, previousChange.before);
  active = previousChange.lead;
  previousChange = undefined;
  persist();
  render();
  status.textContent = 'Outreach log undone.';
  focusSelection();
});

byId('reset').addEventListener('click', () => {
  leads = structuredClone(exampleLeads);
  active = leads[0];
  previousChange = undefined;
  persist();
  render();
  status.textContent = 'Sample leads restored.';
  focusSelection();
});

async function connectDemoData() {
  try {
    const response = await fetch('/api/demo');
    if (response.status === 404) return;
    if (!response.ok) throw new Error('Shared data unavailable');
    const data = await response.json();
    if (data.mode !== 'notion-demo') return;
    const contacted = new Set(data.contacted);
    leads = structuredClone(exampleLeads);
    for (const lead of leads) {
      if (contacted.has(lead.id)) {
        lead.waiting = true;
        lead.reason = 'Follow-up in 4 days';
        lead.next = 'Follow up if there’s no reply.';
        lead.last = 'Outreach logged in the Notion demo.';
        lead.relation = lead.relation.replace('To contact','Contacted');
      }
    }
    active = leads.find(lead => !lead.waiting) || leads[0];
    remote = true;
    byId('mode').textContent = 'Demo · Notion connected';
    byId('mode').parentElement.dataset.connected = '';
    byId('storage-note').textContent = 'Changes save to a dedicated fictional Notion demo. Emails are never sent.';
  } catch {
    status.textContent = 'Shared demo data is unavailable. Changes will stay in this browser.';
  } finally {
    pending = false;
    render();
  }
}
render();
if (pending) connectDemoData();
