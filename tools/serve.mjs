// A small web server for looking at the site on your own computer. Run: node tools/serve.mjs [port]
import http from 'http';
import fs from 'fs';
import path from 'path';
import { at } from './pages.mjs';

const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', svg: 'image/svg+xml', txt: 'text/plain', xml: 'application/xml', glb: 'model/gltf-binary' };
// age: how many seconds a browser may keep a file without asking again. seen is told what was asked for
export const serve = (port, base = '/', { root = at('site'), age = 0, seen } = {}) => new Promise(ok => {
  const s = http.createServer((q, r) => {
    let p; try { p = decodeURIComponent(new URL(q.url, 'http://x').pathname); } catch { p = ''; }
    seen?.(p.slice(base.length));
    let f = path.join(root, '/' + (p.startsWith(base) ? p.slice(base.length) : '-') .replace(/^$|\/$/, m => m + 'index.html'));
    const there = f => f.startsWith(root + path.sep) && fs.existsSync(f) && fs.statSync(f).isFile();
    if (!there(f) && there(f + '.html')) f += '.html'; // /mars shows mars.html, as on GitHub Pages
    if (!there(f)) { r.writeHead(404, { 'content-type': TYPES.html }); return r.end(there(at('site', '404.html')) ? fs.readFileSync(at('site', '404.html')) : 'Not found'); }
    r.writeHead(200, { 'content-type': TYPES[f.split('.').pop()] || 'application/octet-stream', 'cache-control': age ? 'max-age=' + age : 'no-cache' });
    fs.createReadStream(f).pipe(r);
  });
  s.listen(port, '127.0.0.1', () => ok(s));
});
if (process.argv[1] && path.resolve(process.argv[1]) === at('tools', 'serve.mjs')) {
  const port = +process.argv[2] || 8000;
  await serve(port);
  console.log(`Open http://localhost:${port}`);
}
