// Dev-server only. /__lab/remove: the Lab bar's Edit mode removes a version,
// dial option or combo from the lab (src/lab/removed.json; an agent deletes
// the code later) or restores everything for a section.
// /__lab/pick: lets the Lab bar's "Pick this" button record a pick in
// src/lab/decisions.json (status "picked", with the mix, link, who and when)
// and add a line to the MuzMesh context log so any agent sees it (skipped
// for requests with the header x-lab-test: 1, which tests must send). Never part
// of a build: Astro calls astro:server:setup only for `astro dev`.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execFile, execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { homedir } from 'node:os';

const web = new URL('..', import.meta.url).pathname;
const file = join(web, 'src/lab/decisions.json');
const removedFile = join(web, 'src/lab/removed.json');
const contextCli = join(homedir(), 'Library/Application Support/MuzMesh/supabase-context/context');

// Looked up once: running git from inside the dev server can take seconds.
let name;
const who = () => { if (name === undefined) { try { name = execFileSync('git', ['config', 'user.name'], { cwd: web, encoding: 'utf8' }).trim().split(' ')[0]; } catch { name = ''; } } return name; };
const today = () => new Date().toISOString().slice(0, 10);

export default function labDevApi() {
  return {
    name: 'muzmesh-lab-dev-api',
    hooks: {
      'astro:server:setup': ({ server }) => {
        setTimeout(who, 0);
        const log = (req, title, what, next) => {
          if (!existsSync(contextCli) || req.headers['x-lab-test'] === '1') return;
          execFile(contextCli, ['log', 'Lab', title, what, next], { timeout: 30000 }, () => {});
        };
        server.middlewares.use('/__lab/remove', (req, res) => {
          if (req.method !== 'POST') { res.statusCode = 405; return res.end(); }
          let body = '';
          req.on('data', (c) => { body += c; if (body.length > 10000) req.destroy(); });
          req.on('end', () => {
            try {
              const { lab, kind, key, dial, label, restoreAll } = JSON.parse(body);
              if (typeof lab !== 'string' || !/^[a-z0-9-]+$/.test(lab)) throw new Error('bad section');
              const all = existsSync(removedFile) ? JSON.parse(readFileSync(removedFile, 'utf8')) : {};
              const r = all[lab] ?? {};
              let what;
              if (restoreAll) {
                delete all[lab];
                what = `Restored everything removed from the ${lab} lab section.`;
              } else {
                if (typeof key !== 'string' || !key || key.length > 80) throw new Error('bad item');
                if (kind === 'version') (r.versions ??= []).includes(key) || r.versions.push(key);
                else if (kind === 'option') {
                  if (typeof dial !== 'string' || !dial) throw new Error('bad dial');
                  r.options ??= {};
                  (r.options[dial] ??= []).includes(key) || r.options[dial].push(key);
                } else if (kind === 'combo') (r.combos ??= []).includes(key) || r.combos.push(key);
                else throw new Error('bad kind');
                all[lab] = r;
                what = `Removed from the ${lab} lab: ${kind} ${label || key}${dial ? ` (${dial})` : ''}. Its code is still in the repo.`;
              }
              writeFileSync(removedFile, JSON.stringify(all, null, 2) + '\n');
              log(req, `Lab cleanup: ${lab}`, what, restoreAll ? 'Nothing to clean up for this section' : 'Agent deletes the removed items\' code and clears src/lab/removed.json');
              res.setHeader('content-type', 'application/json');
              res.end(JSON.stringify({ ok: true }));
            } catch (e) {
              res.statusCode = 400;
              res.end(JSON.stringify({ error: String(e.message || e) }));
            }
          });
        });
        server.middlewares.use('/__lab/pick', (req, res) => {
          if (req.method !== 'POST') { res.statusCode = 405; return res.end(); }
          let body = '';
          req.on('data', (c) => { body += c; if (body.length > 10000) req.destroy(); });
          req.on('end', () => {
            try {
              const { lab, pick, pickLink, undo } = JSON.parse(body);
              const data = JSON.parse(readFileSync(file, 'utf8'));
              const d = data.decisions.find((x) => x.lab === lab);
              if (!d) { res.statusCode = 404; return res.end(JSON.stringify({ error: `no decision for ${lab}` })); }
              if (!['exploring', 'waiting', 'picked'].includes(d.status)) { res.statusCode = 409; return res.end(JSON.stringify({ error: `already ${d.status}` })); }
              if (undo) {
                d.status = 'exploring';
                delete d.pick; delete d.pickLink; delete d.by; delete d.date;
              } else {
                if (typeof pick !== 'string' || typeof pickLink !== 'string' || !pickLink.startsWith('/')) throw new Error('bad pick');
                Object.assign(d, { status: 'picked', pick: pick.slice(0, 200), pickLink: pickLink.slice(0, 400), by: who(), date: today() });
              }
              writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
              if (existsSync(contextCli) && req.headers['x-lab-test'] !== '1') {
                const what = undo ? `Pick cleared for ${d.title}; back to exploring.` : `Picked in the Lab bar for ${d.title}: ${d.pick}. Link: ${d.pickLink}`;
                // In the background, so the button answers at once.
                execFile(contextCli, ['log', 'Lab', `Decision: ${d.title}`, what, undo ? 'Pick again in the lab' : 'Agent locks it into the code, sets status locked, updates the PR checklist'], { timeout: 30000 }, () => {});
              }
              res.setHeader('content-type', 'application/json');
              res.end(JSON.stringify({ ok: true, status: d.status, pick: d.pick ?? '' }));
            } catch (e) {
              res.statusCode = 400;
              res.end(JSON.stringify({ error: String(e.message || e) }));
            }
          });
        });
      },
    },
  };
}
