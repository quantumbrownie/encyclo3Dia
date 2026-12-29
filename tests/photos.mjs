// Checks the satellite photos on the close-up globe, with a stand-in for the photo service. Run: node tests/photos.mjs
import { chromium } from 'playwright';
import { serve } from '../tools/serve.mjs';

const server = await serve(8141, '/encyclo3dia/');
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.env.CI || process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const page = await (await browser.newContext({ viewport: { width: 800, height: 700 }, reducedMotion: 'reduce' })).newPage();
const errors = [], ok = (yes, what) => yes || errors.push(what);
page.on('pageerror', e => errors.push(e.message));
let asked = 0, away = false;
// a plain green square, 1 dot
const tile = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mMwaXD4DwADdQHBvjQ9ZQAAAABJRU5ErkJggg==', 'base64');
await page.route(/tiles\.maps\.eox\.at/, r => { asked++; return away ? r.abort() : r.fulfill({ body: tile, contentType: 'image/png', headers: { 'access-control-allow-origin': '*' } }); });

await page.goto('http://localhost:8141/encyclo3dia/');
await page.waitForFunction(() => ELS.length && cur && PLACES, null, { timeout: 60000 });
await page.waitForTimeout(1500);
ok(asked === 0, `the first view asked for ${asked} photos`);

const go = (la, lo, l) => page.evaluate(([la, lo, l]) => { loadMap(); wander(); place(roam, onBall(la, lo).applyQuaternion(BY.earth.q)); roam.el = 1.555; L = l; dirty = true; }, [la, lo, l]);
const done = () => page.waitForFunction(() => MAP && PHOTOS.tone && patches[2].L !== 99 && !PHOTOS.busy && !PHOTOS.ready.length && !PHOTOS.soon && [...PHOTOS.N.values()].flat().every(t => PHOTOS.T.has(t.k)), null, { timeout: 30000 });
const look = () => page.evaluate(() => { const x = patches[2].c.getContext('2d'), d = x.getImageData(1024, 1024, 1, 1).data; return { dot: [...d], photo: document.querySelector('#shots [data-p="1"]').getAttribute('aria-pressed'), bar: !$('shots').hidden, by: $('shotby').hidden ? '' : $('shotby').textContent, link: !!$('shotby').querySelector('a[href="https://cloudless.eox.at"]') }; });

await go(25.7, 32.62, 4.9); await done(); await page.waitForTimeout(300);
let v = await look();
ok(asked > 20 && asked < 220, `one view asked for ${asked} photos`);
ok(v.bar && v.photo === 'true', 'the switch is not on Photo');
ok(/EOX/.test(v.by) && v.link, 'the credit is missing');
const green = v.dot;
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

await browser.close(); server.close();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('Photos on the globe work, and the drawn map stands in when the service is away.');
