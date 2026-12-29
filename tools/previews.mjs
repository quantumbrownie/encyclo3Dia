// Takes the preview pictures that show when someone shares a link to a page. Run: node tools/previews.mjs
// That makes the ones that are missing. Name pages to take theirs again: node tools/previews.mjs mars jupiter
// After a change to all of them, such as a new logo: node tools/previews.mjs --all
// "front" is the picture for the front page, and for any page without one of its own.
// Set CHROME to a browser's path to use that one instead of Playwright's own.
import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import { at, readAll } from './pages.mjs';
import { serve } from './serve.mjs';

const OUT = process.env.OUT || at('site/img/preview'), pages = readAll(), all = ['front', ...pages.map(e => e.id)], args = process.argv.slice(2), asked = args[0] === '--all' ? all : args;
const wrong = asked.filter(i => !all.includes(i));
if (wrong.length) { console.error('No page is called ' + wrong.join(', ')); process.exit(1); }
const todo = asked.length ? asked : all.filter(i => !fs.existsSync(path.join(OUT, i + '.jpg')));
fs.mkdirSync(OUT, { recursive: true });

// the page as it is on a computer, with only the view, the name, the line under it and the logo
const CSS = `#form,#mapbtn,#nav,#tools,#menu,#list,#note,#crumb,#lead,#panel>:not(#name,#kind){display:none!important}
#logo{margin:22px 0 0 14px!important}#logo img{height:60px!important}#panel{left:46px!important;bottom:40px!important;width:1000px!important;max-width:none!important}
#name{font-size:76px!important;font-weight:400!important;text-wrap:balance;text-shadow:0 0 24px #04070d,0 0 6px #04070d}#kind{font-size:32px!important;color:#d5e2f5!important;margin-top:12px!important;text-shadow:0 0 14px #04070d,0 0 4px #04070d}`;

const server = await serve(0), site = `http://localhost:${server.address().port}/`, queue = [...todo];
let done = 0;
await Promise.all([...Array(Math.min(3, todo.length))].map(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--host-resolver-rules=MAP tiles.maps.eox.at ~NOTFOUND', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
  for (let id; (id = queue.shift());) {
    // a new page each time, so that nothing is left over from the one before
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' });
    // early afternoon at the place itself, or over Asia and Australia, which the globe shows first, so that nothing is in the dark
    const e = pages.find(e => e.id === id) || {}, on = e.on, noon = 12 - (on?.[0] === 'earth' ? on[2] : 110) / 15;
    try {
      await page.clock.setFixedTime(Date.UTC(2026, 2, 20) + (noon + 1) * 36e5);
      await page.goto(site + (id === 'front' ? '' : id));
      // the names in the view say where a place is on the map, which star is which, and the paths of the stars at the centre of the galaxy. On anything else they are clutter at this size
      await page.addStyleTag({ content: CSS + (on && e.model === 'none' || e.con || e.model === 'sstars' ? '' : '#c{display:none!important}') });
      await page.waitForFunction(() => cur, null, { timeout: 60000 });
      await page.evaluate(() => PIC.rest(45000));
      await page.evaluate(() => { LOOK.zoom = () => 1.2; LOOK.free = (W, H) => [W * .27, 40, H - 40]; size(); });
      await page.waitForTimeout(2000);
      // a whole journey is mostly dark, so show the ship: of the views on offer, the closest
      if (await page.evaluate(() => { const V = cur.trip?.views || [], b = cur.mission ? $('trip').querySelector('[data-v="ride"]') : V.length && $('views').children[V.indexOf(V.reduce((a, v) => v[2] < a[2] ? v : a))]; if (b) b.click(); return !!b; })) await page.waitForTimeout(6000);
      if (id === 'front') await page.evaluate(() => { $('name').textContent = 'encyclo3Dia'; $('kind').textContent = 'A 3D encyclopedia of everything'; });
      await page.screenshot({ path: path.join(OUT, id + '.jpg'), type: 'jpeg', quality: 78, timeout: 120000 });
      console.log(`${++done} of ${todo.length}: ${id}`);
    } catch (e) { console.error(`${id}: ${e.message.split('\n')[0]}`); process.exitCode = 1; }
    await page.close();
  }
  await browser.close();
}));
server.close();
