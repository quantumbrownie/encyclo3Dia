// Checks the order in which things load, and that pages are ready when a flight ends. Run: npm test
import { chromium } from 'playwright';
import { serve } from '../tools/serve.mjs';

const BASE = '/encyclo3dia/';
const server = await serve(8137, BASE);
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--host-resolver-rules=MAP tiles.maps.eox.at ~NOTFOUND', ...(process.env.CI || process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const errors = [];
const start = async (address, hold) => {
  const page = await (await browser.newContext({ viewport: { width: 390, height: 780 } })).newPage(), asked = [];
  page.on('pageerror', e => errors.push(`${address}: ${e.message}`));
  page.on('console', m => /THREE.*(error|warn)|GL_INVALID/i.test(m.text()) && errors.push(`${address}: ${m.text()}`));
  page.on('request', r => asked.push(r.url().split(BASE)[1]));
  let let_go; const gate = new Promise(ok => { let_go = ok; });
  if (hold) await page.route('**/' + hold, async r => { await gate; await r.continue().catch(() => {}); });
  await page.goto('http://localhost:8137' + BASE + address);
  await page.waitForFunction(() => cur, null, { timeout: 60000 });
  return { page, asked, let_go };
};
const list = 'data/places.json';

// the lists wait for the first page's pictures
{ const { page, asked, let_go } = await start('', 'img/earth/relief.jpg');
  await page.waitForTimeout(1500);
  if (asked.includes(list)) errors.push('the places were asked for before Earth had its pictures');
  let_go();
  await page.waitForFunction(() => PLACES && ELS.length, null, { timeout: 60000 }).catch(() => errors.push('the lists never came'));

  // an unpacked picture is the right way up: the top of Mars's map is its northern half
  const up = await page.evaluate(async () => { const c = document.createElement('canvas'); c.width = 1; c.height = 2; const x = c.getContext('2d'); x.fillStyle = '#f00'; x.fillRect(0, 0, 1, 1); const u = c.toDataURL(), t = new THREE.TextureLoader(); return new Promise(ok => t.load(u, q => { const d = document.createElement('canvas'); d.width = 1; d.height = 2; const y = d.getContext('2d'); y.drawImage(q.image, 0, 0); const p = y.getImageData(0, 0, 1, 2).data; ok(q.flipY ? p[0] === 255 : p[4] === 255); })); });
  if (!up) errors.push('pictures arrive the wrong way up');

  // a picture that isn't there is reported, and doesn't hold up the rest
  const gone = await page.evaluate(() => new Promise(ok => { new THREE.TextureLoader().load('data:image/png;base64,AAAA', () => ok('loaded'), undefined, () => ok('reported')); setTimeout(() => ok('silence'), 5000); }));
  if (gone !== 'reported') errors.push('a broken picture gave: ' + gone);

  // the graphics chip here can't make drawing programs in the background, so pretend that it can
  await page.evaluate(() => { AHEAD = true; });
  for (const id of ['saturn', 'heart', 'sagittarius-a', 'tyrannosaurus-rex']) {
    await page.evaluate(id => BY[id] && visit(BY[id]), id);
    await page.waitForFunction(() => !fl && cur.G && !cur.G.userData.wait && !PIC.busy, null, { timeout: 60000 }).catch(() => errors.push(`${id}: not ready after the flight`));
  }

  // a lost 3D view gets its pictures back
  await page.evaluate(() => visit(BY.mars, true));
  await page.waitForFunction(() => !PIC.busy && !PIC.done.length, null, { timeout: 60000 });
  const light = () => page.evaluate(() => { dirty = true; draw(); const c = document.createElement('canvas'); c.width = c.height = 40; const x = c.getContext('2d'); x.drawImage(document.getElementById('gl'), 0, 0, 40, 40); const p = x.getImageData(0, 0, 40, 40).data; let s = 0; for (let i = 0; i < p.length; i += 4) s += p[i]; return s / 1600; });
  // slow computers take a while to draw everything, so look until two looks in a row agree
  const steady = async () => { for (let was = -1, same = 0, i = 0; ; i++) { await page.waitForTimeout(700); const is = await light(); same = Math.abs(is - was) < .3 ? same + 1 : 0; was = is; if (same > 1 || i > 20) return is; } };
  const before = await steady();
  for (const [what, act] of [
    ['its pictures were taken off the graphics chip', () => { for (const t of [...PIC.have]) t.dispose(); }],
    ['a lost 3D view', () => { const x = R.getContext().getExtension('WEBGL_lose_context'); x.loseContext(); return new Promise(ok => setTimeout(() => { x.restoreContext(); ok(); }, 300)); }],
  ]) {
    await page.evaluate(act);
    await page.evaluate(() => { dirty = true; });
    await page.waitForTimeout(1000);
    await page.waitForFunction(() => { dirty = true; return cur.G.userData.m.every(([m]) => !m.map || m.map.image); }, null, { timeout: 30000 }).catch(() => errors.push(`Mars's picture didn't come back after ${what}`));
    const after = await steady();
    if (!(before > 5 && Math.abs(after - before) < before * .25)) errors.push(`Mars after ${what}: ${after.toFixed(1)} instead of ${before.toFixed(1)}`);
  }
  await page.close(); }

// turning to the search box doesn't wait
{ const { page, asked, let_go } = await start('', 'img/earth/relief.jpg');
  await page.evaluate(() => document.getElementById('q').dispatchEvent(new FocusEvent('focus')));
  await page.waitForTimeout(800);
  if (!asked.includes(list)) errors.push('the search box waited for the pictures');
  let_go(); await page.close(); }

// a page that is made from a list opens from its address
for (const [address, id] of [['#c-pt', 'c-pt'], ['#k-lyra', 'k-lyra'], ['#a-au-western-australia', 'a-au-western-australia']]) {
  const { page } = await start(address);
  await page.waitForFunction(id => cur.id === id, id, { timeout: 30000 }).catch(async () => errors.push(`${address} opened ${await page.evaluate(() => cur.id)}`));
  await page.close(); }

// a page's own code comes when it is wanted, and not before
{ const { page, asked, let_go } = await start('', 'music.js');
  if (asked.includes('sound.js') || asked.includes('music.js')) errors.push('the front page asked for the code of other pages');
  await page.evaluate(() => { visit(BY.sound, true); });
  await page.waitForTimeout(500);
  if (await page.evaluate(() => cur.id) !== 'earth') errors.push('Sound opened before its code was here');
  let_go();
  await page.waitForFunction(() => cur.id === 'sound', null, { timeout: 20000 }).catch(() => errors.push('Sound never opened'));
  // the last page asked for is the one that opens
  await page.evaluate(() => { visit(BY.water, true); visit(BY.mars, true); });
  await page.waitForFunction(() => IDEAS.waterball, null, { timeout: 20000 }).catch(() => errors.push("Water's code never came"));
  if (await page.evaluate(() => cur.id) !== 'mars') errors.push('a page opened after the reader had gone elsewhere');
  // without a connection the reader is told, and can try again
  await page.route('**/fire.js', r => r.abort());
  if (!await page.evaluate(async () => { await visit(BY.fire, true); return cur.id === 'mars' && !$('note').hidden; })) errors.push('nothing was said when Fire could not load');
  await page.unroute('**/fire.js');
  if (await page.evaluate(async () => { await visit(BY.fire, true); return cur.id; }) !== 'fire') errors.push('Fire did not open at the second try');
  await page.close(); }

await browser.close();
server.close();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('What the reader sees loads first, and pages are ready when a flight ends.');
process.exit();
