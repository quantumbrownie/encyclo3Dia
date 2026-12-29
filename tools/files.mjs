// Lists every file of the site with a fingerprint of what is in it, so that a browser can tell which of the files it kept have changed: see site/sw.js. Run: node tools/files.mjs
import fs from 'fs';
import path from 'path';
import { createHash } from 'crypto';
import { at } from './pages.mjs';

export const list = (root = at('site')) => {
  const out = [];
  for (const f of fs.readdirSync(root, { recursive: true }).map(f => String(f).split(path.sep).join('/')).sort()) {
    if (/\.html$|^sw\.js$|^sitemap\.xml$|^data\/files\.txt$|^img\/preview\/| /.test(f) || !fs.statSync(path.join(root, f)).isFile()) continue; // articles always come fresh, and the rest isn't used by the page
    const b = fs.readFileSync(path.join(root, f));
    out.push(`${f} ${createHash('sha256').update(b).digest('hex').slice(0, 12)} ${b.length}`);
  }
  fs.writeFileSync(path.join(root, 'data/files.txt'), out.join('\n') + '\n');
  return out.length;
};
if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) console.log(list(), 'files listed.');
