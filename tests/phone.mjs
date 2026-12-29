// Checks the layout on phones: room for the 3D view, the search icon, and nothing cut off. Run: node tests/phone.mjs
// Set CHROME to a browser's path to use that one instead of Playwright's own.
import { chromium } from 'playwright';
import { serve } from '../tools/serve.mjs';

const BASE = '/encyclo3dia/', PORT = 8130;
const server = await serve(PORT, BASE);
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--host-resolver-rules=MAP tiles.maps.eox.at ~NOTFOUND', ...(process.env.CI || process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const errors = [];
const page = await (await browser.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' })).newPage();
page.on('pageerror', e => errors.push(e.message));
await page.goto(`http://localhost:${PORT}${BASE}`);
await page.waitForFunction(() => ELS.length && cur && PLACES, null, { timeout: 60000 });
const check = async (what, test, arg) => { if (!await page.evaluate(test, arg)) errors.push(what); };
const open = id => page.evaluate(id => visit(BY[id], true), id);

// the welcome: on a first visit without an address, with room left for the view, and gone after the first page
{
  const share = await page.evaluate(() => $('hello')?.offsetHeight ? ($('panel').offsetTop - $('form').getBoundingClientRect().bottom) / innerHeight : 0);
  if (share < .55) errors.push(`the welcome is missing, or leaves the 3D view only ${Math.round(share * 100)}% of the height`);
  await page.click('#hello .about');
  await check('"About" does not open', () => $('about').open);
  await page.click('#about form button');
  for (const a of await page.evaluate(() => [...document.querySelectorAll('#start a')].map(a => a.getAttribute('href')))) await check(`the welcome leads to a page that isn't there: ${a}`, id => !!BY[id], a);
  await page.click('#start a');
  await check('the welcome stays after the first page is opened', () => cur.id !== 'earth' && !$('hello'));
}

// a page without sources for its facts says that nobody has checked it, also when it only says who made its model, and a page with sources doesn't
await check('the line about unchecked pages is on the wrong pages', () => ENT.filter(e => e.written).every(e => { refs(e); return $('unsure').hidden === !!e.sources?.some(([t]) => !t.startsWith('3D model, ') && !t.startsWith('Outline, ')) }));

// how much of the screen's height the 3D view gets on a page as it opens, and whether the way to the rest is in sight
for (const [id, share] of [['horse', .55], ['mars', .6], ['eiffel-tower', .6], ['heart', .4], ['everest', .5], ['ww2', .36], ['roman-empire', .36]]) {
  await open(id);
  await page.waitForTimeout(100);
  const got = await page.evaluate(() => ({ share: ($('panel').offsetTop - $('form').getBoundingClientRect().bottom) / innerHeight, more: $('read').getBoundingClientRect().bottom }));
  if (got.share < share) errors.push(`${id}: the 3D view gets ${Math.round(got.share * 100)}% of the height, not ${share * 100}%`);
  if (got.more > 780) errors.push(`${id}: "Scroll for more" is below the screen`);
}

// the button to the war map has a row of its own, above "Scroll for more"
await open('battle-of-verdun');
await check('the war map button and "Scroll for more" share a row', () => $('world').getBoundingClientRect().bottom <= $('read').getBoundingClientRect().top + 1);

// the small print of a page shows once its article is open
await open('cell');
await page.evaluate(() => $('read').click());
await check('the small print of the human cell is missing', () => $('hn').offsetHeight > 0 && /Henrietta Lacks/.test($('hn').textContent));

// search is an icon until it is wanted
await open('mars');
const seeking = () => document.body.classList.contains('seeking'), closed = () => !document.body.classList.contains('seeking') && $('list').hidden;
await page.tap('#find');
await check('the search icon did not open the search box', seeking);
await check('the search box is not ready to type in', () => document.activeElement === $('q') && $('q').offsetWidth > 250);
await page.tap('#find');
await check('the cross did not close the search', closed);
await page.tap('#find');
await page.fill('#q', 'saturn');
await page.keyboard.press('Enter');
await page.waitForTimeout(300);
await check('searching did not open the page', () => cur.id === 'saturn');
await check('the search box stayed open after a search', closed);
await page.tap('#find');
await page.touchscreen.tap(195, 520);
await check('touching the view did not close the search', closed);
await page.tap('#find');
await page.fill('#q', 'volcano');
await check('searching for a kind of thing does not find it', () => /Mount Fuji/.test($('list').textContent));
await page.fill('#q', 'qwzx');
await check('a search with no result has no way on', () => /search=qwzx/.test($('list').querySelector('a')?.href));
await page.tap('#find');
await page.tap('#dice');
await page.waitForTimeout(300);
await check('Random did not open another page', () => cur.id !== 'saturn');

await browser.close();
server.close();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('Phones give the 3D view its room, and search opens and closes.');
