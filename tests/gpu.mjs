// Checks that the WebGPU version (?gpu) draws the same as the usual one: a few pages, a cut and an overlay. Run: node tests/gpu.mjs
// Set CHROME to a browser's path to use that one instead of Playwright's own.
import { chromium } from 'playwright';
import { serve } from '../tools/serve.mjs';

const BASE = '/encyclo3dia/', PORT = 8136;
const server = await serve(PORT, BASE);
// WebGPU is only in the full browser, not in the small one that Playwright uses when nothing is shown
const browser = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chromium' }), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--host-resolver-rules=MAP tiles.maps.eox.at ~NOTFOUND', '--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', ...(process.env.CI || process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const errors = [];
// each program that is drawn in its own way: page, page@section, or page@section@a part that a word lights up
const VIEWS = process.env.ONLY ? process.env.ONLY.split(',') : ['earth', 'mars', 'mars@3', 'saturn', 'sun', 'milky-way', 'gaia-bh1', 'atom', 'cell', 'heart', 'dna', 'space-shuttle@0', 'space-shuttle@0@engines', 'water', 'horse', 'human-migration'];

const start = async how => {
  const page = await (await browser.newContext({ viewport: { width: 390, height: 500 }, reducedMotion: 'reduce' })).newPage();
  page.on('pageerror', e => errors.push(`${how || 'usual version'}: ${e.message}`));
  page.on('console', m => /THREE.*(error|warn)|WGSL|WebGPU/i.test(m.text()) && !/Multiple instances/.test(m.text()) && errors.push(`${how || 'usual version'}: ${m.text().slice(0, 300)}`));
  await page.addInitScript(() => { self.GPU_SHOT = 1; });
  await page.goto(`http://localhost:${PORT}${BASE}${how}`);
  await page.waitForFunction(() => ELS.length && cur && PLACES && R.on !== false, null, { timeout: 60000 });
  await page.evaluate(() => {
    // a small copy of the 3D picture, once nothing more has arrived for it for a while
    const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), big = document.createElement('canvas'); c.width = 78; c.height = 100;
    const take = async () => {
      dirty = true; draw();
      let from = $('gl');
      if (R.shot) { const { w, h, d } = await R.shot(), a = new Uint8ClampedArray(d.buffer, d.byteOffset, w * h * 4); for (let i = 3; i < a.length; i += 4) a[i] = 255; big.width = w; big.height = h; big.getContext('2d').putImageData(new ImageData(a, w, h), 0, 0); from = big; }
      x.drawImage(from, 0, 0, 78, 100); return [...x.getImageData(0, 0, 78, 100).data].filter((_, i) => i % 4 < 3);
    };
    self.picture = async view => {
      const [id, part, word] = view.split('@'); await visit(BY[id], true); if (part) SECTION.go(+part); if (word) document.querySelector(`#parts section[data-s="${part}"] [data-part="${word}"]`).click();
      let was = await take(), same = 0;
      for (let i = 0; i < 40 && same < 4; i++) { await new Promise(r => setTimeout(r, 300)); const now = await take(); same = !PIC.busy && now.every((v, k) => Math.abs(v - was[k]) < 3) ? same + 1 : 0; was = now; }
      return was;
    };
  });
  return page;
};

const [usual, gpu] = await Promise.all([start(''), start('?gpu')]);
if (await usual.evaluate(() => !!self.GPU_ON)) errors.push('WebGPU is used without asking for it');
if (!await gpu.evaluate(() => !!R.backend?.isWebGPUBackend)) errors.push('this browser has no WebGPU, so nothing was compared');
else for (const v of VIEWS) {
  if (!await usual.evaluate(id => !!BY[id], v.split('@')[0])) { errors.push(`there is no page called ${v}`); continue; }
  const [a, b] = await Promise.all([usual, gpu].map(p => p.evaluate(v => picture(v), v)));
  const off = a.filter((n, i) => Math.abs(n - b[i]) > 24).length / a.length * 100;
  if (Math.max(...a) - Math.min(...a) < 20) errors.push(`${v}: the 3D view is empty`);
  if (off > 1.5) errors.push(`${v}: ${off.toFixed(1)}% of the picture differs from the usual version`);
  else console.log(`${v}: ${off.toFixed(2)}% differs`);
}
// losing the graphics chip
if (!errors.length) {
  await gpu.evaluate(() => R.backend.device.destroy());
  await gpu.waitForFunction(() => !$('note').hidden && /has stopped/.test($('note').textContent), null, { timeout: 20000 }).catch(() => errors.push('nothing is said when the 3D view stops'));
}
await browser.close();
server.close();
if (errors.length) { console.error([...new Set(errors)].join('\n')); process.exit(1); }
console.log(`${VIEWS.length} views look the same with WebGPU.`);
process.exit();
