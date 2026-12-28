"""Makes site/data/dna/: real molecules, chromosome bands and one protein in ten living things.
Needs numpy, scipy, scikit-image, gemmi and fast-simplification. Run in an empty folder: python make.py
Protein Data Bank (CC0): 1BNA DNA, 5FLM RNA polymerase II, 5F9R Cas9, 7AHL pore, 6XTX helicase, 6TNY DNA polymerase delta.
Bands: UCSC cytoBandIdeo for GRCh38. Cytochrome c: UniProt (CC BY 4.0)."""
import base64, gzip, json, os, sys, urllib.request
import numpy as np, gemmi, fast_simplification as fs
from scipy import ndimage as nd
from skimage.measure import marching_cubes

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../site/data/dna/'); os.makedirs(OUT, exist_ok=True)
def get(url, f):
    if not os.path.exists(f): urllib.request.urlretrieve(url, f)
    return f
def read(i):
    s = gemmi.read_structure(get(f'https://files.rcsb.org/download/{i}.cif', i + '.cif')); s.setup_entities(); return s[0]

# ---------- meshes, packed the way site/body.js reads them ----------
def zz(a): a = a.astype(np.int64); return np.where(a >= 0, a * 2, -a * 2 - 1)
def var(a):
    o = bytearray()
    for v in a.tolist():
        while v > 127: o.append(v & 127 | 128); v >>= 7
        o.append(v)
    return base64.b64encode(bytes(o)).decode()
def surface(P, h, sg, tris):
    """a smooth skin around atoms"""
    lo = P.min(0) - 4 * sg; n = np.ceil((P.max(0) + 4 * sg - lo) / h).astype(int) + 1; g = np.zeros(n, np.float32)
    np.add.at(g, tuple(((P - lo) / h).round().astype(int).T), 1); g = nd.gaussian_filter(g, sg / h)
    V, F, _, _ = marching_cubes(g, .32 * np.percentile(g[g > g.max() * .02], 60)); V = V * h + lo; F = F[:, ::-1]
    k = 400 / np.ptp(V, 0).max(); W = (V * k).astype(np.float32); F = F.astype(np.int32)
    for ag in (5, 7, 9, 11):
        if len(F) < tris * 1.15: break
        W, F = fs.simplify(W, F, target_count=int(tris), agg=ag); W = np.asarray(W, np.float32); F = np.asarray(F, np.int32)
    return np.array(W, float) / k, F
def save(name, parts, scale):
    q = 1 / 4000; vs = []; ix = []; cs = []; base = 0; prev = np.zeros(3, np.int64); last = 0; T = 0
    for V, F, c in parts:
        u, first = np.unique(F.ravel(), return_index=True); order = u[np.argsort(first)]; mp = np.zeros(len(V), int); mp[order] = np.arange(len(order)); F = mp[F]
        a = np.round(V[order] / scale / q).astype(np.int64); vs.append(zz(np.diff(np.vstack([prev, a]), axis=0)).ravel()); prev = a[-1]
        f = (F + base).ravel(); ix.append(zz(np.diff(np.r_[last, f]))); last = f[-1]; base += len(a); cs.append([len(a), *c]); T += len(F)
    json.dump({'q': q, 'n': base, 't': T, 'c': cs, 'v': var(np.concatenate(vs)), 'i': var(np.concatenate(ix))}, open(OUT + name + '.json', 'w'), separators=(',', ':'))
    print(name, T, 'triangles', os.path.getsize(OUT + name + '.json') // 1024, 'KB', round(scale / 10, 2), 'nm')

# ---------- turning things ----------
unit = lambda v: np.array(v, float) / np.linalg.norm(v)
def frame(x, y):
    """a turn that puts x along +x, and y as near as it can to +y"""
    x = unit(x); y = unit(y - x * np.dot(x, y)); return np.array([x, y, np.cross(x, y)])
def screw(A, B):
    """the turn and shift that carries points A onto B"""
    a = A.mean(0); b = B.mean(0); U, _, Vt = np.linalg.svd((A - a).T @ (B - b)); D = np.diag([1, 1, np.sign(np.linalg.det(Vt.T @ U.T))]); R = Vt.T @ D @ U.T; return R, b - R @ a
def bases(c):
    """for each unit of a strand: where its backbone is, and the far end of its base"""
    o = {}
    for r in c:
        n = {a.name: np.array(a.pos.tolist()) for a in r}
        if "C1'" not in n: continue
        end = n.get('N1') if ('N9' in n) else n.get('N3')
        back = np.mean([n[k] for k in ("C4'", "C3'", "C5'", 'P') if k in n], 0)
        o[r.seqid.num] = np.array([back, end if end is not None else n["C1'"]])
    return o
def grow(S1, S2, pairs, n):
    """carry a double helix on past its last pair. pairs lists (unit of S1, unit of S2) going outwards; returns the added ones, in order"""
    A = np.vstack([np.vstack([S1[a], S2[b]]) for a, b in pairs[:-1]]); B = np.vstack([np.vstack([S1[a], S2[b]]) for a, b in pairs[1:]]); R, t = screw(A, B)
    p = S1[pairs[-1][0]]; q = S2[pairs[-1][1]]; o = []
    for _ in range(n): p = p @ R.T + t; q = q @ R.T + t; o.append((p, q))
    return o
def protein(m, skip=()):
    return {c.name: np.array([a.pos.tolist() for r in c for a in r if a.element != gemmi.Element('H')]) for c in m if c.name not in skip and any('CA' in [a.name for a in r] for r in c)}
META = {}
def pack(name, m, skip, M, o, col, tris, h=1.6, sg=2.0):
    P = {k: (v - o) @ M.T for k, v in protein(m, skip).items()}; A = np.vstack(list(P.values())); scale = np.ptp(A, 0).max()
    groups = {}
    for k, v in P.items(): groups.setdefault(col(k), []).append(v)
    tot = sum(len(np.vstack(v)) for v in groups.values()); save(name, [(*surface(np.vstack(v), h, sg, tris * len(np.vstack(v)) / tot), c) for c, v in groups.items()], scale); META[name] = {'nm': round(scale / 10, 3)}; return scale
def strand(name, key, S, M, o, scale):
    k = sorted(S); META[name].setdefault('s', {})[key] = {'from': k[0], 'p': [[round(float(x), 4) for x in ((S[i] - o) @ M.T / scale).ravel()] if i in S else None for i in range(k[0], k[-1] + 1)]}

def polymerase():
    m = read('5FLM'); N, T, P = (bases(m[c]) for c in 'NTP')
    down = grow(N, T, [(k, 40 - k) for k in range(29, 40)], 44); up = grow(N, T, [(k, 40 - k) for k in range(11, 0, -1)], 34)
    for i, (a, b) in enumerate(down): N[40 + i] = a; T[-i] = b
    for i, (a, b) in enumerate(up): N[-i] = a; T[40 + i] = b
    c = lambda i: (N[i][0] + T[40 - i][0]) / 2
    o = T[17][1]; M = frame(np.mean([c(i) for i in range(60, 71)], 0) - np.mean([c(i) for i in range(29, 40)], 0), np.mean([c(i) for i in range(-30, -19)], 0) - np.mean([c(i) for i in range(1, 12)], 0))
    s = pack('polymerase', m, 'NTP', M, o, lambda k: (150, 170, 235) if k == 'A' else (120, 205, 190) if k == 'B' else (190, 160, 225), 30000)
    for k, S in zip(('N', 'T', 'R'), (N, T, P)): strand('polymerase', k, S, M, o, s)
def scissors():
    m = read('5F9R'); R, C, D = (bases(m[c]) for c in 'ACD'); m2 = protein(m, 'ACD'); assert m2
    pam = [(i, 31 - i) for i in range(8, 0, -1)]  # target strand unit, other strand unit
    print('pam pairs', [round(float(np.linalg.norm(C[a][1] - D[b][1])), 1) for a, b in pam], 'hybrid', [round(float(np.linalg.norm(C[31 - i][1] - R[i][1])), 1) for i in range(1, 21)])
    out = grow(C, D, pam, 30); far = grow(C, R, [(31 - i, i) for i in range(12, 0, -1)], 30)
    for i, (a, b) in enumerate(out): C[-i] = a; D[31 + i] = b
    E = {}
    for i, (a, b) in enumerate(far): C[31 + i] = a; E[-i] = b
    c = lambda i: (C[i][0] + D[31 - i][0]) / 2; h = lambda i: (C[i][0] + R[31 - i][0]) / 2
    o = C[13][1]; M = frame(np.mean([c(i) for i in range(-25, -16)], 0) - np.mean([c(i) for i in range(0, 8)], 0), -(np.mean([h(i) for i in range(21, 30)], 0) - np.mean([h(i) for i in range(11, 19)], 0)))
    s = pack('scissors', m, 'ACD', M, o, lambda k: (235, 190, 120), 26000)
    for k, S in zip(('R', 'C', 'D', 'E'), (R, C, D, E)): strand('scissors', k, S, M, o, s)
def pore():
    m = read('7AHL'); P = protein(m); A = np.vstack(list(P.values())); o = A.mean(0)
    cs = np.array([v.mean(0) for v in P.values()]); ax = np.linalg.svd(cs - cs.mean(0))[2][2]; x = (A - o) @ ax; r = np.linalg.norm(A - o - np.outer(x, ax), axis=1)
    if r[x > np.percentile(x, 90)].mean() < r[x < np.percentile(x, 10)].mean(): ax = -ax   # the wide cap goes at the top
    side = unit(np.cross(ax, [1, 0, 0])); M = frame(side, ax); s = pack('pore', m, '', M, o, lambda k: (130, 175, 240) if k in 'ACEG' else (165, 200, 250), 22000, 1.2, 1.5)
    y = ((A - o) @ M.T)[:, 1]; META['pore'].update(top=round(y.max() / s, 3), foot=round(y.min() / s, 3))
def copying():
    m = read('6XTX'); P = protein(m, 'M'); ring = [P[k] for k in '234567']; cs = np.array([v.mean(0) for v in ring]); o = cs.mean(0); ax = np.linalg.svd(cs - o)[2][2]
    D = bases(m['M']); d = np.array([v[0] for v in D.values()]); o = o + ax * np.dot(d.mean(0) - o, ax); rest = np.vstack([P[k] for k in P if k not in '234567']).mean(0) - o
    # single DNA runs through the middle; the front of the ring (its N-terminal side) faces +x
    front = unit(np.mean([np.array([a.pos.tolist() for r in m[k] for a in r if a.name == 'CA' and r.seqid.num < 420]).mean(0) for k in '2467'], 0) - o); ax = ax if np.dot(ax, front) > 0 else -ax
    pack('helicase', m, 'M', frame(ax, rest), o, lambda k: (240, 170, 110) if k in '246' else (250, 200, 140) if k in '357' else (215, 140, 150), 22000, 2.0, 2.6)
    m = read('6TNY'); p, t = (bases(m[c]) for c in 'PT'); pr = [(i, 26 - i) for i in range(25, 2, -1) if 26 - i in t]; print('primer pairs', [round(float(np.linalg.norm(p[a][1] - t[b][1])), 1) for a, b in pr])
    mid = [(p[a][0] + t[b][0]) / 2 for a, b in pr]; ax = np.mean(mid[-11:], 0) - np.mean(mid[:11], 0); o = np.array(mid[0]); body = protein(m, 'PT')['A'].mean(0) - o
    pack('copier', m, 'PT', frame(ax, body), o, lambda k: (120, 200, 170) if k in 'ABCD' else (150, 160, 230), 18000, 2.0, 2.4)
def pairs():
    """one A-T pair and one G-C pair, turned flat"""
    m = read('1BNA'); A = {r.seqid.num: r for r in m['A']}; B = {r.seqid.num: r for r in m['B']}; out = {}
    for nm, i in (('AT', 6), ('GC', 4)):
        at = []; bd = []
        for k, r in enumerate((A[i], B[25 - i])):
            for a in r:
                if a.name in ('OP1', 'OP2', 'O1P', 'O2P') or a.is_hydrogen(): continue
                at.append((np.array(a.pos.tolist()), a.element.name, k, a.name))
        for x in range(len(at)):
            for y in range(x):
                if at[x][2] == at[y][2] and np.linalg.norm(at[x][0] - at[y][0]) < 1.95: bd.append([y, x])
        n = {(a[2], a[3]): j for j, a in enumerate(at)}; X = np.array([a[0] for a in at]); fl = np.array(["'" not in a[3] and a[3] != 'P' for a in at])
        h = [((0, 'N6'), (1, 'O4')), ((0, 'N1'), (1, 'N3'))] if nm == 'AT' else [((0, 'O6'), (1, 'N4')), ((0, 'N1'), (1, 'N3')), ((0, 'N2'), (1, 'O2'))]
        c1 = X[n[1, "C1'"]] - X[n[0, "C1'"]]; z = np.linalg.svd(X[fl] - X[fl].mean(0))[2][2]; y = np.cross(z, c1); w = X[n[h[0][0]]] - X[n[h[-1][0]]]; y = y if np.dot(y, w) > 0 else -y; M = frame(c1, y); X = (X - (X[n[0, "C1'"]] + X[n[1, "C1'"]]) / 2) @ M.T / 10
        out[nm] = {'a': [[*np.round(p, 4).tolist(), a[1], a[2], int(f)] for p, a, f in zip(X, at, fl)], 'b': bd, 'h': [[n[a], n[b]] for a, b in h]}; print(nm, len(at), 'atoms', A[i].name, B[25 - i].name, [round(float(np.linalg.norm(X[n[a]] - X[n[b]])), 3) for a, b in h])
    META['pairs'] = out
def bands():
    rows = [l.split('\t') for l in gzip.open(get('https://s3.amazonaws.com/igv.org.genomes/hg38/annotations/cytoBandIdeo.txt.gz', 'bands.gz'), 'rt')]; C = {}
    for c, a, b, n, s in rows:
        c = c[3:]
        if c.isdigit() or c in 'XY': C.setdefault(c, []).append((int(a) / 1e6, int(b) / 1e6, s.strip()))
    META['bands'] = [[c, round(q[-1][1], 1), round(next(b for a, b, s in q if s == 'acen'), 1), [[round(b, 1), {'gneg': 0, 'gpos25': 1, 'gpos50': 2, 'gpos75': 3, 'gpos100': 4, 'gvar': 5, 'stalk': 6, 'acen': 7}[s]] for a, b, s in q]] for c in [*map(str, range(1, 23)), 'X', 'Y'] for q in [sorted(C[c])]]
def relatives():
    """cytochrome c, lined up on the human one; the few extra units at the start of some are left out"""
    L = [('Human', 'P99999'), ('Chimpanzee', 'P99998'), ('Rhesus monkey', 'P00002'), ('Horse', 'P00004'), ('Chicken', 'P67881'), ('Snapping turtle', 'P00022'), ('Tuna', 'P81459'), ('Fruit fly', 'P84029'), ('Yeast', 'P00044'), ('Wheat', 'P00068')]; o = []
    for n, a in L:
        s = ''.join(open(get(f'https://rest.uniprot.org/uniprotkb/{a}.fasta', a + '.fa')).read().split('\n')[1:]); k = s.index('C'); s = s[max(0, k - 14):].rjust(len(s) - max(0, k - 14) + 14 - min(k, 14))
        o.append([n, s])
    for r in o: r[1] = r[1][1:]   # the first unit is cut off in the finished protein
    h = o[0][1]
    for r in o: r[1] = r[1][:len(h)].ljust(len(h)); r.append(sum(a != b for a, b in zip(r[1], h) if a != ' '))
    for r in o: print(r[1], r[0], r[2])
    META['relatives'] = o
if __name__ == '__main__':
    for f in (polymerase, scissors, pore, copying, pairs, bands, relatives): f()
    json.dump(META, open(OUT + 'dna.json', 'w'), separators=(',', ':')); print('dna.json', os.path.getsize(OUT + 'dna.json') // 1024, 'KB')
