// Turns pages/ and sources.json into the files the site loads. Run: node tools/build.mjs
import fs from 'fs';
import { at, readAll } from './pages.mjs';
import { writePages } from './html.mjs';
import { needs } from './code.mjs';
import { browse, connect, GROUPS } from './subjects.mjs';

const write = (file, text) => fs.writeFileSync(at(file), text);
const pages = connect(readAll());
for (const e of pages) { const js = needs(e); if (js.length) e.js = js; }
write('site/data/entries.json', '[\n' + pages.map(e => JSON.stringify(e)).join(',\n') + '\n]\n');
write('site/data/subjects.json', JSON.stringify(browse(pages)) + '\n');
writePages(pages);

const S = JSON.parse(fs.readFileSync(at('sources.json'), 'utf8'));
write('site/data/credits.json', JSON.stringify({ sources: S.sources.map(({ files, ...s }) => s), notes: S.notes }, null, 1) + '\n');

// The squares of the close-up map that have a file: see site/world.js
const squares = fs.readdirSync(at('site/data/map')).map(f => /^\d+-\d+/.exec(f)?.[0]).filter(Boolean).sort().join(' ');
// The names of the subjects, and the project on GitHub, which the "About" box links to. GitHub fills this in when it builds the site.
// To try it on your own computer: REPO=owner/name node tools/build.mjs
const repo = process.env.REPO || process.env.GITHUB_REPOSITORY || '';
write('site/config.js', `/* made by tools/build.mjs */\nself.SITE=${JSON.stringify({ repo: repo ? 'https://github.com/' + repo : '', branch: process.env.BRANCH || 'main', subjects: Object.fromEntries([...GROUPS].map(([id, g]) => [id, [g.name, g.place || 0]])), map: squares })};\n`);

export const sourcesPage = () => {
  const o = ['# Sources and licences', '', '<!-- Made from sources.json by tools/build.mjs. Edit that file instead. -->', '',
    'The code is under the [MIT licence](LICENSE), and the words in `pages/` are under [CC BY-SA 4.0](LICENSE-TEXT.md). The data, pictures and models below came from other people and keep their own licences. Paths are inside `site/`.', '',
    'If you reuse something from this list, follow its licence and credit its makers. ODbL and CC BY-SA also ask you to share your changes under the same licence.', ''];
  for (const g of new Set(S.sources.map(s => s.group))) {
    o.push('## ' + g, '');
    for (const s of S.sources.filter(s => s.group === g)) {
      o.push(`- **${s.url ? `[${s.what}](${s.url})` : s.what}.** ${s.by}. Licence: ${s.licence}.${s.changed ? ` Changed here: ${s.changed}.` : ''}${s.caution ? ` **Note:** ${s.caution}` : ''}${s.files.length ? ` Files: ${s.files.map(f => '`' + f + '`').join(', ')}.` : ''}`);
    }
    o.push('');
  }
  return o.join('\n') + '## Good to know\n\n' + S.notes.map(n => '- ' + n).join('\n') + '\n';
};
write('SOURCES.md', sourcesPage());
console.log(`Built ${pages.length} pages.`);
// GitHub publishes what this makes, and visitors' browsers need the list of files. By hand: node tools/files.mjs
if (process.env.CI) (await import('./files.mjs')).list();
