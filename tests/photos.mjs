// Checks the satellite photos on the close-up globe, with a stand-in for the photo service. Run: node tests/photos.mjs
import { chromium } from 'playwright';
import { serve } from '../tools/serve.mjs';

const server = await serve(8141, '/encyclo3dia/');
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.env.CI || process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const page = await (await browser.newContext({ viewport: { width: 800, height: 700 }, reducedMotion: 'reduce' })).newPage();
const errors = [], ok = (yes, what) => yes || errors.push(what);
page.on('pageerror', e => errors.push(e.message));
let asked = 0, away = false, hang = false;
// a plain green square, 1 dot
const tile = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mMwaXD4DwADdQHBvjQ9ZQAAAABJRU5ErkJggg==', 'base64');
await page.route(/tiles\.maps\.eox\.at/, r => { asked++; return hang ? new Promise(() => {}) : away ? r.abort() : r.fulfill({ body: tile, contentType: 'image/png', headers: { 'access-control-allow-origin': '*' } }); });

await page.goto('http://localhost:8141/encyclo3dia/');
await page.waitForFunction(() => ELS.length && cur && PLACES, null, { timeout: 60000 });
await page.waitForTimeout(1500);
ok(asked === 0, `the first view asked for ${asked} photos`);

// scrolling in with the mouse on the front page brings the map and the photos, though that page needed neither
const p0 = await page.context().newPage(); let near = 0;
p0.on('pageerror', e => errors.push(e.message));
await p0.route(/tiles\.maps\.eox\.at/, r => { near++; return r.fulfill({ body: tile, contentType: 'image/png', headers: { 'access-control-allow-origin': '*' } }); });
await p0.goto('http://localhost:8141/encyclo3dia/');
await p0.waitForFunction(() => ELS.length && cur && PLACES, null, { timeout: 60000 });
await p0.mouse.move(400, 200);
for (let i = 0; i < 60 && await p0.evaluate(() => L > 5.2); i++) { await p0.mouse.wheel(0, -240); await p0.waitForTimeout(120); }
await p0.waitForFunction(() => WORLD.on && patches[2].see === 1 && [...PHOTOS.T.values()].some(t => t.c), null, { timeout: 30000 }).catch(async () => errors.push(`scrolling in from the front page shows no photos (${near} asked for, L ${await p0.evaluate(() => L)})`));
await p0.close();

const go = (la, lo, l) => page.evaluate(([la, lo, l]) => { wander(); place(roam, onBall(la, lo).applyQuaternion(BY.earth.q)); roam.el = 1.555; L = l; dirty = true; }, [la, lo, l]);
const done = () => page.waitForFunction(() => WORLD.on && PHOTOS.tone && patches[2].L !== 99 && !PHOTOS.busy && !PHOTOS.ready.length && !PHOTOS.soon && [...PHOTOS.N.values()].flat().every(t => PHOTOS.T.has(t.k)), null, { timeout: 30000 });
const look = () => page.evaluate(() => { const x = patches[2].c.getContext('2d'), d = x.getImageData(1024, 1024, 1, 1).data; return { dot: [...d], photo: document.querySelector('#shots [data-p="1"]').getAttribute('aria-pressed'), bar: !$('shots').hidden, by: $('shotby').hidden ? '' : $('shotby').textContent, link: !!$('shotby').querySelector('a[href="https://cloudless.eox.at"]') }; });

await go(25.7, 32.62, 4.9); await done(); await page.waitForTimeout(300);
let v = await look();
ok(asked > 20 && asked < 220, `one view asked for ${asked} photos`);
ok(v.bar && v.photo === 'true', 'the switch is not on Photo');
ok(/EOX/.test(v.by) && v.link, 'the credit is missing');
// at every width of a computer window, the credits and the buttons are whole and clear of each other
for (const w of [820, 860, 900, 901, 960, 1000, 1060, 1120, 1121, 1200, 1300, 1301, 1440]) {
  await page.setViewportSize({ width: w, height: 700 }); await page.waitForTimeout(250);
  const bad = await page.evaluate(() => {
    const B = {}, words = (k, e) => { const r = document.createRange(); r.selectNodeContents(e); B[k] = r.getBoundingClientRect(); };
    words('photo credit', $('shotby')); words('map credit', document.querySelector('#panel summary'));
    for (const id of ['mapbtn', 'shots', 'compass', 'lean', 'tools', 'read']) if ($(id).getClientRects().length) B[id] = $(id).getBoundingClientRect();
    const k = Object.keys(B), out = k.filter(i => B[i].left < 0 || B[i].right > innerWidth).map(i => i + ' is cut off');
    k.forEach((i, n) => k.slice(n + 1).forEach(j => { const a = B[i], b = B[j]; if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) out.push(i + ' lies on ' + j); }));
    return out;
  });
  ok(!bad.length, `${w} wide: ${bad.join(', ')}`);
}
await page.setViewportSize({ width: 800, height: 700 }); await done(); await page.waitForTimeout(300);
const green = (await look()).dot;
await page.click('#shots [data-p="0"]'); await page.waitForTimeout(700);
v = await look();
ok(v.photo === 'false' && !v.by, 'Map does not switch the photos off');
ok(String(v.dot) !== String(green), 'the picture did not change for Map');
await page.click('#shots [data-p="1"]'); await done(); await page.waitForTimeout(400);
ok(String((await look()).dot) === String(green), 'Photo does not bring the photos back');

// the service goes away: the drawn map comes back, and no more than a few requests are made
away = true; asked = 0;
await go(46.62, 7.95, 4.9);
await page.waitForFunction(() => performance.now() < PHOTOS.until, null, { timeout: 30000 }).catch(() => errors.push('it never gave up on a service that is away'));
await page.waitForTimeout(800);
v = await look();
ok(asked < 20, `asked ${asked} times while the service was away`);
ok(!v.by && !v.bar, 'the credit or the switch stayed without photos');
ok(v.dot[3] === 255, 'the map is empty while the service is away');

// trying again must not change what is shown until a photo really comes
hang = true; asked = 0;
await page.evaluate(() => { PHOTOS.until = 0; PHOTOS.T.clear(); CITY.redraw(); });
await page.waitForTimeout(1500);
ok(asked > 0, 'it never tried the service again');
ok(String((await look()).dot) === String(v.dot), 'the map changed while it was only trying the service again');

// a page that needs only a few tiles gets the drawn map too, and the photos come when the service does
const p2 = await page.context().newPage(); let up = false;
await p2.route(/tiles\.maps\.eox\.at/, r => up ? r.fulfill({ body: tile, contentType: 'image/png', headers: { 'access-control-allow-origin': '*' } }) : r.abort());
await p2.goto('http://localhost:8141/encyclo3dia/');
await p2.waitForFunction(() => ELS.length && cur && PLACES, null, { timeout: 60000 });
await p2.evaluate(() => visit(BY.horse, true));
await p2.waitForFunction(() => WORLD.on && PHOTOS.tone && !PHOTOS.can(), null, { timeout: 30000 }).catch(() => errors.push('the horse page waits for photos that never come'));
up = true;
await p2.evaluate(() => { PHOTOS.until = 0; PHOTOS.T.clear(); CITY.redraw(); });
await p2.waitForFunction(() => PHOTOS.can() && patches[2].see === 1 && [...PHOTOS.T.values()].some(t => t.c), null, { timeout: 30000 }).catch(() => errors.push('the photos did not come back with the service'));

await browser.close(); server.close();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('Photos on the globe work, and the drawn map stands in when the service is away.');
