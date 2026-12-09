// Items removed from the lab with the Lab bar's Edit mode (dev server only),
// kept in src/lab/removed.json until an agent deletes their code:
//   { "<section>": { "versions": ["d"], "options": { "image": ["mono"] }, "combos": ["Quiet photo"] } }
// Read fresh on every render, like decisions.json. prune() hides removed
// items everywhere: the bar, the compare page and the grid. The live default
// version and each dial's first option can't be removed.
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import type { LabVersion, LabDial, LabCombo } from '@/lib/lab';

export type Removed = { versions?: string[]; options?: Record<string, string[]>; combos?: string[] };
const file = join(process.cwd(), 'src/lab/removed.json');

export const getRemoved = (): Record<string, Removed> => {
  try { return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}; } catch { return {}; }
};

export function prune(id: string, x: { versions: LabVersion[]; default: string; dials?: LabDial[]; combos?: LabCombo[] }) {
  const r = getRemoved()[id] ?? {};
  const goneV = new Set((r.versions ?? []).filter((v) => v !== x.default));
  const versions = x.versions.filter((v) => !goneV.has(v.key));
  const keep = new Set(versions.map((v) => v.key));
  const dials = (x.dials ?? [])
    .map((d) => ({
      ...d,
      options: d.options.filter((o, i) => i === 0 || !(r.options?.[d.key] ?? []).includes(o.key)),
      versions: d.versions?.filter((v) => keep.has(v)),
    }))
    // A dial left with one option, or no version to change, has nothing to offer.
    .filter((d) => d.options.length > 1 && (!d.versions || d.versions.length > 0));
  const combos = (x.combos ?? []).filter((c) =>
    !(r.combos ?? []).includes(c.name) && keep.has(c.version) &&
    Object.entries(c.dials).every(([k, v]) => dials.find((d) => d.key === k)?.options.some((o) => o.key === v)));
  const count = goneV.size + Object.values(r.options ?? {}).reduce((n, a) => n + a.length, 0) + (r.combos ?? []).length;
  return { versions, dials, combos, removedCount: count };
}
