// Cuts the world map into squares, so that the site can load a light map of the whole Earth first and the full outlines only where someone looks.
// tables.mjs runs this. By itself: node tools/data/space/cut.mjs map.json, with a map as tables.mjs makes it
import fs from 'fs';
import path from 'path';

export const LAYERS = ['land', 'urban', 'lake', 'river', 'border'];
const LINES = new Set(['river', 'border']);
export const CELL = 10; // degrees. 360 and 180 can both be divided by it. site/world.js has the same number

/** Outlines as points in whole steps of 1/q degrees. One that crosses the date line runs on past 180. */
const unpack = (r, q, layer) => {
  r = [...r];
  for (let i = 2; i < r.length; i += 2) if (r[i] > 180 * q) r[i] -= 360 * q; else if (r[i] < -180 * q) r[i] += 360 * q;
  if (layer === 'land') { // Antarctica goes all the way round, so close it at the pole
    let n = 0, y = r[1];
    for (let i = 2; i < r.length; i += 2) { n += r[i]; y += r[i + 1]; }
    if (Math.abs(n) > 300 * q) r.push(0, -90 * q - y, -n, 0);
  }
  const P = []; let x = 0, y = 0;
  for (let i = 0; i < r.length; i += 2) P.push([x += r[i], y += r[i + 1]]);
  return P;
};
/** Fewer points, none of them further than tol from where the line was (Douglas and Peucker's method). */
const simpler = (P, tol) => {
  const keep = new Uint8Array(P.length), todo = [[0, P.length - 1]];
  keep[0] = keep[P.length - 1] = 1;
  while (todo.length) {
    const [a, b] = todo.pop(), [x, y] = P[a], dx = P[b][0] - x, dy = P[b][1] - y, l = dx * dx + dy * dy;
    let far = tol * tol, at = 0;
    for (let i = a + 1; i < b; i++) {
      const u = P[i][0] - x, v = P[i][1] - y, t = l ? Math.max(0, Math.min(1, (u * dx + v * dy) / l)) : 0, d = (u - t * dx) ** 2 + (v - t * dy) ** 2;
      if (d > far) { far = d; at = i; }
    }
    if (at) { keep[at] = 1; todo.push([a, at], [at, b]); }
  }
  return P.filter((_, i) => keep[i]);
};
/** The part of a shape on one side of a line: k is 0 for x or 1 for y, s is 1 to keep what is above v and -1 for below. */
const side = (P, k, v, s) => {
  const o = [];
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], ina = (a[k] - v) * s >= 0, inb = (b[k] - v) * s >= 0;
    if (ina) o.push(a);
    if (ina !== inb) { const t = (v - a[k]) / (b[k] - a[k]), c = [0, 0]; c[k] = v; c[1 - k] = Math.round(a[1 - k] + (b[1 - k] - a[1 - k]) * t); o.push(c); }
  }
  return o;
};
/** The pieces of a line inside a square. */
const pieces = (P, x0, y0, x1, y1) => {
  const out = []; let now = null;
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i], dx = b[0] - a[0], dy = b[1] - a[1]; let t0 = 0, t1 = 1;
    for (const [p, q] of [[-dx, a[0] - x0], [dx, x1 - a[0]], [-dy, a[1] - y0], [dy, y1 - a[1]]]) { if (!p) { if (q < 0) t1 = -1; } else if (p < 0) t0 = Math.max(t0, q / p); else t1 = Math.min(t1, q / p); }
    if (t0 >= t1) { now = null; continue; }
    const at = t => [Math.round(a[0] + dx * t), Math.round(a[1] + dy * t)];
    if (!now || t0 > 0) out.push(now = [at(t0)]);
    now.push(at(t1));
    if (t1 < 1) now = null;
  }
  return out;
};
const pack = P => { const o = []; let x = 0, y = 0; for (const [a, b] of P) { if (o.length && a === x && b === y) continue; o.push(a - x, b - y); x = a; y = b; } return o; };
const box = P => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of P) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return [x0, y0, x1, y1]; };

/** The whole map in squares: Map of "column,row" to {layer: [outline, ...]}. Coordinates are in steps of 1/q degrees. */
export const squares = (map, q, tol, least, cell = CELL) => {
  const out = new Map(), S = cell * q, W = 360 * q;
  for (const layer of LAYERS) for (const r of map[layer]) {
    let P = unpack(r, map.q, layer); const [a, b, c, d] = box(P);
    if (least[layer] && Math.hypot(c - a, d - b) < least[layer] * map.q) continue; // too small to see
    if (tol) P = simpler(P, tol * map.q);
    P = P.map(([x, y]) => [Math.round(x * q / map.q), Math.round(y * q / map.q)]);
    const [x0, y0, x1, y1] = box(P), line = LINES.has(layer);
    if (P.length < (line ? 2 : 4)) continue;
    for (let i = Math.floor(x0 / S); i * S < x1 || i * S === x0; i++) for (let j = Math.floor(y0 / S); j * S < y1 || j * S === y0; j++) {
      const X = i * S, Y = j * S, whole = X <= x0 && Y <= y0 && X + S >= x1 && Y + S >= y1;
      const L = whole ? [P] : line ? pieces(P, X, Y, X + S, Y + S) : [side(side(side(side(P, 0, X, 1), 0, X + S, -1), 1, Y, 1), 1, Y + S, -1)];
      const n = 360 / cell, col = ((i + n / 2) % n + n) % n, row = j + 90 / cell, turn = (col - n / 2 - i) * S, key = col + ',' + row;
      for (const R of L) { if (!line && R.length && (R[0][0] !== R.at(-1)[0] || R[0][1] !== R.at(-1)[1])) R.push(R[0]); const o = pack(R.map(([x, y]) => [x + turn, y])); if (o.length < (line ? 4 : 6)) continue; if (!out.has(key)) out.set(key, {}); (out.get(key)[layer] ||= []).push(o); }
    }
  }
  return out;
};

/** Writes site/data/map/world.json, the light map, and one file with the full outlines for each square that has any. */
export const write = (map, dir) => {
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const put = (name, o) => { const t = JSON.stringify(o); fs.writeFileSync(path.join(dir, name + '.json'), t); return t.length; };
  const light = squares(map, 100, .02, { land: .05, urban: .1, lake: .1 }), full = squares(map, map.q, 0, {});
  console.log('light map', put('world', { q: 100, ...Object.fromEntries(light) }), 'bytes');
  let all = 0; for (const [k, v] of full) all += put(k.replace(',', '-'), { q: map.q, [k]: v });
  console.log(full.size, 'squares', all, 'bytes');
};
if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) write(JSON.parse(fs.readFileSync(process.argv[2])), 'site/data/map');
