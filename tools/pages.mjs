// Reads and writes the page files in pages/. The format is explained in CONTRIBUTING.md.
import fs from 'fs';
import path from 'path';
export const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
export const at = (...p) => path.join(ROOT, ...p);

const fail = (file, line, why) => { throw new Error(`pages/${file}${line ? ' line ' + line : ''}: ${why}`); };
const PLAIN = ['name', 'kind', 'parent', 'subject', 'also', 'words', 'data', 'note'];
const BLOCKS = ['facts', 'sources', 'scene'];

/** Turn the text of a page file into the record that the site uses. */
export function parse(text, file) {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  if (lines[0].trim() !== '---') fail(file, 1, 'the file must start with a line of three dashes (---)');
  const end = lines.indexOf('---', 1);
  if (end < 0) fail(file, 0, 'the second line of three dashes (---) is missing');
  const e = { id: path.basename(file, '.md'), parent: null, facts: {} }, seen = new Set();
  let block = '';
  for (let i = 1; i < end; i++) {
    const l = lines[i], n = i + 1;
    if (!l.trim()) continue;
    if (/^\s/.test(l)) {
      const s = l.trim();
      if (block === 'facts') {
        const k = s.indexOf(': ');
        if (k < 1) fail(file, n, 'a fact is written as "Label: value"');
        const key = s.slice(0, k);
        if (key in e.facts) fail(file, n, `the fact "${key}" appears twice`);
        e.facts[key] = s.slice(k + 2).trim();
      } else if (block === 'sources') {
        const m = /^- (.+?)(?: \| (https?:\/\/\S+))?$/.exec(s);
        if (!m) fail(file, n, 'a source is written as "- Title | https://address"');
        e.sources.push(m[2] ? [m[1], m[2]] : [m[1]]);
      } else if (block === 'scene') {
        const k = s.indexOf(': ');
        if (k < 1) fail(file, n, 'a scene setting is written as "name: value"');
        const key = s.slice(0, k);
        if (key in e) fail(file, n, `"${key}" appears twice`);
        try { e[key] = JSON.parse(s.slice(k + 2)); } catch { fail(file, n, `the value of "${key}" is not valid JSON (words need "double quotes")`); }
      } else fail(file, n, 'this line is indented, but nothing above it takes a list');
      continue;
    }
    const m = /^([a-z]+):\s*(.*)$/.exec(l);
    if (!m) fail(file, n, 'expected "name: value"');
    const [, key, value] = m;
    if (seen.has(key)) fail(file, n, `"${key}" appears twice`);
    seen.add(key);
    block = '';
    if (BLOCKS.includes(key)) {
      if (value) fail(file, n, `put the ${key} on the lines below, indented`);
      block = key;
      if (key === 'sources') e.sources = [];
    } else if (PLAIN.includes(key)) {
      if (!value) fail(file, n, `"${key}" is empty`);
      if (key === 'also') e.alias = value.split(',').map(s => s.trim()).filter(Boolean);
      else if (key === 'words') e.words = value.split(',').map(s => s.trim()).filter(Boolean);
      else if (key === 'data') e.src = value.trim();
      else e[key] = value.trim();
    } else fail(file, n, `"${key}" is not a field. Use ${[...PLAIN, ...BLOCKS].join(', ')}`);
  }
  const flat = l => l.join('\n').trim().replace(/\s*\n\s*/g, ' ');
  let part = [];
  const parts = [part];
  for (let i = end + 1; i < lines.length; i++) {
    if (!/^#/.test(lines[i])) { part.push(lines[i]); continue; }
    const m = /^## ([^|]+?)(?: \| ([a-z]+))?\s*$/.exec(lines[i]);
    if (!m) fail(file, i + 1, 'a section starts with "## Title" or "## Title | what to show"');
    parts.push(part = []);
    (e.sections ||= []).push({ name: m[1], ...(m[2] ? { show: m[2] } : {}) });
  }
  e.text = flat(parts[0]);
  e.sections?.forEach((s, i) => { s.text = flat(parts[i + 1]); });
  return e;
}

/** The reverse: write a record as a page file. */
export function print(e) {
  const o = ['---'], { id, name, kind, parent, subject, alias, words, facts, src, note, sources, text, sections, ...scene } = e;
  o.push('name: ' + name, 'kind: ' + kind);
  if (parent) o.push('parent: ' + parent);
  if (subject) o.push('subject: ' + subject);
  if (alias?.length) o.push('also: ' + alias.join(', '));
  if (words?.length) o.push('words: ' + words.join(', '));
  if (Object.keys(facts).length) o.push('facts:', ...Object.entries(facts).map(([k, v]) => `  ${k}: ${v}`));
  if (src) o.push('data: ' + src);
  if (note) o.push('note: ' + note);
  if (sources) o.push('sources:', ...sources.map(s => '  - ' + s.join(' | ')));
  o.push('scene:', ...Object.entries(scene).map(([k, v]) => `  ${k}: ${typeof v === 'number' && v >= 1e15 ? v.toExponential() : JSON.stringify(v)}`));
  return o.join('\n') + '\n---\n' + text + '\n' + (sections || []).map(s => `\n## ${s.name}${s.show ? ' | ' + s.show : ''}\n\n${s.text}\n`).join('');
}

// has a source for its facts, and not only for who made its 3D model or outline
export const checked = e => (e.sources || []).some(([t]) => !/^(3D model|Outline), /.test(t));

export const readAll = () => fs.readdirSync(at('pages')).filter(f => f.endsWith('.md')).sort().map(f => parse(fs.readFileSync(at('pages', f), 'utf8'), f));
