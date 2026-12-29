// Checks the countries that stand out from the globe: each one is built, stretches, shows where people live, and is found once. Run: node tests/countries.mjs
// Set CHROME to a browser's path to use that one instead of Playwright's own.
import { chromium } from 'playwright';
import { serve } from '../tools/serve.mjs';

const BASE = '/encyclo3dia/', PORT = 8133;
const server = await serve(PORT, BASE);
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--host-resolver-rules=MAP tiles.maps.eox.at ~NOTFOUND', ...(process.env.CI || process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const errors = [];
let now = 'start';
const page = await (await browser.newContext({ viewport: { width: 390, height: 780 }, reducedMotion: 'reduce' })).newPage();
page.on('pageerror', e => errors.push(`${now}: ${e.message}`));
page.on('console', m => /country |THREE.*(error|warn)|GL_INVALID/i.test(m.text()) && errors.push(`${now}: ${m.text()}`));
// an old address, from before the country had a page of its own
await page.goto(`http://localhost:${PORT}${BASE}#c-eg`, { waitUntil: 'domcontentloaded', timeout: 90000 });
await page.waitForFunction(() => ELS.length && cur && PLACES, null, { timeout: 60000 });
await page.waitForFunction(() => cur.id === 'egypt', null, { timeout: 60000 }).catch(() => errors.push('the old address #c-eg does not open the page about Egypt'));
const ids = await page.evaluate(() => ENT.filter(e => e.model === 'country').map(e => e.id));
if (!ids.length) errors.push('there are no countries');
for (const id of ids) {
  now = id;
  await page.evaluate(id => visit(BY[id], true), id);
  if (!await page.waitForFunction(() => cur.land_, null, { timeout: 60000 }).catch(() => errors.push(`${id}: it never rose from the globe`) && 0)) continue;
  await page.waitForTimeout(300);
  errors.push(...await page.evaluate(() => {
    const e = cur, A = e.land_, bad = [], say = why => bad.push(`${e.id}: ${why}`), press = k => CTL.country.view(CTL.country.views(e).find(v => v[1] === k)), draw = () => { COUNTRY.step(16); COUNTRY.tick(e); };
    e.G.traverse(o => { if (o.isMesh) for (const k in o.geometry.attributes) if (o.geometry.attributes[k].array.some(v => !Number.isFinite(v))) say(`"${k}" is damaged`); });
    draw(); if (Math.abs(A.u.up.value - e.tall) > .1) say(`its heights are stretched ${A.u.up.value.toFixed(1)} times, not ${e.tall}`);
    CTL.country.set(1); draw(); if (Math.abs(A.u.up.value - 1) > .01) say('the slider does not bring back the true heights');
    press('folk'); draw(); if (!A.col.visible || A.u.grow.value < .9) say('the columns of people do not rise');
    if (!document.getElementById('when').hidden) say('the slider for heights stays while people are shown');
    press('land'); draw(); if (A.col.visible) say('the columns of people do not go away');
    if (document.getElementById('when').hidden) say('the slider for heights does not come back');
    if (COUNTRIES.filter(c => c.code === e.nation).length !== 1 || !COUNTRIES.includes(e)) say('it is not in the list of countries once');
    const found = search(e.name).filter(p => p.e && (p.e === e || p.e.code === e.nation)).length; if (found !== 1) say(`the search finds it ${found} times`);
    return bad;
  }));
}
await browser.close();
server.close();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`${ids.length} countries are fine.`);
