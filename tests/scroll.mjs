// Checks that scrolling or swiping on a short article brings up the rest, and puts it away again. Run: node tests/scroll.mjs
// Set CHROME to a browser's path to use that one instead of Playwright's own.
import { chromium } from 'playwright';
import { serve } from '../tools/serve.mjs';

const BASE = '/encyclo3dia/', PORT = 8127;
const server = await serve(PORT, BASE);
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--host-resolver-rules=MAP tiles.maps.eox.at ~NOTFOUND', ...(process.env.CI || process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const errors = [];
for (const [width, height, phone] of [[1280, 800, false], [390, 780, true]]) {
  const page = await (await browser.newContext({ viewport: { width, height }, hasTouch: phone, isMobile: phone })).newPage();
  const say = why => errors.push(`${width} wide: ${why}`);
  page.on('pageerror', e => say(e.message));
  await page.goto(`http://localhost:${PORT}${BASE}`);
  await page.waitForFunction(() => ELS.length && cur && PLACES, null, { timeout: 60000 });
  const open = () => page.evaluate(() => document.body.classList.contains('reading'));
  const pause = () => page.waitForTimeout(900);
  const cdp = phone && await page.context().newCDPSession(page);
  // move the article up (positive) or down by dy, with a finger or a wheel
  const scroll = async dy => {
    const at = await page.evaluate(() => { const b = $('text').getBoundingClientRect(), p = $('panel').getBoundingClientRect(); return [b.left + 60, Math.max(p.top + 60, Math.min(p.bottom - 30, b.top + 20))]; });
    if (!phone) { await page.mouse.move(...at); await page.mouse.wheel(0, dy); return pause(); }
    const touch = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: y == null ? [] : [{ x: at[0], y }] });
    await touch('touchStart', at[1]);
    for (let i = 1; i <= 8; i++) await touch('touchMove', at[1] - dy * i / 8);
    await touch('touchEnd');
    return pause();
  };
  const L0 = await page.evaluate(() => L);
  if (await open()) say('the page did not start short');
  await scroll(-100);
  if (await open()) say('scrolling up opened the article');
  await scroll(100);
  if (!await open()) say('scrolling down did not open the article');
  if (await page.evaluate(() => $('panel').scrollTop)) say('opening ran past the start of the article');
  await scroll(120);
  if (!await page.evaluate(() => $('panel').scrollTop > 20)) say('the open article did not scroll');
  await scroll(-300);
  if (!await open()) say('scrolling back to the top closed the article at once');
  await page.evaluate(() => { $('panel').scrollTop = 0; });
  await pause();
  await scroll(-120);
  if (await open()) say('scrolling up from the top did not close the article');
  await scroll(100);
  await page.evaluate(() => visit(BY.mars, true));
  await pause();
  if (await open()) say('a new page did not start short');
  await page.evaluate(() => visit(BY.earth, true));
  await pause();
  if (Math.abs(await page.evaluate(() => L) - L0) > .01) say('scrolling on the article zoomed the view');
}
await browser.close();
server.close();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('Scrolling opens and closes the article as it should.');
