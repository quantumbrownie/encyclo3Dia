// Which scripts a page needs besides the ones that every page loads. Used by tools/build.mjs and tools/check.mjs.
// A script in site/ that adds scenes and isn't listed in site/index.html is loaded only for the pages that show one of its scenes.
import fs from 'fs';
import { at } from './pages.mjs';

const listed = new Set([...fs.readFileSync(at('site/index.html'), 'utf8').matchAll(/<script src="([^"/]+)\.js"/g)].map(m => m[1]));
const files = fs.readdirSync(at('site')).filter(f => f.endsWith('.js')).map(f => f.slice(0, -3));
const text = Object.fromEntries(files.map(f => [f, fs.readFileSync(at('site', f + '.js'), 'utf8')]));

/** The scenes in a script: those it adds to IDEAS, and those a page draws for its own sections, the keys given to SECTION.add. */
export const ideasIn = f => /IDEAS=|Object\.assign\(IDEAS,/.test(text[f]) ? [...text[f].matchAll(/^  (\w+):(?:\{(?:solo|still|build|wide|note)\b|stage\()/gm)].map(m => m[1]) : [];
export const viewsIn = f => /SECTION\.add\(\{\n/.test(text[f]) ? [...text[f].split('SECTION.add({\n')[1].matchAll(/^    (\w+):\{/gm)].map(m => m[1]) : [];
const modelsIn = f => [...text[f].matchAll(/^D\.(\w+)=/gm)].map(m => m[1]);
export const scripts = files, everyPage = [...listed];
export const later = files.filter(f => !listed.has(f) && (ideasIn(f).length || viewsIn(f).length));

// a page with stops shows IDEAS, and any other page shows the scenes given to SECTION.add
const where = new Map(), views = new Map(), model = new Map(), name = new Map(), tool = new Map();
for (const f of later) {
  for (const k of ideasIn(f)) where.set(k, f);
  for (const k of viewsIn(f)) views.set(k, f);
  for (const k of modelsIn(f)) model.set(k, f);
  for (const m of text[f].matchAll(/^(?:const|let|function|class) (\w+)(?=[=({])/gm)) name.set(m[1], f);
  for (const m of text[f].matchAll(/Object\.assign\(IDEA,\{([^}]*)\}|\bIDEA\.(\w+)=(?!=)/g)) for (const n of (m[1] || m[2]).split(',')) tool.set(n.trim().split(':')[0], f);
}
/** What a script uses from later scripts: their names, their scenes, and the tools they add to IDEA. As [name, script]. */
export const borrows = f => {
  const out = [...name].filter(([n, g]) => g !== f && new RegExp(`(?<![\\w$.'"\`])${n}(?=\\.\\w|[[(])|[(,=]${n}(?=[,)/*])`).test(text[f].replace(/\/\*[^]*?\*\//g, '')));
  for (const m of text[f].matchAll(/\bIDEAS\.(\w+)/g)) { const g = where.get(m[1]); if (g && g !== f) out.push(['IDEAS.' + m[1], g]); }
  const tools = [...text[f].matchAll(/\{([^{}]*)\}=IDEA\b/g)].flatMap(m => m[1].split(',').map(n => n.split(':')[0])).concat([...text[f].matchAll(/\bIDEA\.(\w+)/g)].map(m => m[1]));
  for (const n of new Set(tools)) if (tool.has(n) && tool.get(n) !== f) out.push(['IDEA.' + n, tool.get(n)]);
  return out;
};
const chain = (f, done = new Set()) => { if (done.has(f)) return done; for (const [, g] of borrows(f)) if (!done.has(g)) chain(g, done); return done.add(f); };
/** The scripts a page needs, in the order they have to run. */
export const needs = e => {
  const out = new Set(), from = e.stops ? where : views;
  for (const k of [e.open, ...(e.sections || []).map(s => s.show)]) if (from.has(k)) chain(from.get(k), out);
  if (model.has(e.model)) chain(model.get(e.model), out);
  return [...out];
};
