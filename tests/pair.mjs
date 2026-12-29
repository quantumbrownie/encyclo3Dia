// Checks the man and woman on the Human page: both are drawn, both fit on the screen, and zooming goes to the one pointed at. Run: node tests/pair.mjs
// Set CHROME to a browser's path to use that one instead of Playwright's own.
import { chromium } from 'playwright';
import { serve } from '../tools/serve.mjs';

const PORT = 8149, server = await serve(PORT);
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--host-resolver-rules=MAP tiles.maps.eox.at ~NOTFOUND', ...(process.env.CI || process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const errors = [];
for (const [width, height] of [[390, 780], [1280, 800]]) {
  const page = await (await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' })).newPage(), say = why => errors.push(`${width} wide: ${why}`);
  page.on('pageerror', e => say(e.message));
  await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForFunction(() => ELS.length && cur && PLACES, null, { timeout: 90000 });
  await page.evaluate(() => visit(BY.human, true));
  await page.waitForFunction(() => BODY.whole(BY.human) && !fl, null, { timeout: 90000 }).catch(() => say('the two bodies did not load'));
  // where a point of a body is on the screen: who stands there, metres to their left, metres up
  const spot = (she, x, y) => page.evaluate(([she, x, y]) => {
    draw(); const H = BY.human, s = 1 / 10 ** L, A = aim(H, L), p = H.o.clone().sub(A.o).add(new THREE.Vector3((she ? BODY.pair() : 0) + x, y, 0).applyQuaternion(H.q)).multiplyScalar(s).project(cam);
    return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H_()]; function H_() { return innerHeight; }
  }, [she, x, y]);
  for (const [who, ...at] of [['man’s right hand', 0, -.33, 0], ['woman’s left hand', 1, .48, 0], ['man’s head', 0, 0, .86], ['woman’s feet', 1, 0, -.86]]) {
    const [x, y] = await spot(...at);
    if (!(x > 0 && x < width && y > 0 && y < height)) say(`the ${who} is off the screen, at ${Math.round(x)}, ${Math.round(y)}`);
  }
  for (const [who, she] of [['woman', 1], ['man', 0]]) {
    await page.evaluate(() => fly(cur, true)); await page.waitForFunction(() => !fl && !ZT);
    const [x, y] = await spot(she, 0, .2);
    await page.mouse.move(x, y);
    for (let i = 0; i < 6; i++) await page.mouse.wheel(0, -120);
    await page.waitForFunction(() => !ZT && BODY.now === BODY.who && L < cur.L - .4, null, { timeout: 60000 }).catch(() => say(`zooming at the ${who} did not finish`));
    const [mid] = await spot(she, 0, 0), centre = await page.evaluate(() => cx);
    if (Math.abs(mid - centre) > 25) say(`zooming at the ${who} did not end on the ${who}, but ${Math.round(mid - centre)} pixels away`);
  }
  await page.context().close();
}
await browser.close(); server.close();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('The man and woman stand side by side, and zooming goes to the one pointed at.');
