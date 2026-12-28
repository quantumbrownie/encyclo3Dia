// Checks the living animals: each one gets its skin, moves when its button is pressed, and can have a person beside it. Run: node tests/animals.mjs
// Set CHROME to a browser's path to use that one instead of Playwright's own.
import { chromium } from 'playwright';
import { serve } from '../tools/serve.mjs';

const BASE = '/encyclo3dia/', PORT = 8132;
const server = await serve(PORT, BASE);
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.env.CI || process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const errors = [];
let now = 'start';
const page = await (await browser.newContext({ viewport: { width: 390, height: 780 }, reducedMotion: 'reduce' })).newPage();
page.on('pageerror', e => errors.push(`${now}: ${e.message}`));
page.on('console', m => /animal |THREE.*(error|warn)/i.test(m.text()) && errors.push(`${now}: ${m.text()}`));
await page.goto(`http://localhost:${PORT}${BASE}`);
await page.waitForFunction(() => ELS.length && cur && PLACES, null, { timeout: 60000 });
const ids = await page.evaluate(() => ENT.filter(e => e.model === 'animal').map(e => e.id));
if (!ids.length) errors.push('there are no animals');
for (const id of ids) {
  now = id;
  await page.evaluate(id => visit(BY[id], true), id);
  if (!await page.waitForFunction(() => cur.beast_?.done, null, { timeout: 60000 }).catch(() => errors.push(`${id}: it never got its skin`) && 0)) continue;
  errors.push(...await page.evaluate(() => {
    const e = cur, A = e.beast_, bad = [], say = why => bad.push(`${e.id}: ${why}`), press = k => CTL.animal.view(CTL.animal.views(e).find(v => v[1] === k));
    let skin; A.G.traverse(o => { if (o.isSkinnedMesh && !skin) skin = o; });
    const p = skin.geometry.attributes.position.array;
    if (p.length < 3000 || p.some(v => !Number.isFinite(v))) say('its skin is damaged');
    // inside out, it would show the inner wall of its far half, and both eyes from one side
    const I = skin.geometry.index.array, N = skin.geometry.attributes.normal.array; let out = 0;
    for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], u = [0, 1, 2].map(k => p[b + k] - p[a + k]), w = [0, 1, 2].map(k => p[c + k] - p[a + k]); if ((u[1] * w[2] - u[2] * w[1]) * N[a] + (u[2] * w[0] - u[0] * w[2]) * N[a + 1] + (u[0] * w[1] - u[1] * w[0]) * N[a + 2] > 0) out++; }
    if (out < I.length / 3 * .97) say(`its skin is inside out: only ${Math.round(out / I.length * 300)}% of it faces outwards`);
    let lo = 9, hi = -9; for (let i = 0; i < p.length; i += 3) { lo = Math.min(lo, p[i]); hi = Math.max(hi, p[i]); }
    if (hi - lo < .6 || hi - lo > 1.5) say(`it is ${(hi - lo).toFixed(2)} times as long as its page's size`);
    const pose = () => Object.values(A.J).map(b => b.rotation.z + b.position.x).join();
    if (e.walks !== 0) {
      const still = pose();
      press('walk'); ANIMAL.step(16);
      if (pose() === still) say('it does not walk');
      if (Object.values(A.J).some(b => !Number.isFinite(b.rotation.z + b.position.x + b.position.y))) say('a leg is broken while it walks');
      press('stand'); ANIMAL.step(16);
      if (pose() !== still) say('it does not stop walking');
    }
    if (e.person) press('who');
    return bad;
  }));
  if (await page.evaluate(() => !!cur.person)) await page.waitForFunction(() => cur.beast_.p?.beast_.ready, null, { timeout: 60000 }).catch(() => errors.push(`${id}: no person beside it`));
}
await browser.close();
server.close();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`${ids.length} living animals are fine.`);
