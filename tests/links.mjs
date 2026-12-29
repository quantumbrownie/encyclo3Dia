// Checks how pages connect: the related list, the trail and the links of every page, and the Browse box, with and without 3D. Run: node tools/build.mjs, then node tests/links.mjs
// Set CHROME to a browser's path to use that one instead of Playwright's own.
import { chromium } from 'playwright';
import fs from 'fs';
import { at, readAll } from '../tools/pages.mjs';
import { serve } from '../tools/serve.mjs';

const errors = [], BASE = '/encyclo3dia/', site = 'http://localhost:8137' + BASE, server = await serve(8137, BASE);
const start = args => chromium.launch({ executablePath: process.env.CHROME || undefined, args: [...args, ...(process.env.CI || process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const listed = JSON.parse(fs.readFileSync(at('site/data/subjects.json'), 'utf8')).flatMap(p => p[1]).flatMap(g => g[2]).map(p => p[0]);
for (const e of readAll()) if (!e.noindex && !/^gaia-bh/.test(e.id) && listed.filter(i => i === e.id).length !== 1) errors.push(`${e.id} should be in the Browse box once`);

let browser = await start(['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--host-resolver-rules=MAP tiles.maps.eox.at ~NOTFOUND']);
for (const [width, height] of [[360, 740], [820, 700], [1280, 800]]) {
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' }), say = why => errors.push(`${width} wide: ${why}`);
  page.on('pageerror', e => say(e.message));
  await page.goto(site); await page.waitForFunction(() => cur && ELS.length && PLACES && COUNTRIES.length, null, { timeout: 90000 });
  const bar = await page.evaluate(() => { const B = ['logo', 'find', 'browsebtn', 'dice'].map(i => document.getElementById(i).getBoundingClientRect()).filter(b => b.width); return { tops: new Set(B.map(b => Math.round((b.top + b.bottom) / 2 / 12))).size, right: Math.max(...B.map(b => b.right)) }; });
  if (bar.tops > 1 || bar.right > width) say('the buttons at the top don’t fit on one row');
  // the layers button sits with the map controls, clear of them and of the article, also once the view has been moved
  for (const moved of [false, true]) for (const why of await page.evaluate(async moved => {
    $('front').hidden = !moved; await new Promise(r => setTimeout(r, 100)); // before the engine sets it back
    const box = i => $(i).getBoundingClientRect(), m = box('mapbtn'), out = [];
    if (!m.width || m.top < innerHeight / 3 || m.left < innerWidth / 3) out.push('the layers button isn’t at the bottom right');
    for (const i of ['tools', 'nav', 'cred', 'name']) { const b = box(i); if (b.width && b.left < m.right && b.right > m.left && b.top < m.bottom && b.bottom > m.top) out.push(`the layers button lies on #${i}`); }
    if (!moved) { $('mapbtn').click(); await new Promise(r => setTimeout(r, 100)); const o = box('mapbtn'); if (!document.elementFromPoint(o.left + o.width / 2, o.top + o.height / 2)?.closest('#mapbtn')) out.push('the open layers menu covers its button'); $('mapbtn').click(); if (!$('menu').hidden) out.push('the layers button doesn’t close its menu'); }
    return out;
  }, moved)) say(why);
  if (width === 1280) {
    for (const why of await page.evaluate(async () => {
      const out = [], names = id => [...$(id).querySelectorAll('button:not([data-browse])')].map(b => b.textContent);
      for (const id of random.all) {
        const e = BY[id]; await CODE.get(e); article(e);
        const rel = names('rel'), kids = names('kids');
        if (rel.length < 3 || !$('rel').querySelector('[data-browse]')) out.push(`${id} has only ${rel.length} related pages`);
        if (new Set(rel).size < rel.length || rel.includes(e.name)) out.push(`${id} repeats a related page`);
        if ($('kh').textContent === 'Nearest entries' && kids.some(k => rel.includes(k))) out.push(`${id} has the same page under Related and Nearest entries`);
        if (e.dino && (!$('kh').hidden || !rel.includes('Dinosaurs'))) out.push(`${id} should lead to other dinosaurs`);
        if (id !== 'universe' && !$('crumb').children.length) out.push(`${id} has no trail`);
      }
      article(BY.dog); visit(BY.dog, true); await visit(BY.heart, true);
      if (names('crumb').concat($('crumb').textContent).join().includes('Dog')) out.push('the trail of the heart shows the page before it');
      article(BY['ice-age']); if (![...$('text').querySelectorAll('a')].some(a => a.textContent === 'water')) out.push('“water” in the ice age isn’t a link');
      return out;
    })) errors.push(why);
  }
  await page.click('#browsebtn'); await page.click('#subjects summary:has-text("The human body")'); await page.click('#subjects a[href="lungs"]');
  await page.waitForFunction(() => cur.id === 'lungs' && !document.getElementById('browse').open, null, { timeout: 30000 }).catch(() => say('Browse did not lead to the lungs'));
  await page.evaluate(() => document.querySelector('#rel [data-browse]').click());
  await page.waitForSelector('#browse details[data-g="body"][open]', { timeout: 10000 }).catch(() => say('the last related button did not open its subject'));
  await page.click('#browse form button'); if (await page.isVisible('#browse')) say('Browse did not close');
  await page.close();
}
await browser.close();

browser = await start(['--disable-3d-apis']);
const page = await browser.newPage({ viewport: { width: 390, height: 780 } });
await page.goto(site + 'heart'); await page.waitForFunction(() => !document.getElementById('note').hidden, null, { timeout: 30000 });
await page.click('#rel a[href="#browse-body"]'); await page.click('#subjects a[href="lungs"]');
await page.waitForURL(site + 'lungs', { timeout: 30000 }).catch(() => errors.push('without 3D: Browse did not lead to the lungs'));
await browser.close(); server.close();
if (errors.length) { console.error(errors.slice(0, 40).join('\n')); process.exit(1); }
console.log('Every page leads to related pages, and Browse lists them all.');
process.exit(0);
