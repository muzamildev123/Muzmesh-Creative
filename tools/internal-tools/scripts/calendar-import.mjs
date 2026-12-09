import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const [backup, output] = process.argv.slice(2);
if (!backup || !output) {
  console.error('Usage: node scripts/calendar-import.mjs <private backup directory> <new private SQL file>');
  process.exit(1);
}

const quote = (value) => "'" + value.replaceAll("'", "''") + "'";
const rows = [];
for (const collection of ['posts', 'settings', 'days', 'topics']) {
  const dir = join(backup, collection);
  let names;
  try {
    names = await readdir(dir);
  } catch (error) {
    if (error.code === 'ENOENT' && collection === 'days') continue;
    throw error;
  }
  for (const filename of names.filter((name) => name.endsWith('.json')).sort()) {
    const id = filename.slice(0, -5);
    const data = JSON.parse(await readFile(join(dir, filename), 'utf8'));
    if (!/^[a-zA-Z0-9_-]{1,160}$/.test(id) || !data || typeof data !== 'object' || Array.isArray(data)) {
      throw new Error(`Invalid calendar export at ${collection}/${filename}`);
    }
    if (collection === 'posts' && Object.keys(data.assets ?? {}).length) {
      throw new Error(`Upload and map attachment IDs before importing ${filename}`);
    }
    rows.push({ collection, id, data });
  }
}
if (!rows.some(({ collection }) => collection === 'posts')) throw new Error('The backup has no posts.');

const values = rows.map(({ collection, id, data }) =>
  `  (${quote(collection)}, ${quote(id)}, ${quote(JSON.stringify(data))}::jsonb)`);
await writeFile(output, [
  'begin;',
  'set local standard_conforming_strings = on;',
  'insert into public.calendar_documents (collection, id, data) values',
  values.join(',\n'),
  'on conflict (collection, id) do nothing;',
  'commit;',
  '',
].join('\n'), { mode: 0o600, flag: 'wx' });

console.log(`Prepared ${rows.length} calendar documents. Keep the SQL file outside Git.`);
