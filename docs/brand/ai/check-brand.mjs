#!/usr/bin/env node
// MuzMesh brand check. Run on anything an AI (or a person) made:
//   node docs/brand/ai/check-brand.mjs page.html styles.css post.svg
// Flags colours outside the palette, fonts other than Inter Tight / JetBrains Mono,
// white text on orange, off-scale type (sizes, letter spacing, weights), emoji, banned words, and drop-downs
// with the browser's arrow or an arrow too close to the edge or text. If a page's CSS is in another file, pass both. Exit code 1 if anything is off-brand.
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const allow = JSON.parse(readFileSync(resolve(here, 'brand-allowlist.json'), 'utf8'));
const okHex = new Set(allow.hex.map((h) => h.toUpperCase()));
const okFont = new Set(allow.fonts.map((f) => f.toLowerCase()));
const files = process.argv.slice(2);
if (!files.length) { console.log('usage: node check-brand.mjs <file> [...]'); process.exit(2); }

const expand = (h) => { h = h.slice(1).toUpperCase(); if (h.length === 3 || h.length === 4) h = [...h.slice(0, 3)].map((c) => c + c).join(''); return '#' + h.slice(0, 6); };
const lineOf = (src, i) => src.slice(0, i).split('\n').length;
// Preserve offsets and line numbers while excluding non-rendered source.
const blank = (s) => s.replace(/[^\n]/g, ' ');
// Only the guideline may mark narrowly bounded teaching examples (such as
// deliberately wrong logos or client-coloured mockups). Other files never
// inherit these exceptions. Preserve line numbers and reject broken markers.
const guidelineFiles = new Set([
  resolve(here, '../guideline.src.html'),
  resolve(here, '../brand-guidelines.html'),
  resolve(here, '../../../tools/internal-tools/public/brand-guideline/index.html'),
]);
function maskGuidelineExamples(src, file) {
  if (!guidelineFiles.has(resolve(file))) return src;
  const marker = /(?:<!--\s*brand-check:(start|end)(?:\s+[^>]*?)?\s*-->|\/\*\s*brand-check:(start|end)(?:\s+[^*]*?)?\s*\*\/)/g;
  let start = null, count = 0, match;
  while ((match = marker.exec(src))) {
    const kind = match[1] || match[2];
    if (kind === 'start') {
      if (start !== null) throw new Error('Nested brand-check example in ' + file);
      start = match.index;
    } else {
      if (start === null) throw new Error('Unmatched brand-check example end in ' + file);
      const end = marker.lastIndex;
      src = src.slice(0, start) + blank(src.slice(start, end)) + src.slice(end);
      start = null; count++;
    }
  }
  if (start !== null) throw new Error('Unclosed brand-check example in ' + file);
  if (count) console.log(`${file}: ${count} explicitly marked teaching examples excluded`);
  return src;
}
let problems = 0;

// ---------- drop-downs ----------
const EDGE = 12, GAP = 8;
const noUrls = (s) => s.replace(/url\((?:"[^"]*"|'[^']*'|[^)]*)\)/g, (m) => 'url()' + m.slice(5).replace(/[^\n]/g, ' ')).replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
// The lookbehind starts a match only at the start of a selector; without it,
// long brace-free runs (embedded images) make this quadratic.
const rulesOf = (src) => [...noUrls(src).matchAll(/(?<![^{}])([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ sel: m[1].split(/[;>]\s*\n/).pop().trim(), body: m[2], at: m.index + m[1].length }));
const subjects = (sel) => sel.split(/,(?![^(]*\))/).map((p) => p.trim().split(/[\s>+~]+(?![^(]*\))/).pop());
const classesIn = (s) => [...s.replace(/:not\([^)]*\)/g, '').matchAll(/\.([\w-]+)/g)].map((m) => m[1]);
// which drop-downs turn the browser's arrow off: every one ("select {}"), or only certain classes. Shared across all files passed in.
const covered = { all: false, classes: new Set(['mm-select', 'appearance-none']) };
for (const f of files) for (const r of rulesOf(readFileSync(f, 'utf8'))) {
  if (!/(?:^|[;\s])(?:-webkit-)?appearance\s*:\s*none/.test(r.body)) continue;
  for (const s of subjects(r.sel)) { if (/^select\b/.test(s) && !classesIn(s).length) covered.all = true; else classesIn(s).forEach((c) => covered.classes.add(c)); }
}
function checkDropdowns(src, out) {
  const styled = (cls) => covered.all || cls.split(/\s+/).some((c) => covered.classes.has(c));
  const flag = (i) => out.push([lineOf(src, i), `drop-down uses the browser's arrow: set appearance: none and draw our chevron at least ${EDGE}px from the edge (or use .mm-select)`]);
  for (const m of src.matchAll(/<select(?=[\s>])((?:[^>"'{]|"[^"]*"|'[^']*'|\{(?:[^{}]|\{[^{}]*\})*\})*)>/g)) {
    if (/\smultiple\b/.test(m[1])) continue;
    const c = m[1].match(/class(?:Name)?=(?:"([^"]*)"|'([^']*)'|\{((?:[^{}]|\{[^{}]*\})*)\})/);
    let cls = c ? c[1] ?? c[2] ?? '' : '';
    if (c && c[3]) for (const word of c[3].match(/[\w-]+/g) || []) { const v = src.match(new RegExp(`const ${word}\\s*=\\s*[\`'"]([^\`'"]*)`)); cls += ` ${word} ${v ? v[1] : ''}`; }
    if (!styled(cls)) flag(m.index);
  }
  for (const m of src.matchAll(/createElement\(\s*['"]select['"]|\bel\(\s*['"]select['"]\s*,\s*\{([^}]*)/g)) {
    const c = (m[1] || '').match(/class\s*:\s*['"]([^'"]*)/);
    if (!styled(c ? c[1] : '')) flag(m.index);
  }
  // spacing, on any rule that styles a drop-down and places its arrow
  for (const r of rulesOf(src)) {
    const isSelect = subjects(r.sel).some((s) => /^select\b/.test(s) || classesIn(s).some((c) => covered.classes.has(c) && c !== 'appearance-none'));
    const bg = [...r.body.matchAll(/background(?:-position)?\s*:\s*([^;]+)/g)].map((m) => m[1]).join(' , ');
    if (!isSelect || !bg) continue;
    const edges = [...bg.matchAll(/right\s+(-?[\d.]+)px|calc\(\s*100%\s*-\s*(-?[\d.]+)px\s*\)/g)].map((m) => +(m[1] ?? m[2]));
    const flush = /\bright(?:\s+(?:center|top|bottom)|\s*[\/,;]|\s*$)|(?:^|[\s,])100%\s+(?:50%|center)/.test(bg) && !edges.length;
    const edge = edges.length ? Math.min(...edges) : flush ? 0 : null;
    if (edge === null) continue;
    if (edge < EDGE) out.push([lineOf(src, r.at), `drop-down arrow is ${edge}px from the right edge: use at least ${EDGE}px`]);
    const pr = r.body.match(/padding-right\s*:\s*([\d.]+)px/), p = r.body.match(/(?:^|[;\s])padding\s*:\s*([^;]+)/);
    const sides = p ? p[1].trim().split(/\s+/) : [], right = pr ? pr[1] : sides.length > 1 ? sides[1] : sides[0];
    const width = Math.min(16, ...[...bg.matchAll(/\/\s*([\d.]+)px/g), ...r.body.matchAll(/background-size\s*:\s*([\d.]+)px/g)].map((m) => +m[1]).filter((n) => n >= 10), 16);
    const need = edge + (edges.length > 1 && /gradient/.test(r.body) ? 10 : width === 16 && !/16px/.test(bg + r.body) ? 10 : width) + GAP;
    if (right !== undefined && /^[\d.]+(px)?$/.test(String(right)) && parseFloat(right) < need) out.push([lineOf(src, r.at), `drop-down text can run into its arrow: right padding is ${parseFloat(right)}px, use at least ${need}px`]);
  }
}

for (const f of files) {
  let src = maskGuidelineExamples(readFileSync(f, 'utf8'), f);
  // ignore embedded images and fonts
  src = src.replace(/data:[a-z/+.-]+;base64,[A-Za-z0-9+/=]+/g, blank)
    .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, blank);
  const out = [];
  for (const m of src.matchAll(/#[0-9a-fA-F]{3,8}\b/g)) {
    if (![4, 5, 7, 9].includes(m[0].length)) continue;
    const pre = src.slice(Math.max(0, m.index - 12), m.index);
    if (/(href=["']|url\(|&)$/.test(pre) || /[\w-]$/.test(pre)) continue; // anchors, entities
    const h = expand(m[0]);
    if (!okHex.has(h)) out.push([lineOf(src, m.index), `colour ${m[0]} is not in the palette`]);
  }
  for (const m of src.matchAll(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/g)) {
    const h = '#' + [m[1], m[2], m[3]].map((n) => (+n).toString(16).padStart(2, '0')).join('').toUpperCase();
    if (!okHex.has(h)) out.push([lineOf(src, m.index), `colour ${m[0]}…) is not in the palette`]);
  }
  for (const m of src.matchAll(/font-family\s*:\s*([^;}"]+)/g)) {
    for (const fam of m[1].split(',').map((s) => s.trim().replace(/^["']|["']$/g, ''))) {
      if (fam && !fam.startsWith('var(') && !okFont.has(fam.toLowerCase())) out.push([lineOf(src, m.index), `font "${fam}" is not a brand font`]);
    }
  }
  for (const m of src.matchAll(/family=([A-Za-z+]+)/g)) {
    const fam = m[1].replace(/\+/g, ' ');
    if (!okFont.has(fam.toLowerCase())) out.push([lineOf(src, m.index), `loads font "${fam}"`]);
  }
  // type: off-scale sizes, tracking and weights
  const okSize = new Set(allow.fontSizesPx || []), okLs = new Set((allow.letterSpacingEm || []).map(Number)), okW = new Set(allow.fontWeights || []);
  for (const m of src.matchAll(/font-size\s*:\s*([\d.]+)px/g)) {
    const v = +m[1];
    if (v < 24 && okSize.size && !okSize.has(v)) out.push([lineOf(src, m.index), `font-size ${v}px is off the type scale (use ${[...okSize].join(', ')}px)`]);
  }
  for (const m of src.matchAll(/letter-spacing\s*:\s*(-?[\d.]+)(em|px)?/g)) {
    const v = +m[1];
    if (v === 0) continue;
    if (m[2] !== 'em') { out.push([lineOf(src, m.index), `letter-spacing ${m[1]}${m[2] || ''}: use em from the tracking table`]); continue; }
    if (okLs.size && !okLs.has(v)) out.push([lineOf(src, m.index), `letter-spacing ${v}em is not in the tracking table`]);
  }
  for (const m of src.matchAll(/font-weight\s*:\s*(\d{3})/g)) {
    if (okW.size && !okW.has(+m[1])) out.push([lineOf(src, m.index), `font-weight ${m[1]} is not a brand weight (400, 500, 600, 700)`]);
  }
  for (const m of src.matchAll(/(?:\{|style=")([^{}"]*)/g)) {
    if (/font-family\s*:\s*(?:var\(--mm-font-mono\)|"?JetBrains Mono)/i.test(m[1]) && /letter-spacing\s*:\s*-/.test(m[1])) out.push([lineOf(src, m.index), 'mono text tracked negative: mono is 0 or positive']);
  }
  for (const m of src.matchAll(/background(?:-color)?\s*:\s*(#F2580F|#FF6A20|var\(--mm-(?:c-signal|accent)\))[^}"<]*?\bcolor\s*:\s*(#ffffff\b|#fff\b|white\b)/gi)) out.push([lineOf(src, m.index), 'white text on orange: use #0E0E10']);
  const text = src.replace(/<style\b[\s\S]*?<\/style>|<!--[\s\S]*?-->|<[^>]+>/gi, blank);
  for (const m of text.matchAll(/\p{Extended_Pictographic}/gu)) out.push([lineOf(text, m.index), `emoji "${m[0]}"`]);
  const lower = text.toLowerCase();
  for (const w of allow.bannedWords) { let i = -1; while ((i = lower.indexOf(w, i + 1)) !== -1) out.push([lineOf(text, i), `banned phrase "${w}"`]); }
  checkDropdowns(src, out);
  // Several sections can legitimately have their own CTA. Count within each
  // section, excluding code samples; keep the old fallback for fragments.
  const markup = src.replace(/<pre\b[\s\S]*?<\/pre>|<code\b[\s\S]*?<\/code>/gi, blank);
  const sections = [...markup.matchAll(/<section\b[^>]*>[\s\S]*?<\/section\s*>/gi)];
  const scopes = sections.length ? sections.map((m) => m[0]) : [markup];
  const pri = Math.max(0, ...scopes.map((scope) => (scope.match(/<[^>]+class="[^"]*\bis-primary\b/g) || []).length));
  if (pri > 3) out.push([0, `${pri} primary buttons in one section: keep one per view`]);

  out.sort((a, b) => a[0] - b[0]);
  if (out.length) { console.log(`\n${f}`); for (const [l, msg] of out) console.log(`  ${l ? 'line ' + l : 'file'}: ${msg}`); problems += out.length; }
  else console.log(`${f}: on brand`);
}
if (problems) { console.log(`\n${problems} off-brand item${problems === 1 ? '' : 's'}. Fix them using docs/brand/ai/BRAND.md.`); process.exit(1); }
