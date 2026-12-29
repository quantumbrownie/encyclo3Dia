// Runs the browser tests. Run: node tests/run.mjs, or node tests/run.mjs 2/7 for the second of the seven groups
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';

const here = import.meta.dirname;
// GitHub gives each group a computer of its own, so they should take about as long as each other.
// A file name with a part, such as 1/3, runs that share of the file's checks.
const GROUPS = [
  ['messages', 'links', 'loading', 'again', 'photos', 'scroll', 'flights', 'phone', 'sound', 'skyline', 'animals', 'pair', 'shuttle', 'parts', 'countries'],
  ['pages', 'memory', 'gpu'],
  ['sections 1/3'],
  ['sections 2/3'],
  ['sections 3/3'],
  ['people 1/2'],
  ['people 2/2', 'addresses', 'alone'],
];

const missed = fs.readdirSync(here).filter(f => f.endsWith('.mjs') && f !== 'run.mjs').map(f => f.slice(0, -4)).filter(f => !GROUPS.flat().some(t => t.split(' ')[0] === f));
if (missed.length) { console.error(`Add ${missed.join(', ')} to a group in tests/run.mjs`); process.exit(1); }
const [n, of] = (process.argv[2] || '').split('/').map(Number);
if (n && of !== GROUPS.length) { console.error(`There are ${GROUPS.length} groups, not ${of}. Change "part" in .github/workflows/check.yml to match`); process.exit(1); }
const failed = [];
for (const test of n ? GROUPS[n - 1] : GROUPS.flat()) {
  const [file, part] = test.split(' '), start = Date.now();
  const { status } = spawnSync(process.execPath, [path.join(here, file + '.mjs')], { stdio: 'inherit', env: { ...process.env, PART: part || '' } });
  console.log(`${status ? 'FAILED' : 'Passed'}: ${test}, ${Math.round((Date.now() - start) / 1000)} s`);
  if (status) failed.push(test);
}
if (failed.length) { console.error('Failed: ' + failed.join(', ')); process.exit(1); }
