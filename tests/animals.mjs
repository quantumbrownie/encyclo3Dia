// Checks the living animals: each one gets its model, its life-size outline or its placeholder, moves when its button is pressed, and can have a person beside it. Run: node tests/animals.mjs
// Set CHROME to a browser's path to use that one instead of Playwright's own.
import { chromium } from 'playwright';
import { serve } from '../tools/serve.mjs';

const BASE = '/encyclo3dia/', PORT = 8132;
const server = await serve(PORT, BASE);
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--host-resolver-rules=MAP tiles.maps.eox.at ~NOTFOUND', ...(process.env.CI || process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const errors = [];
let now = 'start';
const page = await (await browser.newContext({ viewport: { width: 390, height: 780 }, reducedMotion: 'reduce' })).newPage();
page.on('pageerror', e => errors.push(`${now}: ${e.message}`));
page.on('console', m => /animal |THREE.*(error|warn)|GL_INVALID/i.test(m.text()) && errors.push(`${now}: ${m.text()}`));
await page.goto(`http://localhost:${PORT}${BASE}`);
await page.waitForFunction(() => ELS.length && cur && PLACES, null, { timeout: 60000 });
const ids = await page.evaluate(() => ENT.filter(e => e.model === 'animal').map(e => e.id));
if (!ids.length) errors.push('there are no animals');
for (const id of ids) {
  now = id;
  await page.evaluate(id => visit(BY[id], true), id);
  if (!await page.waitForFunction(() => cur.beast_?.done, null, { timeout: 60000 }).catch(() => errors.push(`${id}: it never appeared`) && 0)) continue;
  errors.push(...await page.evaluate(() => {
    const e = cur, A = e.beast_, bad = [], say = why => bad.push(`${e.id}: ${why}`), press = k => CTL.animal.view(CTL.animal.views(e).find(v => v[1] === k));
    if (e.cut) {
      if (!A.board) return [`${e.id}: its outline did not load`];
      const b = new THREE.Box3().setFromArray(A.dots), z = b.getSize(new THREE.Vector3());
      if (Math.abs(z.x * e.size / e.cut - 1) > .02) say(`its outline is ${(z.x * e.size).toFixed(2)} m long, not ${e.cut} m`);
      if (Math.abs(b.min.y) > .02) say('its outline does not stand on the ground');
      if (!A.who) say('its outline has no person beside it');
      return bad;
    }
    if (e.soon) { if (!A.now) say('its placeholder is missing'); if (e.person) press('who'); return bad; }
    if (!A.dots) return [`${e.id}: its model did not load`];
    const size = k => { let lo = 9, hi = -9; for (let i = k; i < A.dots.length; i += 3) { lo = Math.min(lo, A.dots[i]); hi = Math.max(hi, A.dots[i]); } return [lo, hi]; }, [x0, x1] = size(0), [y0] = size(1);
    if (A.dots.length < 3000 || A.dots.some(v => !Number.isFinite(v))) say('its model is damaged');
    if (Math.abs((x1 - x0) * e.size / e.glb[0] - 1) > .02) say(`it is ${((x1 - x0) * e.size).toFixed(2)} m long, not ${e.glb[0]} m`);
    if (!e.deep && Math.abs(y0) > .02) say('its feet are not on the ground');
    const pose = () => { const o = []; A.G.traverse(q => q.isBone && o.push(q.quaternion.x + q.position.y, q.quaternion.z)); return o.map(v => v.toFixed(4)).join(); };
    const seen = new Set((e.moves || []).map(([, k]) => { press(k); ANIMAL.step(600); return pose(); }));
    if (e.moves && seen.size < e.moves.length) say('two of its movements look the same');
    if (e.person) press('who');
    return bad;
  }));
  if (await page.evaluate(() => !!cur.person)) await page.waitForFunction(() => cur.beast_.p?.children.length, null, { timeout: 60000 }).catch(() => errors.push(`${id}: no person beside it`));
}
await browser.close();
server.close();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`${ids.length} living animals and dinosaurs are fine.`);
