// Checks that pages left behind give back their graphics memory and look the same when opened again, and that the view recovers when the browser takes the graphics card away. Run: node tests/memory.mjs
// Set CHROME to a browser's path to use that one instead of Playwright's own.
import { chromium } from 'playwright';
import { serve } from '../tools/serve.mjs';

const BASE = '/encyclo3dia/', PORT = 8134;
const server = await serve(PORT, BASE);
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--host-resolver-rules=MAP tiles.maps.eox.at ~NOTFOUND', ...(process.env.CI || process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const errors = [];
const page = await (await browser.newContext({ viewport: { width: 390, height: 780 }, reducedMotion: 'reduce' })).newPage();
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => /THREE.*(error|warn)/i.test(m.text()) && !/context lost/i.test(m.text()) && errors.push(m.text()));
await page.goto(`http://localhost:${PORT}${BASE}`);
await page.waitForFunction(() => ELS.length && cur && PLACES, null, { timeout: 60000 });
// a small copy of the 3D picture, once nothing more has arrived for it for a while
const picture = () => page.evaluate(async () => {
  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); c.width = 65; c.height = 130;
  const take = () => { draw(); x.drawImage($('gl'), 0, 0, 65, 130); return [...x.getImageData(0, 0, 65, 130).data]; };
  let was = take(), same = 0;
  for (let i = 0; i < 60 && same < 5; i++) { await new Promise(r => setTimeout(r, 300)); const now = take(); same = now.every((v, k) => Math.abs(v - was[k]) < 3) ? same + 1 : 0; was = now; }
  return was;
});
const open = id => page.evaluate(id => visit(BY[id], true), id);
const differs = (a, b) => a.reduce((n, v, i) => n + Math.abs(v - b[i]), 0) / a.length;
const plain = a => { const n = a.filter((_, i) => i % 4 < 3); return Math.max(...n) - Math.min(...n) < 20; };

const ids = ['mars', 'saturn', 'horse', 'big-ben', 'grand-canyon', 'egypt', 'cell', 'heart', 'milky-way', 'titanic'];
for (const id of ids) if (!await page.evaluate(id => !!BY[id], id)) errors.push(`there is no page called ${id}`);
const first = {};
for (const id of ids.filter(i => !errors.some(e => e.endsWith(i)))) {
  await open(id);
  first[id] = await picture();
  if (plain(first[id])) errors.push(`${id}: the 3D view is empty`);
}
// with no room at all, only what is on show may stay
await page.evaluate(() => { tidy.room = 0; visit(BY.moon, true); });
const before = await page.evaluate(() => R.info.memory.geometries);
await page.waitForTimeout(3700);
const after = await page.evaluate(() => { draw(); return R.info.memory.geometries; });
if (!(after < before / 2)) errors.push(`old pages kept their graphics memory: ${before} shapes before, ${after} after`);
for (const id of Object.keys(first)) {
  await open(id);
  const d = differs(first[id], await picture());
  if (d > 1.5) errors.push(`${id}: it looks different when opened again (${d.toFixed(1)})`);
}
// losing the graphics card
await open('mars');
const mars = await picture();
await page.evaluate(() => { self.CARD = R.getContext().getExtension('WEBGL_lose_context'); CARD.loseContext(); });
await page.waitForFunction(() => !$('note').hidden && /has stopped/.test($('note').textContent), null, { timeout: 20000 }).catch(() => errors.push('nothing is said when the 3D view stops'));
await page.evaluate(() => CARD.restoreContext());
await page.waitForFunction(() => $('note').hidden && !dirty && $('gl').style.visibility === '', null, { timeout: 20000 }).catch(() => errors.push('the message stays, or nothing is drawn, after the graphics card comes back'));
const d = differs(mars, await picture());
if (d > 1.5) errors.push(`Mars looks different after the graphics card came back (${d.toFixed(1)})`);
await browser.close();
server.close();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('Old pages give back their graphics memory and look the same again, and the view recovers when it is lost.');
