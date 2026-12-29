// Checks that reading down the pages of Earth, sixteen other worlds and the heart changes the view, and that it changes back. Run: node tests/sections.mjs
// Set CHROME to a browser's path to use that one instead of Playwright's own.
import { chromium } from 'playwright';
import { serve } from '../tools/serve.mjs';

const BASE = '/encyclo3dia/', PORT = 8126;
const server = await serve(PORT, BASE);
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--host-resolver-rules=MAP tiles.maps.eox.at ~NOTFOUND', ...(process.env.CI || process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
// PART=2/3 runs the second third of the checks, so that several computers can share them. Without it, everything runs
const [part, parts] = (process.env.PART || '1/1').split('/').map(Number), mine = i => i % parts === part - 1;
const errors = [];
await Promise.all([[390, 780], [395, 780], [1280, 800], [1600, 3000]].filter((_, i) => mine(i)).map(async ([width, height]) => {
  const page = await (await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' })).newPage();
  const say = why => errors.push(`${width} wide: ${why}`);
  const until = (what, f) => page.waitForFunction(f, null, { timeout: 90000 }).catch(() => say(what));
  page.on('pageerror', e => say(e.message));
  page.on('console', m => /THREE.*(error|warn)|GL_INVALID/i.test(m.text()) && say(m.text()));
  await page.goto(`http://localhost:${PORT}${BASE}`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForFunction(() => ELS.length && cur && PLACES, null, { timeout: 90000 });
  await page.click('#read'); // the sections are in the part that scrolling, or this button, opens
  const scrolls = await page.evaluate(() => $('panel').scrollHeight > $('panel').clientHeight + 5);
  if (scrolls) {
    // every section has its turn, in order, without jumping back and forth
    const seen = await page.evaluate(() => { const P = $('panel'), o = []; for (let y = 0; y <= P.scrollHeight - P.clientHeight; y += 8) { P.scrollTop = y; SECTION.read(); if (o.at(-1) !== SECTION.at) o.push(SECTION.at); } return o.join(); });
    if (!/^-1,0,1,2,3,4,5(,-1)?$/.test(seen)) say(`sections were read in the order ${seen}`);
    // the magnetosphere is seen from the side, with the Sun on the left
    await page.evaluate(() => { const P = $('panel'); P.scrollTop = 0; for (SECTION.read(); SECTION.at !== 0; SECTION.read()) P.scrollTop += 8; });
    await until('the magnetosphere did not show', () => SECTION.mix.magnetosphere === 1 && BY.earth.shell.tilts && SECTION.turn === null && SECTION.tip === null && Math.abs(L - SECTION.wide) < .01);
    if (!await page.evaluate(() => { const s = MAGNET.now().x.applyQuaternion(BY.earth.q).applyQuaternion(cam.quaternion.clone().invert()); return s.x < -.7 && Math.abs(s.z) < .1; })) say('the magnetosphere is not seen from the side');
    await page.evaluate(() => { const P = $('panel'); P.scrollTop = 0; for (SECTION.read(); SECTION.at !== 3; SECTION.read()) P.scrollTop += 8; });
    await until('the cross section did not open at the mantle', () => SECTION.open === 1 && BY.earth.sliced && !SECTION.mix.magnetosphere && L < 7.5);
    // the three sections about the mantle share one cut, which stays open from one to the next
    if (!await page.evaluate(() => { const P = $('panel'); for (; SECTION.at !== 5 && P.scrollTop < P.scrollHeight - P.clientHeight; SECTION.read()) { P.scrollTop += 8; if (!SECTION.cutting) return false; } return SECTION.at === 5; })) say('the cross section closed between the sections about the mantle');
  } else await page.click('#parts section:last-child h2 button');
  await until('the cross section did not open', () => SECTION.open === 1 && BY.earth.sliced);
  if (scrolls) await page.evaluate(() => { $('panel').scrollTop = 0; }); else await page.click('#parts section:last-child h2 button');
  await until('the cross section did not close', () => !SECTION.open && !BY.earth.sliced && !document.body.classList.contains('cut'));
  // Show less closes it too
  await page.evaluate(() => $('parts').querySelector('section:last-child h2 button').click());
  await until('the cross section did not open from its heading', () => SECTION.open === 1);
  await page.click('#read');
  await until('Show less left the cross section open', () => !SECTION.open && !BY.earth.sliced);
  // leaving with it open must leave the globe whole
  for (const id of ['sydney-opera-house', 'apollo-11']) {
    await page.evaluate(() => visit(BY.earth, true));
    if (await page.getAttribute('#read', 'aria-expanded') === 'false') await page.click('#read');
    await page.evaluate(() => $('parts').querySelector('section:last-child h2 button').click());
    await until('the cross section did not open again', () => SECTION.open === 1 && BY.earth.sliced);
    if (!await page.evaluate(async id => { if (BY[id]) await visit(BY[id], true); return !!BY[id]; }, id)) say(`there is no page called ${id}`);
    await until(`the globe stayed cut on ${id}`, () => !SECTION.open && !BY.earth.sliced && !SECTION.e);
  }
}));
// The other worlds: every section has its turn and its own view, and leaving puts everything back
const WORLDS = [['mars', ['sea', 'inside'], 'olympus-mons'], ['jupiter', ['winds', 'aurora', 'inside'], 'io'], ['saturn', ['storm', 'cap', 'inside'], 'mimas'], ['titan', ['clear', 'cap'], 'rhea'], ['enceladus', ['jets', 'trail', 'vents'], 'dione'], ['uranus', ['seasons', 'field', 'inside'], 'titania'], ['neptune', ['spot', 'clear', 'rings'], 'proteus'], ['triton', ['laps', 'jets', 'inside'], 'nereid'], ['moon', ['heights', 'crash', 'day', 'umbra', 'heat'], 'tycho'], ['mercury', ['clear', 'heat', 'field', 'tail'], 'venus'], ['venus', ['winds', 'heat', 'sea'], 'maat-mons'], ['sun', ['boil', 'corona', 'inside', 'redgiant'], 'mars'], ['heart', ['rooms', 'flaps', 'zoo'], 'human'], ['io', ['lava', 'tide', 'jets', 'race'], 'europa'], ['europa', ['beside', 'echo', 'home'], 'ganymede'], ['ganymede', ['field', 'aurora'], 'callisto'], ['callisto', ['race', 'inside'], 'io']];
const queue = WORLDS.flatMap(w => [[390, 780, ...w], [1280, 800, ...w]]).filter((_, i) => mine(i));
async function visitWorld(width, height, id, shows, away) {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' }), page = await context.newPage();
  const say = why => errors.push(`${id}, ${width} wide: ${why}`);
  const until = (what, f, arg) => page.waitForFunction(f, arg, { timeout: 90000 }).catch(() => say(what));
  page.on('pageerror', e => say(e.message));
  page.on('console', m => /THREE.*(error|warn)|GL_INVALID/i.test(m.text()) && say(m.text()));
  await page.goto(`http://localhost:${PORT}${BASE}#${id}`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForFunction(() => ELS.length && cur && PLACES, null, { timeout: 90000 });
  await page.evaluate(id => visit(BY[id], true), id);
  await page.click('#read');
  const { seen, n } = await page.evaluate(() => { const P = $('panel'), o = []; for (let y = 0; y <= P.scrollHeight - P.clientHeight; y += 8) { P.scrollTop = y; SECTION.read(); if (o.at(-1) !== SECTION.at) o.push(SECTION.at); } return { seen: o.join(), n: cur.sections.length }; });
  if (seen.replace(/,-1$/, '') !== [-1, ...Array(n).keys()].join()) say(`sections were read in the order ${seen}`);
  // scrolling is reported a moment later, which on a slow computer can be long, and chooses a section by itself: wait for that report
  await page.evaluate(() => new Promise(done => { const P = $('panel'); if (!P.scrollTop) return done(); P.addEventListener('scroll', () => requestAnimationFrame(done), { once: true }); P.scrollTop = 0; }));
  const settle = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  const open = i => page.evaluate(i => { if (SECTION.at !== i) $('parts').children[i].querySelector('h2 button').click(); }, i);
  for (let i = 0; i < n; i++) {
    await open(i);
    await until(`section ${i + 1} did not turn the world to its place`, i => { const s = cur.sections[i], v = cur.look[s.name], f = FACE[cur.id] || [8, 0]; if (s.show === 'seasons') return SECTION.turn === null && SECTION.tip === null; if (!v || SECTION.turn !== null || SECTION.tip !== null) return !v; const far = v[0] === null, a = (far ? 0 : ((s.show === 'home' ? 180 - MOONS.aside(cur, SECTION.wide) / rad : v[1]) - f[1]) * rad) - yaw; return Math.abs(Math.sin(a / 2)) < .01 && Math.abs((far ? 0 : (f[0] - v[0]) * rad) - tilt) < .01 && Math.abs(L - SECTION.wide) < .01; }, i);
    await until(`section ${i + 1} did not show what it should`, i => { const s = cur.sections[i].show; return s in SECTION.mix ? SECTION.mix[s] === 1 : Object.values(SECTION.mix).every(v => !v) && (!SECTION.CUTS.includes(s) || SECTION.open === 1); }, i);
  }
  await page.evaluate(() => { $('panel').scrollTop = 0; SECTION.go(-1); });
  await until('the first view did not come back', () => Math.abs(L - cur.L) < .01 && Math.abs(Math.sin(yaw / 2)) < .01 && Math.abs(tilt) < .01 && !SECTION.open);
  for (const s of shows) {
    await page.evaluate(async id => { await visit(BY[id], true); if (!document.body.classList.contains('reading')) $('read').click(); }, id);
    await settle();
    await page.evaluate(s => SECTION.go(cur.sections.findIndex(q => q.show === s)), s);
    await until(`"${s}" did not show again`, s => SECTION.CUTS.includes(s) ? SECTION.open === 1 : SECTION.mix[s] === 1, s);
    await page.evaluate(id => visit(BY[id], true), away);
    await until(`"${s}" stayed on at ${away}`, ([id, s, away]) => !SECTION.e && !BY[id].sliced && !BY[id].coat?.[s]?.value && SECTION.shows(BY[away]) === 1, [id, s, away]);
  }
  await context.close();
}
// four at a time: with every world open at once, a slow computer such as GitHub's takes longer than the waits allow
await Promise.all([1, 2, 3, 4].map(async () => { while (queue.length) await visitWorld(...queue.shift()); }));
await browser.close();
server.close();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('The sections of the pages about Earth and other worlds open and close as they should.');
