// Opens every page that has scripts of its own at its own address, one page to a tab, and draws all its sections. A script that the build missed shows up as an error. Run: node tests/alone.mjs
// Set CHROME to a browser's path to use that one instead of Playwright's own.
import fs from 'fs';
import { chromium } from 'playwright';
import { serve } from '../tools/serve.mjs';
import { at } from '../tools/pages.mjs';

const BASE = '/encyclo3dia/', PORT = 8139, errors = [];
const server = await serve(PORT, BASE);
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--host-resolver-rules=MAP tiles.maps.eox.at ~NOTFOUND', ...(process.env.CI || process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const left = JSON.parse(fs.readFileSync(at('site/data/entries.json'), 'utf8')).filter(e => e.js).map(e => e.id), count = left.length;
const one = async id => {
  const page = await (await browser.newContext({ viewport: { width: 200, height: 320 } })).newPage(), said = new Set();
  page.on('pageerror', e => said.add(e.message));
  await page.route(/\/data\/(places|gaia|areas\/index|exoplanets)/, r => r.abort()); // not needed here
  await page.goto(`http://localhost:${PORT}${BASE}${id}`);
  await page.waitForFunction(id => cur?.id === id, id, { timeout: 60000 }).catch(() => said.add('it did not open'));
  for (const why of await page.evaluate(async () => {
    const out = [];
    for (let i = -1; i < cur.sections.length; i++) {
      SECTION.go(i);
      for (let j = 0; j < 6; j++) { await new Promise(ok => setTimeout(ok, 60)); try { for (let n = 0; n < 40; n++) step(60); dirty = true; draw(); } catch (e) { out.push(`${cur.sections[i]?.name || 'the start'}: ${e.message}`); break; } }
    }
    return out;
  })) said.add(why);
  for (const why of said) errors.push(`${id}: ${why}`);
  await page.context().close();
};
await Promise.all([1, 2, 3].map(async () => { while (left.length) { const id = left.shift(); await one(id).catch(e => errors.push(`${id}: ${e.message}`)); } }));
await browser.close();
server.close();
if (!count) errors.push('no page has scripts of its own');
if (errors.length) { console.error(errors.slice(0, 40).join('\n')); process.exit(1); }
console.log(`${count} pages have all the scripts they need.`);
