// Counts how many of Wikipedia's 1,000 vital articles have a page here, and writes docs/vital-articles.md. Run: node tools/vital.mjs
// The list is tools/data/vital/level3.json. For each subject: "page" is its own page, "inside" the page that covers part of it,
// "basic" means a country, city or element with only facts made from data, "kind" the page it should get, and "top" marks the 100 most vital.
import fs from 'fs';
import { at } from './pages.mjs';

const list = JSON.parse(fs.readFileSync(at('tools/data/vital/level3.json'), 'utf8'));
const has = id => fs.existsSync(at(`pages/${id}.md`));
const slug = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
for (const r of list) {
  if (!r.page && r.inside !== slug(r.name) && has(slug(r.name))) r.page = slug(r.name);
  for (const id of [r.page, r.inside]) if (id && !has(id)) { console.error(`"${r.name}" points to pages/${id}.md, which isn't there`); process.exit(1); }
}
const of = (l, k) => l.filter(r => k === 'page' ? r.page : !r.page && (k === 'missing' ? !r.inside && !r.basic : r[k])).length;
const top = list.filter(r => r.top), groups = [...new Set(list.map(r => r.group))];
const row = (n, l) => `| ${n} | ${l.length} | ${of(l, 'page')} | ${of(l, 'inside')} | ${of(l, 'basic')} | ${of(l, 'missing')} |`;
const name = r => r.name + (r.top ? '*' : '') + (r.inside ? ` ([${r.inside}](../pages/${r.inside}.md))` : '');
const some = (l, title) => l.length ? `**${title} (${l.length}):** ${l.map(name).join(', ')}.\n` : '';
fs.writeFileSync(at('docs/vital-articles.md'), `# The 1,000 vital articles

Made by \`node tools/vital.mjs\`. Change \`tools/data/vital/level3.json\`, not this file.

The subjects are Wikipedia's [level 3 vital articles](https://en.wikipedia.org/wiki/Wikipedia:Vital_articles/Level_3), as listed on 28 December 2026 (${list.length} of them), by its editors, CC BY-SA 4.0. A star marks the 100 at [level 2](https://en.wikipedia.org/wiki/Wikipedia:Vital_articles/Level_2). The sorting is this project's own judgement.

**${of(top, 'page')} of the top ${top.length} and ${of(list, 'page')} of all ${list.length} have a page of their own.** Another ${of(list, 'inside')} are covered in part by a page about something else, and ${of(list, 'basic')} countries, cities and elements open with facts from data but no article.

| | Subjects | Own page | Part of another | Only basic facts | Missing |
|---|---|---|---|---|---|
${row('Top 100', top)}
${groups.map(g => row(g, list.filter(r => r.group === g))).join('\n')}
${row('**All**', list)}

The groups below are in the order to work through them. **Full pages** have sections and several views. **Shorter pages** have one good model: see "Shorter pages" in [how-it-works.md](how-it-works.md). **Last** are ideas such as justice or belief, which have no obvious thing to model and need a plan first. A page in brackets already covers part of the subject.

Elephant, camel, blue whale and honey bee have pages too, but are on Wikipedia's longer list of 10,000, not this one.

${groups.map((g, i) => { const l = list.filter(r => r.group === g), t = k => l.filter(r => !r.page && r.kind === k), done = l.filter(r => r.page); return `## ${i + 1}. ${g}\n\n` + [done.length ? `**Done (${done.length}):** ${done.map(r => `[${r.name}](../pages/${r.page}.md)${r.top ? '*' : ''}`).join(', ')}.\n` : '', some(t('full'), 'Full pages'), some(t('short'), 'Shorter pages'), some(t('last'), 'Last')].filter(Boolean).join('\n'); }).join('\n')}`);
console.log(`${of(list, 'page')} of ${list.length} vital articles have their own page, and ${of(top, 'page')} of the top ${top.length}.`);
