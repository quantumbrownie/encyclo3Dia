// Checks that the buttons that play a sound on the Music and Sound pages work, and that the sound stops when it should. Run: node tests/sound.mjs
// Set CHROME to a browser's path to use that one instead of Playwright's own.
import { chromium } from 'playwright';
import { serve } from '../tools/serve.mjs';

const BASE = '/encyclo3dia/', PORT = 8131;
const server = await serve(PORT, BASE);
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--host-resolver-rules=MAP tiles.maps.eox.at ~NOTFOUND', ...(process.env.CI || process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const errors = [];
const page = await (await browser.newContext({ viewport: { width: 390, height: 780 }, reducedMotion: 'reduce' })).newPage();
const until = (what, f, arg) => page.waitForFunction(f, arg, { timeout: 60000 }).catch(() => errors.push(what));
page.on('pageerror', e => errors.push(e.message));
await page.goto(`http://localhost:${PORT}${BASE}`);
await page.waitForFunction(() => ELS.length && cur && PLACES, null, { timeout: 60000 });
for (const id of ['music', 'sound']) {
  await page.evaluate(id => visit(BY[id], true), id);
  await page.click('#read');
  const show = async n => { await page.evaluate(n => LIVES.show(n), n); await until(`the view did not go to "${n}"`, n => LIVES.now === n && !fl, n); };
  const all = await page.evaluate(() => cur.sections.map(s => [s.name, (IDEAS[s.show].listen || []).map(q => q[1])]).filter(q => q[1].length));
  if (!all.length) errors.push(`no section of ${id} has a button to press`);
  if (id === 'music' && await page.evaluate(() => !!SOUND.ctx)) errors.push('sound was started before a button was pressed');
  for (const [name, songs] of all) {
    await show(name);
    for (const id of songs) {
      await page.click(`[data-play="${id}"]`);
      await until(`"${id}" does not play`, id => SOUND.on === id && SOUND.ctx.state === 'running' && SOUND.now() > .1, id);
      const now = await page.evaluate(id => { dirty = true; draw(); const S = SONGS[id]; return { lit: [...document.querySelectorAll('[data-play][aria-pressed=true]')].map(b => b.dataset.play).join(), long: S.notes.some(n => n[0] + n[2] > S.len + .8) }; }, id);
      if (now.lit !== id) errors.push(`while "${id}" plays, the buttons shown as playing are: ${now.lit || 'none'}`);
      if (now.long) errors.push(`"${id}" ends before its last note`);
    }
  }
  // pressing again, reading on, and leaving the page each stop it
  const still = what => until(`the sound went on after ${what}`, () => !SOUND.on && !document.querySelector('[data-play][aria-pressed=true]'));
  const [[first, [song]], [second]] = all;
  await show(first); await page.click(`[data-play="${song}"]`); await page.click(`[data-play="${song}"]`); await still('its button was pressed again');
  await page.click(`[data-play="${song}"]`); await show(second); await still('reading on');
  await show(first); await page.click(`[data-play="${song}"]`); await page.evaluate(() => visit(BY.mars, true)); await still('leaving the page');
}
await browser.close();
server.close();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('The sounds on the Music and Sound pages play when asked, and stop when the reader moves on.');
