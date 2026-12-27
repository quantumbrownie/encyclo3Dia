// A small web server for looking at the site on your own computer. Run: node tools/serve.mjs [port]
import http from 'http';
import fs from 'fs';
import path from 'path';
import { at } from './pages.mjs';

const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', svg: 'image/svg+xml', txt: 'text/plain' };
const root = at('site');
export const serve = (port, base = '/') => new Promise(ok => {
  const s = http.createServer((q, r) => {
    let p; try { p = decodeURIComponent(new URL(q.url, 'http://x').pathname); } catch { p = ''; }
    const f = path.join(root, '/' + (p.startsWith(base) ? p.slice(base.length) : '-') .replace(/^$|\/$/, m => m + 'index.html'));
    if (!f.startsWith(root + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end('Not found'); }
    r.writeHead(200, { 'content-type': TYPES[f.split('.').pop()] || 'application/octet-stream', 'cache-control': 'no-cache' });
    fs.createReadStream(f).pipe(r);
  });
  s.listen(port, '127.0.0.1', () => ok(s));
});
if (process.argv[1] && path.resolve(process.argv[1]) === at('tools', 'serve.mjs')) {
  const port = +process.argv[2] || 8000;
  await serve(port);
  console.log(`Open http://localhost:${port}`);
}
