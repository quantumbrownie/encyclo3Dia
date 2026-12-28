// Checks the plain buildings: every file unpacks, and they appear round a landmark and in the middle of a city. Run: node tests/skyline.mjs
// Set CHROME to a browser's path to use that one instead of Playwright's own.
import { chromium } from 'playwright';
import fs from 'fs';
import { serve } from '../tools/serve.mjs';
import { at } from '../tools/pages.mjs';

const BASE = '/encyclo3dia/', PORT = 8128;
const server = await serve(PORT, BASE);
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.env.CI || process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const errors = [];
const page = await (await browser.newContext({ viewport: { width: 390, height: 780 }, reducedMotion: 'reduce' })).newPage();
page.on('pageerror', e => errors.push(e.message));
await page.goto(`http://localhost:${PORT}${BASE}`);
await page.waitForFunction(() => ELS.length && cur && PLACES, null, { timeout: 60000 });

const files = fs.readdirSync(at('site', 'data', 'skyline'));
errors.push(...await page.evaluate(async files => {
  const bad = [];
  for (const f of files) {
    const d = await (await fetch('data/skyline/' + f)).json();
    for (const c of d.c) {
      const B = BLOCKS.read(c);
      if (B.length !== c.k || B.some(([h, b, R]) => !(h > b) || R.some(r => r.length < 3 || r.some(p => !Number.isFinite(p[0] + p[1]) || Math.abs(p[0] * c.q) > 5000 || Math.abs(p[1] * c.q) > 5000)))) { bad.push(`skyline/${f} has a damaged piece at ${c.x}, ${c.y}`); break; }
    }
  }
  const list = await (await fetch('data/streets/index.json')).json();
  for (const [f] of list) for (const q of (await (await fetch(`data/streets/${f}.json`)).json()).c) {
    if (!q.b) continue;
    let n = 0; CITY.rings(q.b, () => n++);
    const h = CITY.nums(q.z || '');
    if (h.length !== n || h.some(v => !(v > 0 && v < 1000))) bad.push(`streets/${f}.json has ${n} buildings and ${h.length} heights`);
  }
  return bad;
}, files));

const stands = (what, key) => page.waitForFunction(k => { const T = [...BLOCKS.P].find(([n]) => n.startsWith(k)); return T && T[1].S && T[1].S.children.length > 3 && !BLOCKS.todo.length; }, key, { timeout: 60000 }).catch(() => errors.push(`no buildings ${what}`));
await page.evaluate(() => visit(BY['tokyo-skytree'], true));
await stands('round Tokyo Skytree', 'tokyo-skytree');
await page.evaluate(() => { const e = cityEntry(PLACES.rows.find(r => r[0] === 'Boston')), [, , , , [[la, lo]]] = CITY.list.find(c => c[0] === 'boston'); Object.assign(e, { on: ['earth', la, lo], size: 2000 }); locate(e); visit(e, true); });
await stands('in the middle of Boston', 'boston/');

await browser.close();
server.close();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`Unpacked ${files.length} skylines and every city's buildings.`);
