// Fails when the site map in web/AGENTS.md is out of date: a page file in
// src/pages that the map doesn't mention, or a page file the map mentions that
// no longer exists. Run on its own (npm run check:map) or as part of
// npm run check:pages.
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';

const web = new URL('..', import.meta.url).pathname;
const src = join(web, 'src');

const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? walk(join(dir, e.name)) : /\.(astro|ts|js|md|mdx)$/.test(e.name) ? [join(dir, e.name)] : []);

export function checkMap() {
  const map = readFileSync(join(web, 'AGENTS.md'), 'utf8');
  const files = walk(join(src, 'pages')).map((f) => relative(src, f));
  const listed = [...map.matchAll(/`(pages\/[^`\s]+\.(?:astro|ts|js|md|mdx))`/g)].map((m) => m[1]);
  const missing = files.filter((f) => !listed.includes(f));
  const gone = [...new Set(listed)].filter((f) => !existsSync(join(src, f)));
  return { missing, gone };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { missing, gone } = checkMap();
  for (const f of missing) console.log(`not in the site map: ${f}`);
  for (const f of gone) console.log(`in the site map but deleted: ${f}`);
  if (missing.length || gone.length) {
    console.log('Update the site map in web/AGENTS.md.');
    process.exit(1);
  }
  console.log('check-map: site map is up to date');
}
