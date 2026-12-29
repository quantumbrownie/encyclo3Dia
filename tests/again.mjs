// Checks a second visit: files come from the reader's own device, a change to the site shows at once, and it opens without a connection. Run: node tests/again.mjs
// Set CHROME to a browser's path to use that one instead of Playwright's own.
import fs from 'fs';
import os from 'os';
import path from 'path';
import { createHash } from 'crypto';
import { chromium } from 'playwright';
import { serve } from '../tools/serve.mjs';
import { list } from '../tools/files.mjs';
import { at } from '../tools/pages.mjs';

const BASE = '/encyclo3dia/', PORT = 8138, URL_ = `http://localhost:${PORT}${BASE}`, errors = [];
// a copy of the site that can be changed, made of links to the real files
list();
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'site-')), link = d => { for (const f of fs.readdirSync(at('site', d))) if (path.join(d, f) !== 'data') fs.symlinkSync(at('site', d, f), path.join(root, d, f)); };
fs.mkdirSync(path.join(root, 'data')); link(''); link('data');
const change = (f, text) => {
  const put = (f, t) => { fs.rmSync(path.join(root, f)); fs.writeFileSync(path.join(root, f), t); };
  put(f, text);
  const all = fs.readFileSync(path.join(root, 'data/files.txt'), 'utf8').split('\n').map(l => l.startsWith(f + ' ') ? `${f} ${createHash('sha256').update(text).digest('hex').slice(0, 12)} ${Buffer.byteLength(text)}` : l);
  put('data/files.txt', all.join('\n'));
};
let asked = [];
const server = await serve(PORT, BASE, { root, age: 600, seen: f => asked.push(f) }); // GitHub also lets browsers keep a file for 10 minutes
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--host-resolver-rules=MAP tiles.maps.eox.at ~NOTFOUND', ...(process.env.CI || process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const context = await browser.newContext({ viewport: { width: 390, height: 780 } });
const visit = async (address, what) => {
  asked = [];
  const page = await context.newPage();
  page.on('pageerror', e => errors.push(`${what}: ${e.message}`));
  await page.goto(URL_ + address + '?store');
  await page.waitForFunction(() => cur && PLACES && ELS.length && AREA.ix && !PIC.busy && !PIC.done.length, null, { timeout: 60000 }).catch(() => errors.push(`${what}: the page never finished`));
  return page;
};
const kept = page => page.evaluate(async () => (await (await caches.open('files')).keys()).length);

// the first visit works as ever, and what it loaded is kept afterwards
let page = await visit('mars', 'the first visit');
for (let was = -1, i = 0; i < 40; i++) { await page.waitForTimeout(1000); const n = await kept(page); if (n > 50 && n === was) break; was = n; }
if (await kept(page) < 50) errors.push(`after the first visit only ${await kept(page)} files were kept`);
if (new Set(asked).size < asked.filter(f => f !== 'mars').length) errors.push('keeping files downloaded some of them again: ' + asked.filter((f, i) => asked.indexOf(f) !== i).join(', '));
await page.close();

// the second visit asks only for the article and the list of files
const ALWAYS = ['mars', 'data/files.txt', 'sw.js'];
page = await visit('mars', 'the second visit');
{ const more = asked.filter(f => !ALWAYS.includes(f)); if (more.length) errors.push(`the second visit still downloaded ${more.length} files: ${more.slice(0, 9).join(', ')}`); }
await page.close();

// a change is there at the next visit, and nothing else is downloaded
change('app.js', fs.readFileSync(at('site/app.js'), 'utf8') + '\nself.CHANGED=1;');
page = await visit('mars', 'a visit after a change');
if (!await page.evaluate(() => self.CHANGED)) errors.push('a visit after a change showed the old version');
{ const more = asked.filter(f => !ALWAYS.includes(f)); if (more.join() !== 'app.js') errors.push(`after a change to app.js, these were downloaded: ${more.slice(0, 9).join(', ')}`); }
await page.waitForTimeout(2500);
if (await page.evaluate(async () => (await (await caches.open('files')).keys()).filter(q => q.url.includes('/app.js')).length) !== 1) errors.push('the old app.js is still kept');
await page.close();

// without a connection it still opens, also at an address that wasn't visited
server.closeAllConnections(); await new Promise(ok => server.close(ok));
for (const id of ['mars', 'jupiter']) {
  page = await context.newPage();
  await page.goto(URL_ + id + '?store').catch(e => errors.push(`${id} without a connection: ${e.message}`));
  await page.waitForFunction(id => cur?.id === id, id, { timeout: 30000 }).catch(() => errors.push(`${id} did not open without a connection`));
  await page.close();
}
await browser.close();
fs.rmSync(root, { recursive: true });
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('A second visit uses the files on the device, shows changes at once, and works without a connection.');
