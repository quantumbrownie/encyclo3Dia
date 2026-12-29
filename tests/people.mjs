// Checks that a page about a person, or a subject such as electricity, moves the view from place to place as it is read, and leaves everything tidy. Run: node tests/people.mjs
// Set CHROME to a browser's path to use that one instead of Playwright's own.
import { chromium } from 'playwright';
import { serve } from '../tools/serve.mjs';

const BASE = '/encyclo3dia/', PORT = 8128;
const server = await serve(PORT, BASE);
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--host-resolver-rules=MAP tiles.maps.eox.at ~NOTFOUND', ...(process.env.CI || process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
// PART=2/3 runs the second third of the checks, so that several computers can share them. Without it, everything runs
const [part, parts] = (process.env.PART || '1/1').split('/').map(Number), mine = i => i % parts === part - 1;
const errors = [];
const read = async ([width, height, reducedMotion]) => {
  const page = await (await browser.newContext({ viewport: { width, height }, reducedMotion })).newPage();
  const say = why => errors.push(`${width} wide${reducedMotion === 'reduce' ? '' : ', moving'}: ${why}`);
  // a flight moves on by at most 50 ms for each picture drawn, so where a picture takes seconds to draw it can last over a minute
  const until = (what, f, arg) => page.waitForFunction(f, arg, { timeout: 180000 }).catch(async () => say(`${what} (${await page.evaluate(() => JSON.stringify({ reading: LIVES.k, shown: LIVES.now, flown: fl && fl.t, L, top: $('panel').scrollTop }))})`));
  page.on('pageerror', e => say(e.message));
  page.on('console', m => /THREE.*(error|warn)|GL_INVALID/i.test(m.text()) && say(m.text()));
  await page.goto(`http://localhost:${PORT}${BASE}`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForFunction(() => ELS.length && cur && PLACES, null, { timeout: 90000 });
  const settled = (what, name) => until(what, name => LIVES.now === name && LIVES.k === name && !(LIVES.due > 0) && !fl && Math.abs(L - Math.log10(name ? LIVES.stop(cur, name).wide : cur.first.size * (cur.first.view || 1))) < .01, name);
  const people = await page.evaluate(() => ENT.filter(e => e.stops).map(e => e.id));
  for (const id of people) {
    await page.evaluate(id => visit(BY[id], true), id);
    await page.click('#read');
    const names = await page.evaluate(() => cur.sections.map(s => s.name));
    if (reducedMotion === 'reduce') {
      // every section has its turn, in order, without jumping back and forth
      const seen = await page.evaluate(() => { const P = $('panel'), o = []; for (let y = 0; y <= P.scrollHeight - P.clientHeight; y += 8) { P.scrollTop = y; SECTION.read(); if (o.at(-1) !== SECTION.at) o.push(SECTION.at); } P.scrollTop = 0; return o.join(); });
      if (seen.replace(/,-1$/, '') !== [-1, ...names.keys()].join()) say(`${id}: sections were read in the order ${seen}`);
      await settled(`${id}: scrolling back to the top did not bring back the first view`, '');
      for (const [i, n] of names.entries()) {
        await page.evaluate(n => LIVES.show(n), n);
        await settled(`${id}: the view did not go to "${n}"`, n);
        const at = await page.evaluate(n => { const S = LIVES.stop(cur, n), s = S.at, b = !s || cur.model !== 'none' ? cur.b : s === 'night' ? cur.b : Array.isArray(s) ? surface(BY.earth, ...s).b : s === 'sun' ? SUN : s.page ? BY[s.page].b : sky(...s.sky).multiplyScalar(s.sky[2] * LY); return { off: cur.b.distanceTo(b) / 10 ** L, spin: S.spin, year: cur.born === undefined || $('years').textContent, solo: cur.solo }; }, n);
        if (at.off > .01 && !at.spin && !at.solo) say(`${id}: "${n}" is shown in the wrong place`);
        if (!at.year) say(`${id}: "${n}" has no year`);
        if (i % 5 === 4) { // another page and back again starts from the beginning
          await page.evaluate(() => visit(BY.mars, true));
          if (await page.evaluate(() => !$('years').hidden || !!$('photo').innerHTML || document.body.classList.contains('staged'))) say(`${id}: parts of the page stayed on the next one`);
          await page.evaluate(id => visit(BY[id], true), id);
          await settled(`${id}: opening it again did not start from the first view`, '');
          await page.click('#read');
        }
      }
      // small things are set down where the reader is, and the page's own model is back in its place
      await page.evaluate(() => { self.left = cur; visit(BY.cell, true); draw(); });
      await until(`${id}: its own model did not come back after the page was left`, () => !left.first.model || left.model === left.first.model && !left.idea);
    } else {
      // changing course on the way never makes the picture jump
      const jumps = await page.evaluate(async names => {
        const frame = () => new Promise(r => requestAnimationFrame(r)), out = [];
        for (const n of [names[0], names.at(-3), names[3]]) {
          SECTION.go(names.indexOf(n));
          while (LIVES.due > 0) await frame();
          const q = cam.quaternion.clone(), l = L; draw();
          if (q.angleTo(cam.quaternion) > .12 || Math.abs(l - L) > .3) out.push(n);
          for (const t0 = performance.now(); performance.now() - t0 < 900;) await frame();
        }
        return out;
      }, names);
      if (jumps.length) say(`${id}: the view jumped on the way to ${jumps.join(' and ')}`);
      // taking hold of the view on the way leaves the page in order
      await page.evaluate(() => { grab(); draw(); });
      if (await page.evaluate(() => cur !== LIVES.e || cur !== BY[cur.id] || LIVES.k !== LIVES.now)) say(`${id}: stopping a flight by hand mixed up the page`);
      await page.evaluate(n => LIVES.show(n), names[1]);
      await settled(`${id}: the view did not go on after it was stopped`, names[1]);
      if (await page.evaluate(() => !cur.life)) continue;
      // a place on the path opens its part of the article
      const hit = await page.evaluate(() => { dirty = true; draw(); const h = hits.find(h => h[4].jump); if (h) visit(h[4]); return !!h; });
      if (!hit) say(`${id}: no place on the path can be pressed`);
      if (id === 'einstein') await page.click('[data-pic]').then(() => page.click('#close'));
    }
  }
  await page.close();
};
// one after the other: they share one drawing process, and without a graphics card a flight in one page holds up the others for half a minute
for (const how of [[390, 780, 'reduce'], [1280, 800, 'reduce'], [1280, 800, 'no-preference']].filter((_, i) => mine(i))) await read(how);
await browser.close();
server.close();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('Pages that move from place to place follow the article as it is read.');
