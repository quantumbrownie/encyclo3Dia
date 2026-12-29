// Checks flights from page to page, and where pages without a place of their own are shown. Run: node tests/flights.mjs
// Set CHROME to a browser's path to use that one instead of Playwright's own.
import { chromium } from 'playwright';
import { serve } from '../tools/serve.mjs';

const server = await serve(0), URL = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--host-resolver-rules=MAP tiles.maps.eox.at ~NOTFOUND', ...(process.env.CI || process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const page = await (await browser.newContext({ viewport: { width: 700, height: 500 } })).newPage(), errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.goto(URL, { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => ELS.length && cur && PLACES, null, { timeout: 90000 });

errors.push(...await page.evaluate(async () => {
  await Promise.all(ENT.map(e => CODE.get(e))); // flights here start at once
  const bad = [], move = step, far = (a, b) => a.b.clone().sub(b.b).add(a.o).sub(b.o).length();
  step = () => {}; // this test moves the flights along by itself
  const fly = (from, to) => {
    visit(BY[from], true); visit(BY[to]);
    if (!fl) return bad.push(`${from} to ${to}: no flight`);
    const n = Math.ceil(fl.ms / 16), dt = fl.ms / n; let q = state().q, peak = 0;
    for (let i = 0; i < n; i++) { move(dt); const p = state().q; peak = Math.max(peak, turnOf(q, p) / dt * 1000); q = p; }
    move(9);
    if (peak > 200) bad.push(`${from} to ${to}: the view turns at ${Math.round(peak)} degrees a second`);
    if (fl || Math.abs(L - cur.L) > 1e-6 || state().q.angleTo(orient(cur, L)[0]) > 1e-3) bad.push(`${from} to ${to}: the flight doesn't end at the page`);
  };
  for (const [a, b] of [['eiffel-tower', 'tokyo-skytree'], ['atom', 'light'], ['sagittarius-a', 'm87-black-hole'], ['mars', 'human'], ['artemis-2', 'ww1'], ['barnards-star', 'jupiter'], ['earth', 'andromeda'], ['human', 'dna'], ['dna', 'carbon-atom'], ['orion-nebula', 'dog'], ['ocean', 'evolution']]) fly(a, b);

  // a subject that has no place is shown where the reader was, and the next one is in the same spot
  const own = (id => { visit(BY.earth, true); BY[id].first = null; return id; })('light');
  visit(BY['eiffel-tower'], true); const tower = cur.b.clone();
  for (const id of [own, 'time', 'evolution']) { visit(BY[id], true); if (cur.b.distanceTo(tower) > 60) bad.push(`${id}: not shown at the Eiffel Tower, where the reader was`); }
  visit(BY.mars, true); visit(BY.music, true); if (cur.body !== BY.mars) bad.push('music: not shown on Mars, where the reader was');
  visit(BY['eiffel-tower'], true); visit(BY.ocean, true); if (cur.b.distanceTo(tower) < 1e6) bad.push('ocean: it has a place, but was shown at the Eiffel Tower');

  // people stand beside an animal, where the person on its own page does
  for (const e of ENT.filter(e => e.person)) { visit(e, true); visit(BY.human, true); const h = BY.human, w = v3(e.person[0], e.person[2] || 0, e.person[1]).applyQuaternion(e.q), d = h.b.clone().sub(e.b).add(h.o).sub(w).length(); if (Math.abs(d - .85) > .02) bad.push(`human: not beside ${e.id}, but ${d.toFixed(2)} m from where the person stands`); }

  // what is part of the body is in it, all the way down to the proton
  for (const at of ['horse', 'eiffel-tower']) {
    visit(BY[at], true); visit(BY.human, true);
    const H = BY.human, her = { b: H.b, o: H.o.clone().add(v3(BODY.pair(), 0, 0).applyQuaternion(H.q)) };
    for (const e of ENT.filter(e => CELL.within(e) || e.anat)) { const d = far(e, CELL.hers(e) ? her : H); if (d > .9) bad.push(`${e.id}: ${d.toFixed(2)} m from the middle of the body, at ${at}`); }
  }
  if (!CELL.hers(BY.cell) || !CELL.hers(BY['carbon-atom']) || CELL.hers(BY['e-coli'])) bad.push('the human cell should be in the woman, and E. coli in the man');
  for (const e of ENT.filter(e => e.within)) if (far(e, BY[e.within]) > BY[e.within].size) bad.push(`${e.id}: not inside ${e.within}`);
  if (far(BY.proton, BY['nuc-6']) > 3e-15) bad.push('proton: not in the nucleus');
  if (far(BY['carbon-atom'], BY.dna) > 1.2e-9) bad.push('carbon-atom: not in the DNA');
  step = move; visit(BY.mars, true); return bad;
}));

// pointing at a link starts loading what its page needs
await page.evaluate(() => { visit(BY['notre-dame'], true); });
const asks = page.waitForRequest(/data\/buildings\//, { timeout: 30000 }).catch(() => errors.push('pointing at a link did not start loading its page'));
if (!await page.evaluate(() => { const b = [...document.querySelectorAll('#panel button, #panel a')].find(b => { const e = SOON.page(b); return e && e.model === 'build' && e !== cur && !BLD.F[e.id]; }); return b && b.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse' })); })) errors.push('Notre-Dame has no link to another building');
await asks;

await browser.close(); server.close();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('Flights are calm, and everything is where it should be');
process.exit();
