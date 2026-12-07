// Fails a production build if anything from the lab got into it: lab pages,
// the version switcher, or a section rendering more than one version.
// Skipped when the lab is meant to be on (Vercel PR previews, PUBLIC_LAB=1).
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

if (process.env.VERCEL_ENV === 'preview' || process.env.PUBLIC_LAB === '1') {
  console.log('check-lab: lab is on for this build, skipped');
  process.exit(0);
}

const dist = new URL('../dist/', import.meta.url).pathname;
const problems = [];
if (existsSync(join(dist, 'lab')) || existsSync(join(dist, 'lab.html'))) problems.push('dist/lab exists');

const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? (e.name === 'studio' ? [] : walk(join(dir, e.name))) : e.name.endsWith('.html') ? [join(dir, e.name)] : []);
for (const file of walk(dist)) {
  const html = readFileSync(file, 'utf8');
  if (/data-lab[\s=>-]|class="lab-pill|lab-section|data-s-[a-z]+=/.test(html)) problems.push(file.replace(dist, 'dist/'));
}

if (problems.length) {
  console.error('check-lab: lab code found in a production build:\n  ' + problems.join('\n  '));
  process.exit(1);
}
console.log('check-lab: no lab code in the build');
