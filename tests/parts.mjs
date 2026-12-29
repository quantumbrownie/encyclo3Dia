// Checks the words that point at parts of the 3D view: every one picks out something that can be seen, fades the rest, and lets go again. Run: node tests/parts.mjs
// Set CHROME to a browser's path to use that one instead of Playwright's own.
import fs from 'fs';
import { chromium } from 'playwright';
import { serve } from '../tools/serve.mjs';

const BASE = '/encyclo3dia/', PORT = 8151;
const PAGES = JSON.parse(fs.readFileSync(new URL('../site/data/entries.json', import.meta.url), 'utf8')).filter(e => e.points).map(e => e.id);
const server = await serve(PORT, BASE);
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--host-resolver-rules=MAP tiles.maps.eox.at ~NOTFOUND', ...(process.env.CI || process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const errors = [], bad = m => errors.push(m);
// if the test itself stops, what it had already found is often why
process.on('uncaughtException', e => { console.error([...new Set(errors), e.stack].join('\n')); process.exit(1); });
const open = async (id, o) => {
  const page = await (await browser.newContext(o)).newPage();
  page.on('pageerror', e => bad(`${id}: ${e.message}`));
  page.on('console', m => /shuttle:|THREE.*(error|warn)|GL_INVALID/i.test(m.text()) && bad(`${id}: ${m.text().slice(0, 300)}`));
  await page.goto(`http://localhost:${PORT}${BASE}${id}`);
  await page.waitForFunction(id => ELS.length && cur && cur.id === id && PLACES, id, { timeout: 60000 });
  await page.click('#read');
  return page;
};
const there = (page, name) => page.waitForFunction(n => LIVES.now === n && !fl, name, { timeout: 60000 });
const wait = (page, f, why) => page.waitForFunction(f, null, { timeout: 20000 }).catch(() => { throw Error(why); });

for (const id of PAGES) {
  const page = await open(id, { viewport: { width: 390, height: 780 }, reducedMotion: 'reduce', hasTouch: true });
  for (const [name, points] of await page.evaluate(() => Object.entries(cur.points))) {
    await page.evaluate(n => LIVES.show(n), name); await there(page, name);
    const words = page.locator('#parts section.on .part');
    if (await words.count() !== Object.keys(points).length) bad(`${id}, ${name}: ${await words.count()} of ${Object.keys(points).length} words can be pressed`);
    for (let i = 0; i < await words.count(); i++) {
      const word = await words.nth(i).textContent();
      await words.nth(i).tap();
      // what is drawn at full strength is drawn over an empty picture, and has to show up in it
      const why = await page.evaluate(async () => {
        for (let i = 0; i < 100 && !(PARTS.k === 1 && PARTS.map?.[PARTS.on]?.some(Boolean)); i++) { dirty = true; await new Promise(r => setTimeout(r, 100)); }
        const L = (PARTS.map?.[PARTS.on] || []).filter(Boolean); if (!L.length) return 'nothing is picked out';
        const G = L[0]; let top = G; while (top.parent) top = top.parent;
        let thin = 0, full = 0; top.traverse(q => { const s = q.userData.lit; if (s) q.renderOrder > s.r ? thin++ : full++; });
        if (!full) return 'nothing is picked out'; if (!thin) return 'the rest does not fade';
        const seen = L.some(q => { for (let p = q; p; p = p.parent) if (!p.visible) return false; return true; }); if (!seen) return 'the part is not there at that moment';
        const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); c.width = 195; c.height = 390;
        const shot = () => { draw(); x.drawImage($('gl'), 0, 0, 195, 390); return x.getImageData(0, 0, 195, 390).data; }, a = shot(); L.forEach(q => { q.was = q.visible; q.visible = false; });
        // a scene may switch its parts on again as it draws, so they are moved out of sight as well
        const far = L.map(q => q.layers.mask), all = []; L.forEach(q => q.traverse(k => { all.push([k, k.layers.mask]); k.layers.mask = 0; })); const b = shot(); all.forEach(([k, m]) => { k.layers.mask = m; }); L.forEach((q, i) => { q.visible = q.was; q.layers.mask = far[i]; }); draw();
        let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 24) n++;
        return n < 12 ? `it can hardly be seen (${n} dots)` : '';
      });
      if (why) bad(`${id}, ${name}, "${word}": ${why}`);
      await words.nth(i).tap();
      if (!await page.evaluate(() => !PARTS.on && !document.querySelector('.part.lit'))) bad(`${id}, ${name}, "${word}": a second press does not let go`);
    }
  }
  await page.close();
}

// with a mouse and movement: pointing, pressing, winding to the right moment, and the ways to let go
const page = await open('space-shuttle', { viewport: { width: 1200, height: 800 } });
await page.evaluate(() => LIVES.show('Taken apart')); await there(page, 'Taken apart');
const word = (w, section = 'Taken apart') => page.locator('#parts section', { has: page.locator('h2, h3', { hasText: section }) }).locator('.part', { hasText: new RegExp(`^${w}$`) });
await page.waitForTimeout(400); // the article has stopped sliding
await word('cargo bay').hover(); await wait(page, () => PARTS.on === 'bay' && !PARTS.held, 'pointing at a word does nothing');
await page.mouse.move(900, 780); await wait(page, () => !PARTS.on && !PARTS.k, 'moving off a word does not let go');
await word('pods').click(); await page.mouse.move(900, 780); await wait(page, () => PARTS.on === 'pods' && PARTS.k === 1, 'a pressed word does not stay on');
await page.keyboard.press('Escape'); await wait(page, () => !PARTS.on, 'Escape does not let go');
await word('pods').focus(); await page.keyboard.press('Enter'); await wait(page, () => PARTS.on === 'pods' && PARTS.held, 'Enter on a word does nothing');
await page.mouse.click(700, 740); await wait(page, () => !PARTS.on, 'pressing an empty place in the view does not let go');
// the word is pressed just as the mouse goes down, which is as quick as it can be. In another place, because twice in the same one is a double click, which zooms in
await page.evaluate(() => $('c').addEventListener('pointerdown', () => document.querySelector('#parts .on [data-part=pods]').click(), { once: true, capture: true })); await page.mouse.click(780, 740); await wait(page, () => !PARTS.on, 'a quick press on an empty place does not let go');
await wait(page, () => !PARTS.k && LABS.some(l => l.t === 'Crew cabin' && l.o), 'the names in the view cannot be pressed');
const at = await page.evaluate(() => { const L = LABS.find(l => l.t === 'Crew cabin'); return [L.x, L.y]; });
await page.mouse.click(...at); await wait(page, () => PARTS.on === 'cabin' && PARTS.held, 'pressing a name in the view does nothing');
await page.keyboard.press('Escape');
// a word in the next section takes the view there first
await word('Two boosters', 'Three parts').click(); await there(page, 'Three parts'); await wait(page, () => PARTS.on === 'boosters', 'a word in another section does not open it');
await page.evaluate(() => LIVES.show('Eight and a half minutes')); await there(page, 'Eight and a half minutes');
await wait(page, () => !PARTS.on && !document.querySelector('.part.lit'), 'moving on does not let go');
await word('the tank', 'Eight and a half minutes').click(); await wait(page, () => LIVES.t % 31 > 26.7, 'the scene does not wind to when the part is there');
await page.waitForTimeout(2500); if (!await page.evaluate(() => LIVES.t % 31 < 28.5)) bad('the scene does not wait while a part is picked out');
await page.keyboard.press('Escape'); await wait(page, () => !PARTS.k, 'the rest does not come back');
if (await page.evaluate(() => { draw(); let n = 0; const G = PARTS.map.tank[0]; let top = G; while (top.parent) top = top.parent; top.traverse(q => { if (q.userData.lit && q.material !== q.userData.lit.m) n++; }); return n; })) bad('something stays faded');
await browser.close();
server.close();
if (errors.length) { console.error([...new Set(errors)].join('\n')); process.exit(1); }
console.log(`Words point at the right parts on ${PAGES.length === 1 ? 'one page' : PAGES.length + ' pages'}.`);
