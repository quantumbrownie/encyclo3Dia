// Checks what the page says when it can't start: no 3D graphics, no entries, or a list of places that fails. Run: node tests/messages.mjs
// Set CHROME to a browser's path to use that one instead of Playwright's own.
import { chromium } from 'playwright';
import { serve } from '../tools/serve.mjs';

const BASE = '/encyclo3dia/', NO_3D = /can’t show 3D/, NO_ENTRIES = /could not load its entries/;
const server = await serve(8125, BASE);
const sandbox = process.env.CI || process.getuid?.() === 0 ? ['--no-sandbox'] : [];
const software = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--host-resolver-rules=MAP tiles.maps.eox.at ~NOTFOUND'];
const errors = [];
for (const [what, args, blocked, want] of [
  ['without 3D', ['--disable-3d-apis'], false, NO_3D],
  ['without entries', software, true, NO_ENTRIES],
]) {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: [...args, ...sandbox] });
  for (const [width, height] of [[390, 780], [1280, 800]]) {
    const page = await browser.newPage({ viewport: { width, height } });
    if (blocked) await page.route('**/data/entries.json', r => r.abort());
    await page.goto('http://localhost:8125' + BASE);
    await page.waitForFunction(() => !/^Loading/.test(document.getElementById('text').textContent), null, { timeout: 30000 }).catch(() => {});
    const said = await page.textContent('#text');
    if (!want.test(said)) errors.push(`${what}, ${width} wide: the page says "${said}"`);
    if (!await page.isVisible('#text')) errors.push(`${what}, ${width} wide: the message is hidden`);
    await page.close();
  }
  await browser.close();
}
// a list that fails to load must leave the article alone, and be asked for again
{
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: [...software, ...sandbox] });
  for (const file of ['places', 'countries']) {
    const page = await browser.newPage({ viewport: { width: 390, height: 780 } });
    let down = true;
    await page.route(`**/data/${file}.json`, async r => { if (!down) return r.continue(); await page.waitForFunction(() => cur && ELS.length, null, { timeout: 60000 }); await r.abort(); });
    await page.goto('http://localhost:8125' + BASE + '#mars');
    await page.waitForFunction(() => late, null, { timeout: 60000 }).catch(() => errors.push(`without ${file}.json: the page never noticed`));
    await page.waitForTimeout(500);
    const said = await page.textContent('#text');
    if (!/cold desert world/.test(said)) errors.push(`without ${file}.json: the article about Mars says "${said}"`);
    if (!await page.evaluate(() => { $('q').value = 'Xanthi'; suggest(); return /Trying again/.test($('list').textContent); })) errors.push(`without ${file}.json: the search does not say that places are missing`);
    down = false;
    await page.waitForFunction(() => PLACES && COUNTRIES.length && search('Xanthi').length, null, { timeout: 60000 }).catch(() => errors.push(`${file}.json was not asked for again`));
    await page.close();
  }
  await browser.close();
}
server.close();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('The page says the right thing without 3D graphics, without entries, and while a list is missing.');
