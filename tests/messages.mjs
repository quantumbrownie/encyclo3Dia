// Checks what the page says when it can't start: no 3D graphics, or no entries. Run: node tests/messages.mjs
// Set CHROME to a browser's path to use that one instead of Playwright's own.
import { chromium } from 'playwright';
import { serve } from '../tools/serve.mjs';

const BASE = '/encyclo3dia/', NO_3D = /can’t show 3D/, NO_ENTRIES = /could not load its entries/;
const server = await serve(8125, BASE);
const sandbox = process.env.CI || process.getuid?.() === 0 ? ['--no-sandbox'] : [];
const software = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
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
    await page.close();
  }
  await browser.close();
}
server.close();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('The page says the right thing without 3D graphics and without entries.');
