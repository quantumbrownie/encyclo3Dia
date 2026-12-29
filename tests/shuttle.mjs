// Checks the Space Shuttle page: the scan of Discovery loads, has all its parts and its true size, and the wheels and doors move. Run: node tests/shuttle.mjs
// Set CHROME to a browser's path to use that one instead of Playwright's own.
import { chromium } from 'playwright';
import { serve } from '../tools/serve.mjs';

const BASE = '/encyclo3dia/', PORT = 8147;
const server = await serve(PORT, BASE);
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--host-resolver-rules=MAP tiles.maps.eox.at ~NOTFOUND', ...(process.env.CI || process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const errors = [];
const page = await (await browser.newContext({ viewport: { width: 390, height: 780 }, reducedMotion: 'reduce' })).newPage();
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => /shuttle:|THREE.*(error|warn)|GL_INVALID/i.test(m.text()) && errors.push(m.text()));
await page.goto(`http://localhost:${PORT}${BASE}`);
await page.waitForFunction(() => ELS.length && cur && PLACES, null, { timeout: 60000 });
errors.push(...await page.evaluate(async () => {
  const bad = [];
  await CODE.get(BY['space-shuttle']);
  // the two things a scene may ask for before the scan has arrived
  const root = new THREE.Group(), G = new THREE.Group(); root.add(G); root.userData.m = [];
  const S = SHUTTLE.orbiter(G, root); S.wheels(true); S.doors(1);
  const P = await SHUTTLE.read(); await new Promise(r => setTimeout(r));
  for (const k of ['body', 'gear', 'shut', 'left', 'right', 'liningL', 'liningR']) if (!P[k]) bad.push(`the scan has no part called ${k}`);
  if (bad.length) return bad;
  const box = q => new THREE.Box3().setFromObject(q), s = box(G.children[0]).getSize(v3());
  if (Math.abs(s.x - 37.1) > .4) bad.push(`the orbiter is ${s.x.toFixed(1)} m long, not about 37`);
  if (Math.abs(s.z - 23.8) > .4) bad.push(`the orbiter is ${s.z.toFixed(1)} m wide, not about 24`);
  if (!S.gear.visible || S.shut.visible) bad.push('the wheels are not down');
  if (S.D.some(d => box(d).max.y > 1.6)) bad.push('the cargo doors are not open');
  S.wheels(false); S.doors(0);
  if (S.gear.visible || !S.shut.visible) bad.push('the wheels are not up');
  if (S.D.some(d => box(d).max.y < 2.3)) bad.push('the cargo doors are not shut');
  if (!root.userData.m.length) bad.push('the orbiter would not fade in and out with its scene');
  // cut into pieces, nothing is lost and both wings are there
  const area = g => { const p = g.attributes.position, I = g.index, n = I ? I.count : p.count, v = i => v3().fromBufferAttribute(p, I ? I.getX(i) : i); let s = 0; for (let i = 0; i < n; i += 3) s += v(i + 1).sub(v(i)).cross(v(i + 2).sub(v(i))).length() / 2; return s; };
  const R = await SHUTTLE.pieces(P), whole = area(P.body[0]), sum = Object.keys(R).filter(k => !/0$/.test(k)).reduce((n, k) => n + area(R[k]), 0);
  if (Math.abs(sum / whole - 1) > .001) bad.push(`the pieces cover ${(sum / whole * 100).toFixed(1)}% of the scan`);
  if (Math.abs(area(R.wingL) / area(R.wingR) - 1) > .1) bad.push('one wing has more in it than the other');
  return bad;
}));
// every scene draws at its start, middle and end
await page.evaluate(() => visit(BY['space-shuttle'], true));
await page.click('#read');
for (const [name, id] of await page.evaluate(() => cur.sections.filter(s => s.show).map(s => [s.name, s.show]))) {
  await page.evaluate(n => LIVES.show(n), name);
  if (!await page.waitForFunction(id => cur.idea === id && !fl, id, { timeout: 60000 }).catch(() => errors.push(`${name}: the view did not get there`) && 0)) continue;
  await page.evaluate(id => { const I = IDEAS[id], was = I.still; for (const t of [0, 2, 5, 9, 12, 16, 19, 25, 30]) { I.still = t; draw(); } I.still = was; }, id);
}
await browser.close();
server.close();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('The Space Shuttle is fine.');
