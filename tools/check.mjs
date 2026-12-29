// Checks every page and source before a change goes in. Run: node tools/check.mjs
import fs from 'fs';
import path from 'path';
import { at, checked, parse } from './pages.mjs';
import { GROUPS, subjectOf } from './subjects.mjs';

const bad = [], say = (f, why) => bad.push(`${f}: ${why}`);
const pages = [];
for (const f of fs.readdirSync(at('pages')).sort()) {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*\.md$/.test(f)) { say('pages/' + f, 'use lowercase letters, digits and single dashes, ending in .md'); continue; }
  try { pages.push(parse(fs.readFileSync(at('pages', f), 'utf8'), f)); } catch (x) { bad.push(x.message); }
}
// each page becomes site/<name>.html, at the address /<name>
for (const e of pages) if (['index', '404'].includes(e.id) || fs.existsSync(at('site', e.id))) say(`pages/${e.id}.md`, 'the site needs this name itself, so pick another');
const by = new Map(pages.map(e => [e.id, e]));
const num = (v, a, b) => typeof v === 'number' && Number.isFinite(v) && v >= a && v <= b;
const code = ['models', 'trips', 'globes', 'empires', 'life', 'body', 'cell', 'plant', 'buildings', 'skyline', 'land', 'country', 'animals', 'sstars', 'fusion', 'giant', 'rocky', 'sections', 'ideas', 'sun', 'heart', 'lives', 'constellations', 'shuttle', 'engine'].map(f => fs.readFileSync(at(`site/${f}.js`), 'utf8')).join('\n');
const drawn = m => new RegExp(`\\bD\\.${m}\\s*=|[{,\\n]\\s*${m}\\s*[(:]`).test(code);
const layers = Object.keys(new Function('return ' + /const LAYERS=(\{.*?\});/.exec(fs.readFileSync(at('site/app.js'), 'utf8'))[1])());
// scenes that a page draws for its own sections: the keys given to SECTION.add
const views = fs.readdirSync(at('site')).filter(f => f.endsWith('.js')).map(f => fs.readFileSync(at('site', f), 'utf8')).filter(s => /SECTION\.add\(\{\n/.test(s)).flatMap(s => [...s.split('SECTION.add({\n')[1].matchAll(/^    (\w+):\{/gm)].map(m => m[1]));
// scenes are in ideas.js, and in every file that adds to IDEAS
const ideas = [...fs.readdirSync(at('site')).filter(f => f.endsWith('.js')).map(f => fs.readFileSync(at('site', f), 'utf8')).filter(s => /IDEAS=|Object\.assign\(IDEAS,/.test(s)).join('\n').matchAll(/^  (\w+):(?:\{(?:solo|still|build|wide|note)\b|stage\()/gm)].map(m => m[1]);
// the parts that a scene lets words point at: parts:{name: ...} inside it
const partsOf = {};
for (const s of fs.readdirSync(at('site')).filter(f => f.endsWith('.js')).map(f => fs.readFileSync(at('site', f), 'utf8')).filter(s => /IDEAS=|Object\.assign\(IDEAS,/.test(s))) for (const m of s.matchAll(/^  (\w+):\{(?:.*,)?(?:\n +)?.*?\bparts:\{([^}]*)\}/gm)) partsOf[m[1]] = [...m[2].matchAll(/(\w+):/g)].map(q => q[1]);
for (const k of new Set(ideas.filter((k, i) => ideas.indexOf(k) !== i))) say('site', `two scenes are called "${k}", and only the last one loaded is ever shown`);
const nations = JSON.parse(fs.readFileSync(at('site/data/countries.json'), 'utf8')).map(c => c.c);
const names = new Map(), said = new Map();
for (const e of pages) {
  const f = `pages/${e.id}.md`;
  for (const k of ['name', 'kind', 'text', 'model']) if (typeof e[k] !== 'string' || !e[k]) say(f, `"${k}" is missing`);
  if (/^\w+$/.test(e.model || '') && !drawn(e.model)) say(f, `there is no 3D model called "${e.model}"`);
  if (!num(e.size, 1e-20, 1e28)) say(f, '"size" must be a number of metres');
  if (e.id !== 'universe') {
    if (!by.has(e.parent)) say(f, `its parent "${e.parent}" has no page`);
    else for (let p = e, n = 0; p && p.parent; p = by.get(p.parent)) if (++n > 40) { say(f, 'its parents go round in a circle'); break; }
  }
  if (!GROUPS.has(subjectOf(e, by))) say(f, `add a line such as "subject: ideas", so that it can be found by browsing. The subjects are ${[...GROUPS.keys()].join(', ')}`);
  for (const w of e.words || []) { if (said.has(w)) say(f, `the word "${w}" already leads to ${said.get(w)}`); said.set(w, e.id); }
  for (const i of e.see || []) if (!by.has(i)) say(f, `"see" names a page that isn't there: "${i}"`);
  if (e.on && (!by.has(e.on[0]) || !num(e.on[1], -90, 90) || !num(e.on[2], -180, 180))) say(f, '"on" must be ["world", latitude, longitude]');
  if ('pair' in e && !num(e.pair, 0.5, 3)) say(f, '"pair" must be how far to the man’s left the woman stands, in metres');
  if (e.sky && (!num(e.sky[0], 0, 24) || !num(e.sky[1], -90, 90) || !num(e.sky[2], 0, 1e11))) say(f, '"sky" must be [hours 0 to 24, degrees -90 to 90, light-years]');
  if (/<|&[a-z]+;/i.test(e.text + (e.note || '') + Object.values(e.facts).join())) say(f, 'write plain words, without HTML');
  if ((e.text || '').length > 900) say(f, `the text is ${e.text.length} characters long; keep it under 900`);
  for (const s of e.sections || []) {
    const t = `the section "${s.name}"`;
    if (!s.text) say(f, `${t} has no text`);
    if (s.text.length > 900) say(f, `${t} is ${s.text.length} characters long; keep it under 900`);
    if (/<|&[a-z]+;/i.test(s.name + s.text)) say(f, `${t}: write plain words, without HTML`);
    if (s.show && !['inside', 'gases', 'flow', 'provinces', 'heights', 'sea', 'dust', 'moons', 'clear', 'vents', 'around', 'winds', 'cap', 'storm', 'scars', 'field', 'aurora', 'rings', 'jets', 'trail', 'spot', 'seasons', 'laps', 'magnetosphere', 'lava', 'tide', 'home', 'race', 'echo', 'beside', 'heat', 'day', 'umbra', 'tail', 'crash', ...views, ...layers].includes(s.show) && !(e.stops && ideas.includes(s.show))) say(f, `${t} can't show "${s.show}"`);
    if (!e.stops) for (const k of { inside: ['inside'], gases: ['gases'], flow: ['inside', 'slice', 'plumes', 'slabs'], provinces: ['inside', 'slice', 'provinces'], heights: ['heights'], sea: ['heights', 'sea'], dust: ['dust'], clear: ['under'], vents: ['inside', 'slice', 'vents'], around: ['pins'], winds: ['winds'], cap: ['cap'], storm: ['storm'], scars: ['scars'], field: ['field'], aurora: ['field'], rings: ['faint'], jets: ['jets'], trail: ['trail'], spot: ['oval'], seasons: ['seasons', 'el'], laps: ['laps', 'orbit'], magnetosphere: ['field'], lava: ['hot'], tide: ['tide', 'locked'], home: ['locked', 'look'], race: ['race'], echo: ['locked'], beside: ['beside'], heat: ['heat'], day: ['day'], umbra: ['umbra'], tail: ['tail'], crash: ['crash'] }[s.show] || []) if (!e[k]) say(f, `${t} needs "${k}" under scene`);
  }
  if (e.inside && !(Array.isArray(e.inside) && e.inside.length && e.inside.every((s, i) => typeof s[0] === 'string' && num(s[1], i ? e.inside[i - 1][1] : 0, 1e6) && /^#[0-9a-f]{6}$/i.test(s[2])))) say(f, '"inside" must be [[name, outer radius in km, "#colour"], ...] from the centre out');
  const side = s => s === 'west' || s === 'east', all = (k, ok, how) => e[k] && !(Array.isArray(e[k]) && e[k].every(ok)) && say(f, `"${k}" must be ${how}`);
  if (e.slice && !(num(e.slice[0], -180, 180) && num(e.slice[1], 10, 89))) say(f, '"slice" must be [longitude in the middle, half the angle taken out, 10 to 89]');
  all('plumes', q => side(q[0]) && num(q[1], -90, 90) && num(q[2], -90, 90), '[["west" or "east", latitude at the core, latitude at the top], ...]');
  all('slabs', q => side(q[0]) && num(q[1], -90, 90) && num(q[2], -90, 90) && num(q[3], 1, 1e6), '[["west" or "east", latitude where it sinks, latitude where it ends, depth in km], ...]');
  all('provinces', q => typeof q[0] === 'string' && typeof q[1] === 'string' && side(q[2]) && num(q[3], -90, 90) && num(q[4], q[3], 90) && num(q[5], 1, 1e6), '[[name, small print, "west" or "east", south, north, height in km], ...]');
  if (e.gases && !(Array.isArray(e.gases) && e.gases.every(g => typeof g[0] === 'string' && num(g[1], 0, 100)) && Math.abs(e.gases.reduce((n, g) => n + g[1], 0) - 100) < 0.5)) say(f, '"gases" must be [[name, percent], ...] adding up to 100');
  const titles = new Set((e.sections || []).map(s => s.name));
  for (const k of ['look', 'pins', 'say', 'close', 'zones']) for (const t of Object.keys(e[k] || {})) if (!titles.has(t)) say(f, `"${k}" names a section that isn't there: "${t}"`);
  for (const [t, v] of Object.entries(e.look || {})) if (!((v[0] === null && v[1] === null || num(v[0], -110, 110) && num(v[1], -180, 180)) && num(v[2], 0.01, 1e4))) say(f, `"look" for "${t}" must be [latitude (more than 90 looks from beyond the pole), longitude, width of the view in world widths], with null for both places to leave the world as it stands`);
  for (const [t, L] of Object.entries(e.pins || {})) for (const p of L) { if (!(typeof p[0] === 'string' && num(p[1], -90, 90) && num(p[2], -180, 180))) say(f, `"pins" for "${t}" must be [[name, latitude, longitude], ...]`); if (p[3] && !by.has(p[3])) say(f, `"pins" for "${t}" names a page that isn't there: "${p[3]}"`); }
  // pages about people, and about subjects that aren't a place
  if (e.stops) {
    const where = q => Array.isArray(q) && num(q[0], -90, 90) && num(q[1], -180, 180), pic = q => {
      if (!(Array.isArray(q) && q.length === 5 && q.every(x => typeof x === 'string' && x))) say(f, 'a picture must be [file, what it shows, who by, licence, address]');
      else if (!fs.existsSync(at('site/img/people', q[0]))) say(f, `site/img/people/${q[0]} is missing`);
    };
    const person = 'born' in e;
    if (e.open && !ideas.includes(e.open)) say(f, `"open" names a scene that isn't there: "${e.open}"`);
    if (person && !(num(e.born, -5000, 2100) && num(e.died, e.born, 2200))) say(f, 'a page with "born" needs "died" as well, as years');
    if (person && !(Array.isArray(e.life) && e.life.length && e.life.every((q, i) => typeof q[0] === 'string' && where(q.slice(1)) && num(q[3], i ? e.life[i - 1][3] : -5000, 2200)))) say(f, '"life" must be [[place, latitude, longitude, year], ...] in the order they lived there');
    for (const t of titles) if (person && !e.stops[t]) say(f, `"stops" has nothing for the section "${t}"`);
    for (const [t, v] of Object.entries(e.stops)) {
      if (!titles.has(t)) say(f, `"stops" names a section that isn't there: "${t}"`);
      if (!(where(v.at) || v.at === 'sun' || v.at === 'night' || !person && !v.at || Array.isArray(v.at?.sky) || by.has(v.at?.page))) say(f, `"stops" for "${t}": "at" must be [latitude, longitude], "sun", "night", {"sky": [hours, degrees, light-years]} or {"page": a page out in space}`);
      if (!num(v.wide, 1e-15, 1e27) && (person || 'wide' in v)) say(f, `"stops" for "${t}": "wide" must be a number of metres`);
      if (person && !(Array.isArray(v.years) && num(v.years[0], e.born - 1, 2200) && num(v.years[1], v.years[0], 2200))) say(f, `"stops" for "${t}": "years" must be [from, to]`);
    }
    for (const t of Object.keys(e.photos || {})) if (!titles.has(t)) say(f, `"photos" names a section that isn't there: "${t}"`);
    [e.photo, ...Object.values(e.photos || {})].filter(Boolean).forEach(pic);
  }
  for (const [t, P] of Object.entries(e.points || {})) {
    const s = (e.sections || []).find(s => s.name === t);
    if (!s) { say(f, `"points" names a section that isn't there: "${t}"`); continue; }
    if (!partsOf[s.show]) { say(f, `"points" for "${t}": its scene has no parts to point at`); continue; }
    for (const [w, p] of Object.entries(P)) {
      if (!s.text.includes(w)) say(f, `"points" for "${t}": the words "${w}" aren't in that section`);
      if (!partsOf[s.show].includes(p)) say(f, `"points" for "${t}": the scene has no part called "${p}". It has ${partsOf[s.show].join(', ')}`);
    }
  }
  if (e.sections?.some(s => s.show === 'moons') && !pages.some(m => m.parent === e.id && m.orbit)) say(f, 'the section with moons needs pages for them, with "orbit" and this page as their parent');
  if (e.heights) { const K = e.heights.knots; if (!fs.existsSync(at('site/img', String(e.heights.img)))) say(f, `site/img/${e.heights.img} is missing`); if (!(Array.isArray(K) && K.length > 1 && K[0][0] === 0 && K.at(-1)[0] === 255 && K.every((q, i) => !i || q[0] > K[i - 1][0] && q[1] > K[i - 1][1]))) say(f, '"heights" needs knots: [[0, lowest height in metres], ..., [255, highest]]'); }
  if (e.heights?.scale && !num(e.heights.scale, 0.1, 10)) say(f, '"scale" in "heights" must be from 0.1 to 10');
  if (e.heat && !(num(e.heat[0], -180, 480) && num(e.heat[1], -273, e.heat[0]))) say(f, '"heat" must be [°C with the Sun overhead, °C at night], up to 480');
  if (e.day && !(num(e.day.days, 0.1, 1e4) && (!('stretch' in e.day) || num(e.day.stretch, 0, 0.9)))) say(f, '"day" must be {"days": Earth days from one sunrise to the next, ...}');
  if (e.tail && !/^#[0-9a-f]{6}$/i.test(e.tail)) say(f, '"tail" must be a "#colour"');
  if (e.crash && !fs.existsSync(at('site/data', String(e.crash)))) say(f, `site/data/${e.crash} is missing`);
  if (e.flat && !num(e.flat, 0, 0.5)) say(f, '"flat" must be how much shorter the world is from pole to pole, from 0 to 0.5');
  all('winds', q => num(q[0], -85, 85) && num(q[1], -600, 600), '[[latitude, east wind in m/s], ...]');
  all('whirls', q => num(q[0], -90, 90) && num(q[1], -180, 180) && num(q[2], 0.1, 90) && num(q[3], 0.1, 90) && num(q[4], -1000, 1000) && q[4], '[[latitude, longitude, half its width in degrees, half its height, days to turn once], ...]');
  all('scars', q => typeof q[0] === 'string' && num(q[1], -90, 90) && num(q[2], -180, 180) && num(q[3], 1, 1e5), '[[name, latitude, longitude, width in km], ...]');
  all('faint', q => typeof q[0] === 'string' && num(q[1], 1, 1e7) && num(q[2], q[1], 1e7) && num(q[3], 0, 1) && /^#[0-9a-f]{6}$/i.test(q[4]) && num(q[5], -180, 180) && (q[6] == null || num(q[6], q[1], q[2])) && (q[7] === undefined || num(q[7][0], -360, 360) && num(q[7][1], 0.1, 360)), '[[name, inner edge in km, outer edge in km, brightness from 0 to 1, "#colour", where its name goes in degrees, where it is brightest in km if not all over, [longitude where an arc starts, its length in degrees]], ...]');
  all('vents', q => side(q[0]) && num(q[1], -90, 90), '[["west" or "east", latitude], ...]');
  if (e.trail && !(typeof e.trail[0] === 'string' && num(e.trail[1], 1, 1e8) && num(e.trail[2], e.trail[1], 1e8) && num(e.trail[3], 0, 1) && /^#[0-9a-f]{6}$/i.test(e.trail[4]) && num(e.trail[5], -180, 180) && num(e.trail[6], e.trail[1], e.trail[2]))) say(f, '"trail" must be [name, inner edge in km, outer edge in km, brightness from 0 to 1, "#colour", where its name goes in degrees, where it is brightest in km]');
  if (e.rings && !(fs.existsSync(at('site/img', String(e.rings[0]))) && num(e.rings[1], 1, 1e7) && num(e.rings[2], e.rings[1], 1e7) && (e.rings[3] === undefined || num(e.rings[3], 1, 20)))) say(f, '"rings" must be [a picture in site/img, distance from the centre in km at its left edge, and at its right edge, how many times brighter to show them if they are dark]');
  if (e.storm && !(num(e.storm[0], -80, 80) && num(e.storm[1], -180, 180) && num(e.storm[2], 1, 20))) say(f, '"storm" must be [latitude, longitude where it starts, half its width in degrees of latitude]');
  if (e.jets && !(Array.isArray(e.jets.at) && e.jets.at.length && e.jets.at.every(q => num(q[0], -90, 90) && num(q[1], -180, 180)) && num(e.jets.tall, 0.1, 1e5) && (e.jets.drift === undefined || num(e.jets.drift, 1, 1e4)))) say(f, '"jets" must be {"at": [[latitude, longitude], ...], "tall": km, "color": "#colour"}');
  if (e.oval && !(num(e.oval[0], -70, 70) && num(e.oval[1], -180, 180) && num(e.oval[2], 1, 40) && num(e.oval[3], 1, 30))) say(f, '"oval" must be [latitude, longitude, half its width in degrees, half its height]');
  if (e.seasons && !(num(e.seasons.from, 1000, 3000) && num(e.seasons.years, 0.1, 1000) && num(e.seasons.still, e.seasons.from, e.seasons.from + e.seasons.years))) say(f, '"seasons" must be {"from": first year shown, "years": how many, "still": the year to show when nothing moves}');
  if (e.roll && !num(e.roll, -180, 180)) say(f, '"roll" must be how far the world leans to the right, in degrees');
  if (e.jets?.arch && !e.jets.at.every(q => num(q[2], 1, 1e4) && num(q[3], 1, 1e4))) say(f, '"jets" with "arch" needs "at": [[latitude, longitude, height in km, distance in km where it lands], ...]');
  all('hot', q => num(q[0], -90, 90) && num(q[1], -180, 180) && (q[2] === undefined || num(q[2], 0.1, 20)), '[[latitude, longitude, size if not 1], ...]');
  if ('tide' in e && !num(e.tide, 0.001, 0.3)) say(f, '"tide" must be how far the moon is stretched in the drawing, up to 0.3');
  if (e.locked && !(e.orbit && e.parent)) say(f, '"locked" is for a moon with "orbit"');
  all('race', q => by.get(q[0])?.orbit && by.get(q[0]).parent === e.parent && num(q[1], 0.001, 100), '[[page of a moon of the same planet, laps in the same time], ...]');
  all('beside', q => by.get(q[0])?.model === 'body' && num(q[1], -20, 20), '[[page of a world, how far to the right in world widths], ...]');
  for (const [t, v] of Object.entries(e.close || {})) if (!(fs.existsSync(at('site/img/close', String(v[0]))) && num(v[1], -89, 89) && num(v[2], -180, 180) && num(v[3], 0.1, 60))) say(f, `"close" for "${t}" must be [a picture in site/img/close, latitude, longitude, degrees from its middle to its edge]`);
  for (const [t, L] of Object.entries(e.zones || {})) if (!(Array.isArray(L) && L.every(q => typeof q[0] === 'string' && num(q[1], -90, 90) && num(q[2], -180, 180) && num(q[3], 1, 1e5)))) say(f, `"zones" for "${t}" must be [[name, latitude, longitude, distance from the middle in km], ...]`);
  if (e.under && !fs.existsSync(at('site/img', String(e.under)))) say(f, `site/img/${e.under} is missing`);
  if (e.fast && !num(e.fast, 1, 1e6)) say(f, '"fast" must be how many times faster than life the winds blow');
  if (e.cap && !(fs.existsSync(at('site/img', String(e.cap.img))) && num(e.cap.reach, 1, 60) && [undefined, 'north', 'south'].includes(e.cap.pole) && (e.cap.whirls || []).every(q => num(q[0], -1, 1) && num(q[1], -1, 1) && num(q[2], 0.01, 1)))) say(f, '"cap" must be {"img": a picture in site/img, "reach": degrees of latitude it covers, "whirls": [[right, down, radius], ...]}, with "pole": "north" for the other pole');
  if (e.field && !fs.existsSync(at('site/data/field', String(e.field)))) say(f, `site/data/field/${e.field} is missing`);
  if (e.dust && !/^#[0-9a-f]{6}$/i.test(e.dust)) say(f, '"dust" must be a "#colour"');
  if (!e.noindex) { const k = e.name.toLowerCase(); if (names.has(k)) say(f, `pages/${names.get(k)}.md has the same name`); names.set(k, e.id); }
  if (e.model === 'build' && !fs.existsSync(at(`site/data/buildings/${e.id}.json`))) say(f, `site/data/buildings/${e.id}.json is missing`);
  if (e.blocks && !fs.existsSync(at(`site/data/skyline/${e.blocks}.json`))) say(f, `site/data/skyline/${e.blocks}.json is missing`);
  if (e.clear && !(e.on && num(e.clear[0], 0, 2000) && num(e.clear[1], e.clear[0], 2000))) say(f, '"clear" must be [metres to clear of all buildings, metres to clear of those over 40 m], on a page with "on"');
  if (e.model === 'land' && !fs.existsSync(at(`site/data/land/${e.id}.json`))) say(f, `site/data/land/${e.id}.json is missing`);
  if (e.model === 'country') { const j = `site/data/countries/${e.id}.json`; if (!fs.existsSync(at(j))) say(f, `${j} is missing`); if (!nations.includes(e.nation)) say(f, `"nation" must be a two-letter code from site/data/countries.json, not "${e.nation}"`); if (!num(e.tall, 1, 200)) say(f, '"tall" must say how many times to stretch the heights, from 1 to 200'); }
  if (e.model === 'animal') {
    if ([e.glb, e.cut, e.soon].filter(Boolean).length !== 1) say(f, 'an animal needs one of "glb", "cut" and "soon"');
    if (e.cut) { const j = `site/data/animals/${e.id}.json`; if (!num(e.cut, 0.001, 100)) say(f, '"cut" must be the length of the outline in metres'); if (!fs.existsSync(at(j))) say(f, `${j} is missing`); else if (!JSON.parse(fs.readFileSync(at(j), 'utf8')).every(q => q.length > 5 && q.length % 2 === 0 && q.every(v => num(v, 0, 4000)))) say(j, 'an outline must be [[along, up, along, up, ...], holes...], with 4000 for the whole length'); }
    if (e.glb && !(Array.isArray(e.glb) && num(e.glb[0], 0.001, 100) && (e.glb[1] === undefined || num(e.glb[1], -7, 7)))) say(f, '"glb" must be [length in metres, turn in radians]');
    if (e.glb) { const j = `site/data/animals/${e.id}.glb`; if (!fs.existsSync(at(j))) say(f, `${j} is missing`); else { const b = fs.readFileSync(at(j)), g = b.toString('latin1', 0, 4) === 'glTF' && JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12))), has = (g?.animations || []).map(a => a.name);
      if (!g) say(j, 'this is not a .glb file');
      if (b.length > 5e6) say(j, `${(b.length / 1e6).toFixed(1)} MB is too big for a phone. Make it smaller, see docs/how-it-works.md, "Living animals"`);
      if (has.length && !e.moves?.length) say(f, `"moves" must name the model's movements: ${has.join(', ')}`);
      for (const q of e.moves || []) if (!(Array.isArray(q) && q[0] && has.includes(q[1]))) say(f, `"moves" must be [[words on the button, name in the model], ...]. The model has ${has.join(', ') || 'no movements'}`); } }
    if (e.soon && !(Array.isArray(e.soon) && e.soon.length === 3 && e.soon.every(v => num(v, 0.001, 100)))) say(f, '"soon" must be [length, height, width] of the animal in metres');
    if (e.person && !(Array.isArray(e.person) && e.person.length > 1 && e.person.every(v => num(v, -100, 100)))) say(f, '"person" must be [forwards, sideways, up], in metres from the middle of the animal');
  }
  if (e.shape && !fs.existsSync(at(`site/img/${e.shape}`))) say(f, `site/img/${e.shape} is missing`);
  if (e.img && !fs.existsSync(at(`site/img/${e.img}.jpg`))) say(f, `site/img/${e.img}.jpg is missing`);
}

// every data file needs a source
const S = JSON.parse(fs.readFileSync(at('sources.json'), 'utf8'));
const made = ['data/entries.json', 'data/credits.json', 'data/subjects.json'];
const files = ['data', 'img', 'vendor'].flatMap(d => fs.readdirSync(at('site', d), { recursive: true }).map(f => path.join(d, String(f)).split(path.sep).join('/'))).filter(f => fs.statSync(at('site', f)).isFile() && !made.includes(f));
const pats = S.sources.flatMap(s => s.files).map(p => [p, new RegExp('^' + p.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$')]);
for (const f of files) if (!pats.some(([, r]) => r.test(f)) && f !== 'vendor/archivo.css') say('site/' + f, 'no source or licence is listed in sources.json');
for (const [p, r] of pats) if (!files.some(f => r.test(f))) say('sources.json', `"${p}" matches no file`);
for (const s of S.sources) for (const k of ['group', 'what', 'by', 'licence']) if (!s[k]) say('sources.json', `"${s.what || '?'}" has no ${k}`);

for (const f of fs.readdirSync(at('site/img/preview'))) if (f !== 'front.jpg' && !by.has(f.replace(/\.jpg$/, ''))) say('site/img/preview/' + f, 'there is no page with this name');
const plain = pages.filter(e => !fs.existsSync(at('site/img/preview', e.id + '.jpg')));

const without = pages.filter(e => !checked(e)).length;
if (bad.length) { console.error(bad.join('\n') + `\n\n${bad.length} problem${bad.length > 1 ? 's' : ''} found.`); process.exit(1); }
console.log(`${pages.length} pages and ${files.length} data files are fine. ${without} pages still need sources.${plain.length ? ` ${plain.length} have no preview picture yet: node tools/previews.mjs` : ''}`);
if (process.argv.includes('--missing')) console.log(pages.filter(e => !checked(e)).map(e => '  ' + e.id).join('\n'));
