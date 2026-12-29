// Checks the plain buildings: every file unpacks, and they appear round a landmark and in the middle of a city. Run: node tests/skyline.mjs
// Set CHROME to a browser's path to use that one instead of Playwright's own.
import { chromium } from 'playwright';
import fs from 'fs';
import { serve } from '../tools/serve.mjs';
import { at } from '../tools/pages.mjs';

const BASE = '/encyclo3dia/', PORT = 8129;
const server = await serve(PORT, BASE);
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--host-resolver-rules=MAP tiles.maps.eox.at ~NOTFOUND', ...(process.env.CI || process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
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

// GitHub's computer draws several times slower than most, so the waits are long. If one still runs out, say how far things got
const state = () => page.evaluate(() => JSON.stringify({ page: cur.id, waiting: BLOCKS.todo.length, ready: [...BLOCKS.P].map(([k, T]) => [k, T.S ? T.S.children.length : 'loading']) }));
const stands = (what, key) => page.waitForFunction(k => { const T = [...BLOCKS.P].find(([n]) => n.startsWith(k)); return T && T[1].S && T[1].S.children.length > 3 && !BLOCKS.todo.length; }, key, { timeout: 150000 }).catch(async () => errors.push(`no buildings ${what}: ${await state()}`));
await page.evaluate(() => visit(BY['tokyo-skytree'], true));
await stands('round Tokyo Skytree', 'tokyo-skytree');
await page.evaluate(() => { const e = cityEntry(PLACES.rows.find(r => r[0] === 'Boston')), [, , , , [[la, lo]]] = CITY.list.find(c => c[0] === 'boston'); Object.assign(e, { on: ['earth', la, lo], size: 2000 }); locate(e); visit(e, true); });
await stands('in the middle of Boston', 'boston/');

// a model that isn't one of the detailed buildings must hide the plain buildings behind it, and stand clear of today's launch towers
for (const [id, key] of [['saturn-v', 'kennedy-space-center/'], ['starship', 'starbase/'], ['statue-of-liberty', 'brooklyn-bridge'], ['berlin-wall', 'brandenburg-gate']]) {
  await page.evaluate(id => visit(BY[id], true), id);
  const there = await page.waitForFunction(k => { const T = [...BLOCKS.P].find(([n]) => n.startsWith(k)); return T && T[1].S && T[1].S.children.length && !BLOCKS.todo.length; }, key, { timeout: 150000 }).catch(async () => errors.push(`no buildings round ${id}: ${await state()}`) && null);
  if (!there) continue;
  const { over, tall } = await page.evaluate(key => {
    // clearing the depth after the model is drawn would put everything drawn later on top of it
    let model = false, over = false; const clear = R.clearDepth, render = R.render, mine = MODEL(cur);
    R.render = function (s, c) { if (root.children.includes(mine)) model = true; return render.call(this, s, c); };
    const rise = BLOCKS.rise; BLOCKS.rise = function (...a) { R.clearDepth = function () { if (model) over = true; return clear.call(this); }; rise.apply(this, a); R.clearDepth = clear; };
    draw(); BLOCKS.rise = rise; R.render = render; R.clearDepth = clear;
    let tall = 0;
    if (cur.clear) for (const m of [...BLOCKS.P].find(([n]) => n.startsWith(key))[1].S.children) { const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i++) if (P.getY(i) > 80 && Math.hypot(P.getX(i) * m.scale.x + m.position.x, P.getZ(i) * m.scale.z + m.position.z) < cur.clear[1]) tall++; }
    return { over, tall };
  }, key);
  if (over) errors.push(`the buildings behind ${id} are drawn over it`);
  if (tall) errors.push(`a tall building stands too close to ${id}`);
}

await browser.close();
server.close();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`Unpacked ${files.length} skylines and every city's buildings.`);
