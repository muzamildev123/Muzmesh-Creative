// One command to check pages before handing off:
//   npm run check:pages                      every v2 page (found from src/pages)
//   npm run check:pages -- /blog /contact    just these (lab links work too:
//                                            "/blog?v=blog-feature:c")
//   BASE=https://<preview>.vercel.app npm run check:pages   a PR preview
//
// For each page, at 1440 and 390 wide: a full-page screenshot, sideways
// scroll, console and page errors, failed requests (4xx/5xx), then the brand
// checker on the served HTML. Screenshots go to web/.checks/ (not in Git).
// Exits 1 if anything fails. Needs the dev server (npm run dev) or BASE.
import { mkdirSync, writeFileSync, existsSync, rmSync, readdirSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, relative } from 'node:path';
import { checkMap } from './check-map.mjs';

let chromium;
try { ({ chromium } = await import('playwright')); } catch {
  console.error('Playwright is missing: run `npm install` in web/, then `npx playwright install chromium`.');
  process.exit(2);
}

const BASE = (process.env.BASE || 'http://localhost:4321').replace(/\/$/, '');
const WIDTHS = [[1440, 900], [390, 844]];
const web = new URL('..', import.meta.url).pathname;

// The site map in AGENTS.md has to list every page file.
const map = checkMap();
const mapProblems = [
  ...map.missing.map((f) => `not in the site map: ${f}`),
  ...map.gone.map((f) => `in the site map but deleted: ${f}`),
];

// Every v2 page: each .astro file in src/pages that uses V2Layout, except the
// lab. A page with a [param] is checked once, with the first matching link
// found on its parent page (e.g. the first post linked from /blog).
async function v2Pages() {
  const dir = join(web, 'src/pages');
  const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(join(d, e.name)) : e.name.endsWith('.astro') ? [join(d, e.name)] : []);
  const routes = walk(dir)
    .filter((f) => readFileSync(f, 'utf8').includes('V2Layout') && !relative(dir, f).startsWith('lab/'))
    .map((f) => '/' + relative(dir, f).replace(/\.astro$/, '').replace(/(^|\/)index$/, ''))
    .map((r) => r.replace(/\/$/, '') || '/')
    .sort();
  const out = [];
  for (const r of routes) {
    const at = r.indexOf('/[');
    if (at < 0) { out.push(r); continue; }
    const parent = r.slice(0, at) || '/';
    const html = await fetch(BASE + parent).then((x) => x.text()).catch(() => '');
    const re = new RegExp(`href="(${parent === '/' ? '' : parent}/[^"/?#]+)"`);
    const hit = html.match(re);
    hit ? out.push(hit[1]) : mapProblems.push(`no example found for ${r} (no link on ${parent})`);
  }
  return out;
}

const pages = process.argv.slice(2).filter((a) => a.startsWith('/'));
await fetch(BASE).catch(() => { console.error(`Nothing is answering at ${BASE}. Start it with \`npm run dev\`, or set BASE.`); process.exit(2); });
const list = pages.length ? pages : await v2Pages();

const out = join(web, '.checks');
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

// The brand checker lives in docs/brand/ai on the brand branch until it reaches
// main. Use the local copy if there is one, else take it from that branch.
function brandChecker() {
  const local = join(web, '..', 'docs/brand/ai/check-brand.mjs');
  if (existsSync(local)) return local;
  const dir = join(out, 'brand');
  mkdirSync(dir, { recursive: true });
  try {
    for (const f of ['check-brand.mjs', 'brand-allowlist.json']) {
      const src = execFileSync('git', ['show', `origin/claude/project-thread-0a6298:docs/brand/ai/${f}`], { cwd: web, maxBuffer: 1 << 24 });
      writeFileSync(join(dir, f), src);
    }
    return join(dir, 'check-brand.mjs');
  } catch {
    return null;
  }
}

const slug = (p) => (p.replace(/^\//, '').replace(/[^\w-]+/g, '-') || 'home').slice(0, 80);
const results = [];
const browser = await chromium.launch().catch(() => {
  console.error('No browser for Playwright yet: run `npx playwright install chromium` in web/.');
  process.exit(2);
});
try {
  for (const path of list) {
    const r = { path, problems: [] };
    for (const [w, h] of WIDTHS) {
      const page = await browser.newPage({ viewport: { width: w, height: h } });
      page.on('console', (m) => { if (m.type() === 'error') r.problems.push(`${w}: console: ${m.text().slice(0, 160)}`); });
      page.on('pageerror', (e) => r.problems.push(`${w}: script error: ${e.message.slice(0, 160)}`));
      page.on('response', (res) => { if (res.status() >= 400) r.problems.push(`${w}: ${res.status()} ${res.url().replace(BASE, '')}`); });
      const res = await page.goto(BASE + path, { waitUntil: 'networkidle' }).catch((e) => { r.problems.push(`${w}: did not load: ${e.message.slice(0, 120)}`); return null; });
      if (!res) { await page.close(); continue; }
      // Hide the Astro dev toolbar and the lab bar so they are not in the shots.
      await page.addStyleTag({ content: 'astro-dev-toolbar,.lab-pill{display:none!important}' });
      await page.waitForTimeout(1200);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (over > 0) r.problems.push(`${w}: scrolls sideways by ${over}px`);
      await page.screenshot({ path: join(out, `${slug(path)}-${w}.png`), fullPage: true });
      await page.close();
    }
    // The brand checker reads the HTML as served (what ships), not the browser's
    // copy, which turns entities like &copy; into characters.
    const html = await fetch(BASE + path).then((x) => x.text()).catch(() => null);
    if (html) writeFileSync(join(out, `${slug(path)}.html`), html);
    results.push(r);
  }
} catch (e) {
  console.error(e.message);
  await browser.close();
  process.exit(2);
}
await browser.close();

const checker = brandChecker();
for (const r of results) {
  const file = join(out, `${slug(r.path)}.html`);
  if (!checker) { r.brand = 'not run (checker not found)'; continue; }
  if (!existsSync(file)) continue;
  try {
    execFileSync('node', [checker, file], { encoding: 'utf8' });
    r.brand = 'on brand';
  } catch (e) {
    r.brand = 'off brand';
    r.problems.push(...String(e.stdout || e.message).trim().split('\n').filter((l) => l.trim() && !l.endsWith('off brand')).map((l) => `brand: ${l.trim()}`));
  }
}

let failed = 0;
if (mapProblems.length) {
  failed++;
  console.log('FAIL  site map (web/AGENTS.md)');
  for (const p of mapProblems) console.log(`        ${p}`);
} else console.log('PASS  site map (web/AGENTS.md)');
for (const r of results) {
  const ok = r.problems.length === 0;
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${r.path}  (brand: ${r.brand ?? 'n/a'})`);
  for (const p of [...new Set(r.problems)]) console.log(`        ${p}`);
}
const pageFails = results.filter((r) => r.problems.length).length;
console.log(`\n${results.length - pageFails}/${results.length} pages pass${mapProblems.length ? ', site map out of date' : ''}. Screenshots: ${out}`);
if (!checker) console.log('Brand checker not run: docs/brand/ai/check-brand.mjs not found and the brand branch is not fetched (git fetch origin).');
process.exit(failed ? 1 : 0);
