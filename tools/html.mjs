// Makes a web page for every article, so that each has an address, a title and a preview of its own. Used by tools/build.mjs.
// Every page is a copy of site/index.html with its own article written in, so it can be read before, or without, the 3D view.
import fs from 'fs';
import { at, checked } from './pages.mjs';
import { GROUPS } from './subjects.mjs';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const put = (html, from, to) => {
  if (html.split(from).length !== 2) throw new Error(`site/index.html should have this once: ${from}`);
  return html.replace(from, () => to);
};
/** The start of an article, in whole sentences if they fit and whole words if not. */
export const brief = (text, max = 160) => {
  if (text.length <= max) return text;
  let out = '';
  for (const s of text.match(/.+?[.?!](?=\s|$)\s*/g) || []) { if ((out + s).trim().length > max) break; out += s; }
  return out.trim().length > max / 3 ? out.trim() : text.slice(0, max - 1).replace(/[\s,;:.]+\S*$/, '') + '…';
};
const template = () => fs.readFileSync(at('site/index.html'), 'utf8');
/** Where the site is published. It is written once, in site/index.html. */
export const home = (html = template()) => /<link rel="canonical" href="(https:\/\/[^"]+\/)">/.exec(html)[1];
/** The preview picture of a page, or the general one while it has none. */
const preview = id => `img/preview/${fs.existsSync(at('site/img/preview', id + '.jpg')) ? id : 'front'}.jpg`;

const link = e => `<a href="${e.id}">${esc(e.name)}</a>`;
function page(html, e, by, inside) {
  const site = home(html), url = site + e.id, about = brief(`${e.kind}. ${e.text}`), up = [];
  for (let p = by.get(e.parent); p; p = by.get(p.parent)) up.unshift(p);
  const trail = e.chain ? [`<a href="#browse-${e.subject}">${esc(GROUPS.get(e.subject).name)}</a>`, ...e.chain.map(i => link(by.get(i)))] : up.map(link);
  const pic = preview(e.id), parts = [
    `<link rel="canonical" href="${url}">`,
    ...(e.noindex ? ['<meta name="robots" content="noindex">'] : []),
    `<title>${esc(e.name)} | encyclo3Dia</title>`,
    `<meta name="description" content="${esc(about)}">`,
    '<meta property="og:site_name" content="encyclo3Dia"><meta property="og:type" content="article">',
    `<meta property="og:title" content="${esc(e.name)}">`,
    `<meta property="og:description" content="${esc(about)}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:image" content="${site + pic}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${pic.endsWith('front.jpg') ? 'Earth in 3D, with the name encyclo3Dia' : esc(e.name) + ' in 3D'}">`,
    '<meta name="twitter:card" content="summary_large_image">'];
  html = put(html, /<!-- about:[^]*<!-- \/about -->/.exec(html)[0], parts.join('\n'));
  html = put(html, /<meta name="claude:search"[^>]*>\n/.exec(html)[0], '');
  if (e.id !== 'earth') html = put(html, /<script>\/\* without an address[^]*?<\/script>/.exec(html)[0], '');
  html = put(html, /<div id="hello">[^]*?<\/nav><\/div>/.exec(html)[0], ''); // the welcome is for the front page
  html = put(html, '<main id="panel">', `<main id="panel" data-page="${e.id}">`);
  html = put(html, 'aria-label="Where this sits"></nav>', `aria-label="Where this sits">${trail.slice(-3).join('')}</nav>`);
  html = put(html, '>Earth</h1><p id="kind">Planet</p><p id="text">Loading the encyclopedia…</p>', `>${esc(e.name)}</h1><p id="kind">${esc(e.kind)}</p><p id="text">${esc(e.text)}</p>`);
  html = put(html, '<dl id="facts"></dl>', `<dl id="facts">${Object.entries(e.facts).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`);
  html = put(html, '<div id="parts"></div>', `<div id="parts">${(e.sections || []).map(s => `<section><h2>${esc(s.name)}</h2><p>${esc(s.text)}</p></section>`).join('')}</div>`);
  html = put(html, /<!-- the open page's own code[^]*?-->/.exec(html)[0], (e.js || []).map(f => `<script src="${f}.js" data-code="${f}"></script>`).join(''));
  if (e.sources) html = put(html, '<div id="refs" class="q" hidden></div>', `<div id="refs" class="q">Sources<ul>${e.sources.map(([t, u]) => `<li>${u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>` : esc(t)}</li>`).join('')}</ul></div>`);
  if (!checked(e)) html = put(html, '<p id="unsure" class="q" hidden>', '<p id="unsure" class="q">');
  const list = (id, title, L) => `<h2 id="${id[0]}h">${title}</h2><div id="${id}">${L.join('')}</div>`, group = GROUPS.get(e.subject);
  const related = list('rel', 'Related', [...e.related.map(i => link(by.get(i))), ...(group ? [`<a href="#browse-${group.id}">All: ${esc(group.name)}</a>`] : [])]);
  const own = inside.length ? list('kids', 'Inside', inside.map(link)) : '<h2 id="kh" hidden>Inside</h2><div id="kids"></div>';
  html = put(html, '<h2 id="rh" hidden>Related</h2><div id="rel"></div><h2 id="kh" hidden>Inside</h2><div id="kids"></div>', inside.length ? own + related : related + own);
  return html;
}

/** Someone typed an address that isn't there. The likely slips, capitals or a stroke at the end, go to the right page. */
const missing = (html, ids) => `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Page not found | encyclo3Dia</title><meta name="robots" content="noindex">
<meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="${home(html)}img/icon.svg" type="image/svg+xml">
<style>:root{color-scheme:dark}body{margin:0;min-height:100vh;display:grid;place-content:center;padding:24px;background:#070c1e;color:#f1f6ff;font:18px/1.5 system-ui,sans-serif}h1{font-weight:300;font-size:clamp(32px,8vw,56px);line-height:1.1;margin:0}p{max-width:34em}a{color:#9cc3ff}</style></head>
<body><main><h1>There’s no page at this address</h1><p>It may have been moved or renamed. <a href="${home(html)}">Go to encyclo3Dia</a> and search for it there.</p></main>
<script>{const id=decodeURIComponent(location.pathname).replace(/\\/+$/,'').split('/').pop().toLowerCase().replace(/\\.html$/,'').replace(/[ _]+/g,'-');if(${JSON.stringify(ids)}.includes(id))location.replace(${JSON.stringify(home(html))}+id)}</script></body></html>
`;

/** Writes site/<page>.html for every page, site/404.html and site/sitemap.xml. GitHub Pages shows site/mars.html at /mars. */
export function writePages(pages) {
  const html = template(), by = new Map(pages.map(e => [e.id, e])), ids = pages.map(e => e.id);
  for (const f of fs.readdirSync(at('site'))) if (f.endsWith('.html') && f !== 'index.html') fs.rmSync(at('site', f)); // pages that were renamed or taken away
  for (const e of pages) fs.writeFileSync(at('site', e.id + '.html'), page(html, e, by, pages.filter(p => p.parent === e.id)));
  fs.writeFileSync(at('site/404.html'), missing(html, ids));
  fs.writeFileSync(at('site/sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ['', ...pages.filter(e => !e.noindex).map(e => e.id)].map(i => `<url><loc>${home(html) + i}</loc></url>`).join('\n') + '\n</urlset>\n');
}
