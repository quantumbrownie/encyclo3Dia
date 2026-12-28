// Makes the folder that is published to claude.ai, in work/artifact/. Run: node tools/artifact.mjs
// An artifact holds at most 512 files, so the scripts that load before engine.js are joined into one.
import fs from 'fs';
import path from 'path';
import { at } from './pages.mjs';

// build without the project address: the copy on claude.ai has no "Suggest an edit"
delete process.env.REPO;
delete process.env.GITHUB_REPOSITORY;
await import('./build.mjs');

const out = at('work', 'artifact');
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(at('site'), out, { recursive: true });
const drop = f => fs.rmSync(path.join(out, f));
drop('.nojekyll');        // only GitHub Pages reads it
drop('img/earth_bump.jpg'); // nothing loads it
// two satellite photos for each of 184 places don't fit in 512 files: leave them out, and the Map / Photo switch stays hidden
fs.rmSync(path.join(out, 'img', 'photos'), { recursive: true, force: true });
fs.writeFileSync(path.join(out, 'data', 'photos.json'), '{}');
fs.copyFileSync(at('docs', 'how-it-works.md'), path.join(out, 'README.md'));

// the buildings around landmarks travel inside the file of the landmark they are named after, to save files
for (const f of fs.readdirSync(path.join(out, 'data', 'skyline'))) {
  const to = path.join(out, 'data', 'buildings', f), from = path.join('data', 'skyline', f);
  fs.writeFileSync(to, JSON.stringify({ ...JSON.parse(fs.readFileSync(to, 'utf8')), far: JSON.parse(fs.readFileSync(path.join(out, from), 'utf8')) }));
  drop(from);
}
const code = path.join(out, 'skyline.js'), load = "fetch('data/skyline/'+f+'.json').then(r=>{if(!r.ok)throw 0;return r.json()})", js = fs.readFileSync(code, 'utf8');
if (!js.includes(load)) throw new Error('skyline.js loads its files in a new way: change it here too');
fs.writeFileSync(code, js.replace(load, 'BLD.file(f).then(d=>d.far)'));

let html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
const tag = /<script src="([^"]+)"><\/script>\n?/g;
const own = [...html.matchAll(tag)].map(m => m[1]).filter(f => f !== 'config.js' && !f.startsWith('vendor/'));
const end = own.indexOf('engine.js');
if (end < 0) throw new Error('index.html no longer loads engine.js');
// engine.js and what follows stay apart: without 3D graphics engine.js stops and app.js has to run and say so
const joined = own.slice(0, end);
fs.writeFileSync(path.join(out, 'bundle.js'), joined.map(f => `/* ${f} */\n` + fs.readFileSync(path.join(out, f), 'utf8')).join('\n;\n'));
joined.forEach(drop);
html = html.replace(tag, (m, f) => joined.includes(f) ? '' : f === 'engine.js' ? '<script src="bundle.js"></script>' + m : m);
fs.writeFileSync(path.join(out, 'index.html'), html);

const count = fs.readdirSync(out, { recursive: true }).filter(f => fs.statSync(path.join(out, f)).isFile()).length;
if (count > 512) throw new Error(`${count} files: an artifact holds at most 512, so bundle more of them`);
console.log(`${count} of 512 files in work/artifact/`);
