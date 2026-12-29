// Checks that every page can be found and shared: its own address, title, description, preview and links, old #links, the Back button, and the article without 3D.
// Run: node tools/build.mjs, then node tests/addresses.mjs
// Set CHROME to a browser's path to use that one instead of Playwright's own.
import { chromium } from 'playwright';
import fs from 'fs';
import { home } from '../tools/html.mjs';
import { at, readAll } from '../tools/pages.mjs';
import { serve } from '../tools/serve.mjs';

const errors = [], is = (what, got, want) => got === want || errors.push(`${what}: got "${got}", not "${want}"`);

/* ---------- the files that search engines and chat apps read ---------- */
const pages = readAll(), live = home(), ids = new Set(pages.map(e => e.id)), read = f => fs.readFileSync(at('site', f), 'utf8');
const links = html => [...html.matchAll(/<a (?:[^>]*?\s)?href="([^":#]+)"/g)].map(m => m[1]), graph = new Map();
for (const e of pages) {
  const html = read(e.id + '.html'), tag = re => html.match(re)?.[1] || '';
  is(`${e.id}, canonical address`, tag(/<link rel="canonical" href="([^"]*)"/), live + e.id);
  if (tag(/<meta name="description" content="([^"]*)"/).length < 20) errors.push(`${e.id}: no description`);
  const pic = tag(/<meta property="og:image" content="([^"]*)"/).replace(live, '');
  if (!fs.existsSync(at('site', pic))) errors.push(`${e.id}: its preview ${pic} is missing`);
  if (!html.includes(`<p id="text">${e.text.slice(0, 20).replace(/&/g, '&amp;').replace(/"/g, '&quot;')}`)) errors.push(`${e.id}: the article isn't in the page`);
  for (const l of links(html)) if (!ids.has(l)) errors.push(`${e.id}: links to ${l}, which has no page`);
  graph.set(e.id, links(html));
}
const seen = new Set(links(read('index.html'))), queue = [...seen];
for (let i; (i = queue.pop());) for (const l of graph.get(i) || []) if (!seen.has(l)) { seen.add(l); queue.push(l); }
for (const i of ids) if (!seen.has(i)) errors.push(`${i}: no chain of links leads there from the front page`);
is('addresses in sitemap.xml', read('sitemap.xml').match(/<loc>/g).length, pages.filter(e => !e.noindex).length + 1);

/* ---------- in a browser ---------- */
const BASE = '/encyclo3dia/', site = 'http://localhost:8134' + BASE, server = await serve(8134, BASE);
const start = args => chromium.launch({ executablePath: process.env.CHROME || undefined, args: [...args, ...(process.env.CI || process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
let browser = await start(['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--host-resolver-rules=MAP tiles.maps.eox.at ~NOTFOUND']);
let page = await browser.newPage({ viewport: { width: 1000, height: 640 }, reducedMotion: 'reduce' });
page.on('pageerror', e => errors.push(e.message));
page.on('response', r => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
const open = id => page.waitForFunction(id => cur && cur.id === id, id, { timeout: 60000 }).catch(() => errors.push(`"${id}" never opened at ${page.url()}`));
const where = async (what, address, title) => {
  is(what + ', address', page.url(), site + address); is(what + ', title', await page.title(), title);
  is(what + ', address to share', await page.getAttribute('link[rel=canonical]', 'href'), site + address);
};

await page.goto(site); await open('earth');
await where('front page', '', 'encyclo3Dia, a 3D encyclopedia of everything');
await page.evaluate(() => visit(BY.mars)); await open('mars'); await where('from Earth to Mars', 'mars', 'Mars | encyclo3Dia');
await page.waitForFunction(() => PLACES && COUNTRIES.length, null, { timeout: 60000 });
await page.evaluate(() => visit(find('c-nz'))); await open('c-nz'); await where('a country without a page', '#c-nz', 'New Zealand | encyclo3Dia');
await page.evaluate(() => visit(BY.jupiter)); await open('jupiter'); await where('Jupiter', 'jupiter', 'Jupiter | encyclo3Dia');
await page.goBack(); await open('c-nz'); await where('back', '#c-nz', 'New Zealand | encyclo3Dia');
await page.goBack(); await open('mars'); await where('back again', 'mars', 'Mars | encyclo3Dia');
await page.goBack(); await open('earth'); await where('back to the start', '', 'encyclo3Dia, a 3D encyclopedia of everything');
await page.goForward(); await open('mars'); await where('forward', 'mars', 'Mars | encyclo3Dia');
await page.click('#logo'); await open('earth'); await where('the logo', 'earth', 'Earth | encyclo3Dia');

await page.goto('about:blank'); await page.goto(site + '#mars'); await open('mars'); await where('an old link', 'mars', 'Mars | encyclo3Dia');
await page.goto(site + '#c-nz'); await open('c-nz'); await where('a link to a country', '#c-nz', 'New Zealand | encyclo3Dia');

await page.goto(site + 'mars?x=1'); await open('mars'); await page.evaluate(() => visit(BY.jupiter)); await open('jupiter');
is('a setting in the address, after moving on', page.url(), site + 'jupiter?x=1');
is('a setting in the address, address to share', await page.getAttribute('link[rel=canonical]', 'href'), site + 'jupiter');

// an article that is opened before the 3D view is there stays open, at the same place
let go; const gate = new Promise(ok => { go = ok; });
await page.route('**/data/entries.json', async r => { await gate; await r.continue(); });
await page.goto(site + 'mars'); await page.click('#read');
const at0 = await page.evaluate(() => { const p = document.getElementById('panel'); p.scrollTop = 300; return p.scrollTop; });
go(); await open('mars'); await page.waitForTimeout(500);
is('an article opened early, still open', await page.getAttribute('#read', 'aria-expanded'), 'true');
is('an article opened early, scrolled to', await page.evaluate(() => document.getElementById('panel').scrollTop), at0);
await browser.close();

// without 3D graphics the article is still there to read, with links that work
browser = await start(['--disable-3d-apis']);
for (const [width, height] of [[390, 780], [1280, 800]]) {
  page = await browser.newPage({ viewport: { width, height } });
  await page.goto(site + 'mars');
  await page.waitForFunction(() => !document.getElementById('note').hidden, null, { timeout: 30000 }).catch(() => errors.push('without 3D: the page never says so'));
  if (!/cold desert world/.test(await page.textContent('#text'))) errors.push('without 3D: the article is gone');
  if (!await page.isVisible('#parts h2') || !await page.isVisible('#refs a')) errors.push(`without 3D, ${width} wide: the full article isn't open`);
  await page.click('#kids a[href="olympus-mons"]'); await page.waitForURL(site + 'olympus-mons');
  is('without 3D, next article', await page.textContent('#name'), 'Olympus Mons');
  await page.close();
}
// a slip in an address
page = await browser.newPage(); let sent = '';
await page.route(live + '**', r => { sent = r.request().url(); return r.fulfill({ body: '' }); });
await page.goto(site + 'Olympus-Mons/'); await page.waitForURL(live + '**').catch(() => {}); is('a slip in an address', sent, live + 'olympus-mons');
await page.goto(site + 'no-such-page'); if (!/no page at this address/.test(await page.textContent('h1'))) errors.push('a wrong address: nothing says so');
await browser.close();
server.close();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`${pages.length} pages have an address, a description, a preview and links, and the browser keeps up with them.`);
