// Opens every page in a real browser and reports errors. Run: npm test
// The site loads nothing from other sites, except the photos of the Earth's surface (site/photos.js), which are blocked here.
// Set CHROME to a browser's path to use that one instead of Playwright's own.
import { chromium } from 'playwright';
import { serve } from '../tools/serve.mjs';

const BASE = '/encyclo3dia/'; // GitHub Pages puts a site in a folder like this
const server = await serve(8124, BASE);
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--host-resolver-rules=MAP tiles.maps.eox.at ~NOTFOUND', ...(process.env.CI || process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const page = await (await browser.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' })).newPage();
const errors = [], outside = new Set();
let now = 'start';
page.on('pageerror', e => errors.push(`${now}: ${e.message}`));
// the graphics chip refused something, which leaves a hole in the picture
page.on('console', m => /GL_INVALID/.test(m.text()) && errors.push(`${now}: ${m.text()}`));
page.on('response', r => r.status() >= 400 && errors.push(`${now}: ${r.status()} ${r.url()}`));
page.on('request', r => { if (/^https?:/.test(r.url()) && !r.url().startsWith('http://localhost:8124' + BASE) && !r.url().startsWith('https://tiles.maps.eox.at/wmts/')) outside.add(r.url()); });

await page.goto('http://localhost:8124' + BASE);
await page.waitForFunction(() => ELS.length && cur && PLACES, null, { timeout: 60000 });
const ids = await page.evaluate(() => random.all);
for (const id of ids) {
  now = id;
  const wrong = await page.evaluate(async id => {
    try { await visit(BY[id], true); return cur.id === id || cur.atom ? '' : `opened ${cur.id} instead`; } catch (e) { return String(e); }
  }, id);
  if (wrong) errors.push(`${id}: ${wrong}`);
  await page.waitForTimeout(60);
}
// ground with real heights is drawn once before its photo is unpacked, so stay until the photo shows
for (const id of await page.evaluate(() => ENT.filter(e => e.model === 'land').map(e => e.id))) {
  now = id;
  await page.evaluate(id => visit(BY[id], true), id);
  await page.waitForFunction(id => BY[id].land?.uniforms.a0.value === 1, id, { timeout: 30000 }).catch(() => errors.push(`${id}: the photo of the ground never came`));
  await page.waitForTimeout(400);
}
now = 'end';
await page.waitForTimeout(1500);
if (outside.size) errors.push('loaded from other sites: ' + [...outside].join(' '));
await browser.close();
server.close();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`Opened ${ids.length} pages with no errors.`);
