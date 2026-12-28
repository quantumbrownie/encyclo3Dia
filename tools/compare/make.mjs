// Puts two versions of the site side by side in work/compare/, with a page that times them in turn.
// Run: node tools/compare/make.mjs <old> <new> [name of old] [name of new], where each version is a git branch or
// commit, or "." for the files as they are now. Add ?gpu to a version to draw it with WebGPU, as in
// node tools/compare/make.mjs . '.?gpu' WebGL WebGPU. Then open http://localhost:8010 on the computer to test.
// To reach it from a phone on the same network, or anywhere else, put the folder on any web server.
import { chromium } from 'playwright';
import { execFileSync } from 'child_process';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { at } from '../pages.mjs';

const [old = 'origin/main', now = '.', nameOld = 'Before', nameNew = 'After'] = process.argv.slice(2);
const OUT = at('work', 'compare'), git = (...a) => execFileSync('git', a, { cwd: at(), maxBuffer: 1 << 28 });
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

// each version keeps its own code in a/ or b/, or shares a/ when only the way of drawing differs, and both read the pages, data and pictures of the files as they are now
for (const [page, version] of [['a', old], ['b', now]]) {
  const [ref, how] = version.split('?'), k = ref === old.split('?')[0] ? 'a' : page;
  const read = f => (ref === '.' ? fs.readFileSync(at('site', f)) : git('show', `${ref}:site/${f}`));
  const names = ref === '.' ? fs.readdirSync(at('site'), { recursive: true }).map(String) : git('ls-tree', '-r', '--name-only', ref, 'site').toString().trim().split('\n').map(f => f.slice(5));
  for (const f of names.filter(f => /^[\w-]+\.(js|css)$|^vendor\/.*\.js$/.test(f))) {
    fs.mkdirSync(path.dirname(path.join(OUT, k, f)), { recursive: true });
    fs.writeFileSync(path.join(OUT, k, f), f.endsWith('.js') && !f.startsWith('vendor/') ? read(f).toString().replaceAll("'vendor/", `'${k}/vendor/`) : read(f));
  }
  fs.writeFileSync(path.join(OUT, k, 'config.js'), "self.SITE={repo:''};\n");
  const html = read('index.html').toString()
    .replace(/<script src="/g, `<script src="${k}/`).replace(/(<link rel="stylesheet" href=")(?!vendor)/g, `$1${k}/`)
    // the address isn't used, because a page inside another one may lose it on its way
    .replace('/[?&]gpu/.test(location.search)', how === 'gpu' ? '(self.GPU_ASKED=true)' : 'false')
    .replace('</body>', '<script src="probe.js"></script></body>');
  fs.writeFileSync(path.join(OUT, page + '.html'), html.includes('probe.js') ? html : html + '<script src="probe.js"></script>');
}
fs.copyFileSync(at('tools', 'compare', 'probe.js'), path.join(OUT, 'probe.js'));
fs.writeFileSync(path.join(OUT, 'index.html'), fs.readFileSync(at('tools', 'compare', 'page.html'), 'utf8').replace('NAME_A', nameOld).replace('NAME_B', nameNew));

const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', svg: 'image/svg+xml', glb: 'model/gltf-binary' };
// files that aren't in work/compare come from site/, and are noted, so that the folder can be made complete
const used = new Set();
const server = http.createServer((q, r) => {
  const p = path.normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/^[/\\]+/, '') || 'index.html';
  let f = path.join(OUT, p);
  if (!fs.existsSync(f)) { f = at('site', p); used.add(p); }
  if (p.startsWith('..') || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[f.split('.').pop()] || 'application/octet-stream', 'cache-control': 'no-cache' });
  fs.createReadStream(f).pipe(r);
});
await new Promise(ok => server.listen(8010, ok));

// go through it once, to copy the data that these scenes need
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const page = await browser.newPage({ viewport: { width: 500, height: 400 } });
await page.addInitScript(() => { self.GPU_SHOT = 1; }); // see gpu.js
page.on('pageerror', e => { console.error(e.message); process.exitCode = 1; });
page.on('crash', () => { console.error('The browser ran out of room.'); process.exit(1); });
const tell = setInterval(() => page.title && page.$eval('#head', h => h.textContent).then(t => t !== tell.last && console.log(tell.last = t)).catch(() => {}), 1000);
await page.goto('http://localhost:8010/#quick');
await page.waitForFunction(() => window.done, null, { timeout: 600000 });
clearInterval(tell);
console.log(await page.evaluate(() => window.report()));
await browser.close();
let size = 0;
for (const f of used) if (fs.existsSync(at('site', f))) { fs.mkdirSync(path.dirname(path.join(OUT, f)), { recursive: true }); fs.copyFileSync(at('site', f), path.join(OUT, f)); size += fs.statSync(at('site', f)).size; }
console.log(`work/compare/ is ready: ${used.size} data files, ${(size / 1e6).toFixed(1)} MB. Those times are from this computer's processor, not a graphics chip.`);
if (process.argv.includes('--stop')) process.exit();
console.log('Open http://localhost:8010');
