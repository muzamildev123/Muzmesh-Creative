// The decisions list (src/lab/decisions.json) from the command line.
//   npm run decisions                  print every decision and its status
//   npm run decisions -- --check       exit 1 while a release-blocking decision is open
//   npm run decisions -- --markdown    print the PR checklist
//   npm run decisions -- --pr 47       write that checklist into the PR description
//   node scripts/decisions.mjs --release-guard
//                                      in the build: fails a production (live)
//                                      build while a blocking decision is open,
//                                      so the live site keeps its last good deploy
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const web = new URL('..', import.meta.url).pathname;
const { decisions } = JSON.parse(readFileSync(join(web, 'src/lab/decisions.json'), 'utf8'));
const OPEN = ['exploring', 'waiting', 'picked'];
const LABEL = { exploring: 'Exploring', waiting: 'Waiting for a pick', picked: 'Picked, not locked in', locked: 'Locked in', live: 'Live', dropped: 'Dropped' };
const blocking = decisions.filter((d) => d.blocksRelease && OPEN.includes(d.status));
const args = process.argv.slice(2);

const branch = () => { try { return execFileSync('git', ['branch', '--show-current'], { cwd: web, encoding: 'utf8' }).trim(); } catch { return ''; } };
// Vercel's stable preview address for the branch.
const previewBase = () => {
  const b = (process.env.VERCEL_GIT_COMMIT_REF || process.env.GITHUB_HEAD_REF || branch()).toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return b ? `https://muzmesh-creative-git-${b}-muzmesh-creative.vercel.app` : '';
};

function markdown() {
  const base = previewBase();
  const link = (p) => (p ? ` ([preview](${base}${p}))` : '');
  const lines = ['<!-- decisions:start -->', '## Decisions before going live', '',
    blocking.length ? `**${blocking.length} open.** Merging is blocked until each box is ticked. Pick in chat (a combo name or a "Copy mix" link from the Lab bar); the agent records it in \`web/src/lab/decisions.json\`, locks it into the code and ticks it here.` : '**All decided.** Ready to merge once reviewed.', ''];
  for (const d of decisions) {
    const done = !OPEN.includes(d.status);
    const pick = d.pick ? ` Pick: **${d.pick}**${d.by ? ` (${d.by}${d.date ? `, ${d.date}` : ''})` : ''}.` : '';
    lines.push(`- [${done ? 'x' : ' '}] **${d.title}**: ${LABEL[d.status]}.${pick}${done ? '' : ` ${d.question}`}${link(d.pickLink || d.preview)}${d.blocksRelease ? '' : ' _(does not block)_'}`);
  }
  lines.push('', '<!-- decisions:end -->');
  return lines.join('\n');
}

if (args.includes('--release-guard')) {
  if (process.env.VERCEL_ENV !== 'production') process.exit(0);
  if (blocking.length) {
    console.error('decisions: this is a live build and these decisions are still open:\n' + blocking.map((d) => `  ${d.id}: ${LABEL[d.status]}`).join('\n'));
    console.error('Settle them in src/lab/decisions.json first. The live site keeps its last deploy.');
    process.exit(1);
  }
  console.log('decisions: nothing open, ok to go live');
} else if (args.includes('--check')) {
  if (process.env.GITHUB_STEP_SUMMARY) writeFileSync(process.env.GITHUB_STEP_SUMMARY, markdown().replace(/<!--.*?-->\n?/g, ''));
  if (blocking.length) {
    console.error(`${blocking.length} release-blocking decision(s) open:\n` + blocking.map((d) => `  ${d.id}: ${LABEL[d.status]}. ${d.question}`).join('\n'));
    process.exit(1);
  }
  console.log('decisions: nothing open');
} else if (args.includes('--markdown')) {
  console.log(markdown());
} else if (args.includes('--pr')) {
  const pr = args[args.indexOf('--pr') + 1];
  if (!/^\d+$/.test(pr || '')) { console.error('usage: --pr <number>'); process.exit(2); }
  const body = execFileSync('gh', ['pr', 'view', pr, '--json', 'body', '-q', '.body'], { encoding: 'utf8' });
  const block = markdown();
  const re = /<!-- decisions:start -->[\s\S]*?<!-- decisions:end -->/;
  let next;
  if (re.test(body)) next = body.replace(re, block);
  else {
    // Put it above the attribution line at the end, if there is one.
    const at = body.lastIndexOf('\n🤖');
    next = at > 0 ? `${body.slice(0, at).trimEnd()}\n\n${block}\n${body.slice(at)}` : `${body.trimEnd()}\n\n${block}\n`;
  }
  const file = join(mkdtempSync(join(tmpdir(), 'decisions-')), 'body.md');
  writeFileSync(file, next);
  execFileSync('gh', ['pr', 'edit', pr, '--body-file', file], { stdio: 'inherit' });
  console.log(`decisions: PR #${pr} checklist updated (${blocking.length} open)`);
} else {
  for (const d of decisions) console.log(`${OPEN.includes(d.status) ? (d.blocksRelease ? 'OPEN ' : 'open ') : 'done '} ${d.id.padEnd(22)} ${LABEL[d.status]}${d.pick ? ` · ${d.pick}` : ''}`);
  console.log(`\n${blocking.length} blocking the release.`);
  // Items removed in the Lab bar's Edit mode whose code is still in the repo.
  let removed = {};
  try { removed = JSON.parse(readFileSync(join(web, 'src/lab/removed.json'), 'utf8')); } catch {}
  const lines = Object.entries(removed).flatMap(([lab, r]) => [
    ...(r.versions ?? []).map((v) => `${lab}: version ${v}`),
    ...Object.entries(r.options ?? {}).flatMap(([d, os]) => os.map((o) => `${lab}: ${d} option ${o}`)),
    ...(r.combos ?? []).map((c) => `${lab}: combo "${c}"`),
  ]);
  if (lines.length) console.log(`\nRemoved in the lab, code still to delete (src/lab/removed.json):\n  ${lines.join('\n  ')}`);
}
