// Sorts every page into a subject, and picks the related pages it ends with. The build does this each time, so nobody has to keep a list.
// docs/how-it-works.md explains it under "How pages connect".

/** The subjects, in the order the Browse box shows them. `place` marks those where what is nearby on the map is worth showing. */
export const SUBJECTS = [
  { part: 'Space', groups: [
    { id: 'planets', name: 'The Sun and its planets' }, { id: 'moons', name: 'Moons' }, { id: 'worlds', name: 'Places on other worlds', place: 1 },
    { id: 'stars', name: 'Stars and nebulae' }, { id: 'holes', name: 'Black holes' }, { id: 'galaxies', name: 'Galaxies and the universe' },
    { id: 'constellations', name: 'Constellations' }, { id: 'spacecraft', name: 'Spacecraft and rockets' }] },
  { part: 'Earth', groups: [
    { id: 'lands', name: 'Continents and countries', place: 1 }, { id: 'nature', name: 'Mountains and natural wonders', place: 1 },
    { id: 'seas', name: 'Oceans, currents and winds', place: 1 }, { id: 'landmarks', name: 'Buildings and landmarks', place: 1 }] },
  { part: 'Life', groups: [
    { id: 'animals', name: 'Living things' }, { id: 'extinct', name: 'Dinosaurs and other extinct animals' },
    { id: 'body', name: 'The human body' }, { id: 'cells', name: 'Cells, germs and molecules' }] },
  { part: 'Science and ideas', groups: [{ id: 'ideas', name: 'Science, numbers and the arts' }, { id: 'atoms', name: 'Atoms and crystals' }] },
  { part: 'People and history', groups: [
    { id: 'people', name: 'People' }, { id: 'history', name: 'History and ancient places', place: 1 },
    { id: 'ww1', name: 'World War I', place: 1 }, { id: 'ww2', name: 'World War II', place: 1 }] },
];
export const GROUPS = new Map(SUBJECTS.flatMap(s => s.groups.map(g => [g.id, g])));

/** The subject of a page: what its file says, or what its other settings show. Empty if neither does. */
export function subjectOf(e, by) {
  if (e.subject) return e.subject;
  const kind = e.kind || '', within = id => { for (let p = e, n = 0; p && n < 40; p = by.get(p.parent), n++) if (p.id === id) return true; return false; };
  if (e.battle || ['ww1', 'ww2'].includes(e.id)) return e.id === 'ww1' || e.parent === 'ww1' ? 'ww1' : 'ww2';
  if (e.dino || e.fossils || e.model === 'beast') return 'extinct';
  if (e.nation || kind === 'Continent') return 'lands';
  if (e.con) return 'constellations';
  if ('born' in e) return 'people';
  if (e.model === 'animal') return 'animals';
  if (e.model === 'build') return 'landmarks';
  if (e.on && e.on[0] !== 'earth') return 'worlds';
  if (/\bmoon$/i.test(kind) || e.orbit && by.get(e.parent)?.model === 'body') return 'moons';
  if (/black hole/i.test(kind) || within('gaia-black-holes')) return 'holes';
  if (/galax|supercluster|spiral arm/i.test(kind)) return 'galaxies';
  if (e.model === 'star' || /\b(star|stars|nebula)\b/i.test(kind)) return 'stars';
  if (e.parent === 'solar-system') return e.model === 'voyager' ? 'spacecraft' : 'planets';
  if (/spacecraft|space (station|telescope)|rocket|spaceship/i.test(kind)) return 'spacecraft';
  if (/\b(cell|molecular|molecule|protein|virus|bacterium)\b/i.test(kind)) return 'cells';
  if (within('human')) return 'body';
  if (within('elements') || kind === 'Crystal') return 'atoms';
  if (/\b(ocean|current|winds?)\b/i.test(kind)) return 'seas';
  if (/landmark/i.test(kind)) return 'landmarks';
  if (/mountain|volcano|canyon|desert|rainforest|reef|waterfall|lake|river|island/i.test(kind)) return 'nature';
  if (e.stops) return 'ideas';
  return '';
}

const plain = w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Which pages the words of each page name. app.js makes links from the same names, and from more that need its lists of countries and elements. */
function mentions(pages) {
  const names = new Map(), put = (w, e) => w.length > 2 && !names.has(w) && names.set(w, e.id);
  for (const e of pages) if (!e.noindex) for (const w of [e.name, ...(e.alias || []).filter(a => / /.test(a) && !/^black holes?$/.test(a)), ...(e.words || [])]) put(w, e);
  const re = new RegExp(`(?<![\\p{L}\\d])(${[...names.keys()].sort((a, b) => b.length - a.length).map(plain).join('|')})(?![\\p{L}\\d])`, 'gu');
  return new Map(pages.map(e => {
    const said = [e.text, ...Object.values(e.facts), ...(e.sections || []).map(s => s.text)].join('\n');
    return [e.id, new Set([...said.matchAll(re)].filter(m => !e.name.includes(m[0])).map(m => names.get(m[0])).filter(i => i !== e.id))];
  }));
}

const RAD = Math.PI / 180;
/** From 0 to 1: how close two pages of the same subject are, in time if both have dates, on the map if both have a place, and in size if not. */
function near(a, b, place) {
  if (a.battle && b.battle) return 1 / (1 + Math.abs(a.battle[0] - b.battle[0]) / 60);
  if (a.lived && b.lived) return 1 / (1 + Math.abs(a.lived[0] + a.lived[1] - b.lived[0] - b.lived[1]) / 40);
  if (place && a.on && b.on) {
    if (a.on[0] !== b.on[0]) return 0;
    const c = Math.sin(a.on[1] * RAD) * Math.sin(b.on[1] * RAD) + Math.cos(a.on[1] * RAD) * Math.cos(b.on[1] * RAD) * Math.cos((a.on[2] - b.on[2]) * RAD);
    return 1 / (1 + Math.acos(Math.max(-1, Math.min(1, c))) * 4);
  }
  return (a.parent === b.parent ? .5 : 0) + .5 / (1 + Math.abs(Math.log10(a.size / b.size)));
}

/** Gives every page its `subject`, its `chain` (the pages it is part of, for the trail above its name) and up to 8 `related` pages. */
export function connect(pages) {
  const by = new Map(pages.map(e => [e.id, e]));
  for (const e of pages) e.subject = subjectOf(e, by);
  const says = mentions(pages), named = new Map(pages.map(e => [e.id, 0]));
  for (const set of says.values()) for (const i of set) named.set(i, named.get(i) + 1);
  const sees = new Map(pages.map(e => [e.id, new Set(e.see)]));
  const many = e => /^gaia-bh/.test(e.id); // 54 pages that look much the same, found from the page about them all
  for (const e of pages) {
    const inside = new Set(pages.filter(p => p.parent === e.id).map(p => p.id)), above = new Set();
    for (let p = by.get(e.parent); p; p = by.get(p.parent)) above.add(p.id);
    const place = GROUPS.get(e.subject)?.place, own = e.see || [], small = pages.filter(p => p.parent === e.parent).length < 13; // such as what is on Mars, or goes round it
    const score = o => {
      if (o === e || o.noindex || many(o)) return 0;
      if (sees.get(e.id).has(o.id)) return 1000 - own.indexOf(o.id); // chosen by hand, in the order given
      if (inside.has(o.id) && !o.battle && !o.dino || above.has(o.id) && !['ww1', 'ww2', 'dinosaurs', 'gaia-black-holes'].includes(o.id)) return 0; // these have a list or a trail of their own
      const same = e.subject && o.subject === e.subject, rare = 1 / Math.log2(2 + named.get(o.id)); // half the site names Earth or the Sun, which says little
      const linked = (says.get(e.id).has(o.id) ? 50 * rare : 0) + (says.get(o.id).has(e.id) ? 30 / Math.log2(2 + named.get(e.id)) : 0) + (sees.get(o.id).has(e.id) ? 40 : 0);
      return linked + (same ? 15 + 15 * near(e, o, place) : 0) + (small && o.parent === e.parent ? 20 : 0) + (o.id === e.parent && linked + same ? 20 : 0);
    };
    e.related = pages.map(o => [score(o), o.id]).filter(q => q[0] > 0).sort((a, b) => b[0] - a[0] || (a[1] < b[1] ? -1 : 1)).slice(0, Math.max(8, Math.min(own.length, 12))).map(q => q[1]);
    // a place keeps the trail of where it is; anything else shows what it is about
    const parts = []; for (let p = by.get(e.parent); p; p = by.get(p.parent)) if (p.exhibit || p.id === 'dinosaurs') parts.unshift(p.id);
    if (e.exhibit || e.stops || !place && !e.sky && !e.orbit && !e.el && e.on) e.chain = parts;
  }
  return pages;
}

/** The lists in the Browse box: [part, [[subject, its name, [[page, its name], ...]], ...]]. */
export const browse = pages => SUBJECTS.map(s => [s.part, s.groups.map(g => [g.id, g.name, pages.filter(e => e.subject === g.id && !e.noindex && !/^gaia-bh/.test(e.id)).map(e => [e.id, e.name]).sort((a, b) => a[1].localeCompare(b[1], 'en'))]).filter(g => g[2].length)]);
