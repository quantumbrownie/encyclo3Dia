"""Makes site/data/protein/: measured proteins for the Protein page, two molecules for the Chemical bond page, and one protein folding.
Needs numpy, scipy, scikit-image, gemmi, fast-simplification and openmm. Run in an empty folder: python make.py
Protein Data Bank (CC0): 1W7S green fluorescent protein, 1UBQ ubiquitin, 1A6M myoglobin, 1V4S and 1V4T glucokinase, 2DN1 and 2DN2 haemoglobin,
3J8Y kinesin on tubulin, 6VXX a coronavirus spike, 1IGT antibody, 5O3L tau, 1QYS Top7. Its chemical components: the 20 amino acids and caffeine.
AlphaFold Protein Structure Database (CC BY 4.0): P35557, glucokinase.
site/protein.js says how the files are used. Lengths are in nm."""
import base64, json, os, sys, urllib.request
import numpy as np, gemmi, fast_simplification as fs
from scipy import ndimage as nd
from skimage.measure import marching_cubes

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../site/data/protein/'); os.makedirs(OUT, exist_ok=True)
def get(url, f):
    if not os.path.exists(f): urllib.request.urlretrieve(url, f)
    return f
def read(i, assembly=False):
    s = gemmi.read_structure(get(f'https://files.rcsb.org/download/{i}.cif', i + '.cif')); s.setup_entities()
    if assembly: s.transform_to_assembly('1', gemmi.HowToNameCopiedChain.AddNumber)
    return s
unit = lambda v: np.array(v, float) / np.linalg.norm(v)
def frame(x, y):
    """a turn that puts x along +x, and y as near as it can to +y"""
    x = unit(x); y = unit(y - x * np.dot(x, y)); return np.array([x, y, np.cross(x, y)])
def onto(A, B):
    """the turn and shift that carries points A onto B"""
    a = A.mean(0); b = B.mean(0); U, _, Vt = np.linalg.svd((A - a).T @ (B - b)); D = np.diag([1, 1, np.sign(np.linalg.det(Vt.T @ U.T))]); R = Vt.T @ D @ U.T; return R, b - R @ a
D3 = {}
P1 = lambda r, n: np.array(r[n][0].pos.tolist()) / 10
num = lambda a, d=3: [round(float(x), d) for x in np.ravel(a)]

# ---------- ribbons: for each unit of a chain, its middle carbon, the way its oxygen points, and h (coil), e (strand) or c (loose) ----------
def kinds(s, chain):
    k = {}
    for h in s.helices:
        if h.start.chain_name == chain:
            for i in range(h.start.res_id.seqid.num, h.end.res_id.seqid.num + 1): k[i] = 'h'
    for sh in s.sheets:
        for t in sh.strands:
            if t.start.chain_name == chain:
                for i in range(t.start.res_id.seqid.num, t.end.res_id.seqid.num + 1): k[i] = 'e'
    return k
def ribbon(s, chain, k=None, only=None):
    k = k or kinds(s, chain[0]); o = []
    for r in s[0][chain].get_polymer():
        if 'CA' not in r or 'O' not in r or 'C' not in r or only and r.seqid.num not in only: continue
        o.append((r.seqid.num, P1(r, 'CA'), unit(P1(r, 'O') - P1(r, 'C')), k.get(r.seqid.num, 'c')))
    return o
def flat(R, M=np.eye(3), t=np.zeros(3), grow=1):
    return {'n': [r[0] for r in R] if any(b[0] - a[0] != 1 for a, b in zip(R, R[1:])) else R[0][0], 'p': num([M @ r[1] + t for r in R]), 'o': num([M @ r[2] for r in R], 2), 's': ''.join(r[3] for r in R)}
CA = lambda R: np.array([r[1] for r in R])
def atoms(res, M=np.eye(3), t=np.zeros(3), skip=()):
    a = [(x.name, x.element.name, M @ (np.array(x.pos.tolist()) / 10) + t) for x in res if x.element.name != 'H' and x.altloc in ('\0', 'A') and x.name not in skip]
    b = [[i, j] for j in range(len(a)) for i in range(j) if np.linalg.norm(a[i][2] - a[j][2]) < .195 + (.03 if 'S' in (a[i][1], a[j][1]) else 0) + (.03 if 'Fe' in (a[i][1], a[j][1]) or 'FE' in (a[i][1], a[j][1]) else 0)]
    return {'a': [[*num(p), e.capitalize()] for _, e, p in a], 'b': b}

def glow():
    s = read('1W7S'); R = ribbon(s, 'A'); A = CA(R); c = A.mean(0)
    # the barrel stands upright: its axis is the one its strands run along
    S = np.array([unit(A[i + 2] - A[i]) for i in range(len(R) - 2) if R[i][3] == 'e' and R[i + 2][3] == 'e']); ax = np.linalg.svd(S)[2][0]; M = frame(np.cross(ax, [0, 0, 1]), ax)
    cro = next(r for r in s[0]['A'] if r.name in ('CRO', 'GYS')); D3['gfp'] = {**flat(R, M, -M @ c), 'x': atoms(cro, M, -M @ c)}; print('gfp', len(R), np.ptp(A @ M.T, 0))
def acids():
    L = 'GLY ALA VAL LEU ILE PRO MET PHE TRP TYR SER THR CYS ASN GLN ASP GLU LYS ARG HIS'.split(); N = dict(GLY='Glycine', ALA='Alanine', VAL='Valine', LEU='Leucine', ILE='Isoleucine', PRO='Proline', MET='Methionine', PHE='Phenylalanine', TRP='Tryptophan', TYR='Tyrosine', SER='Serine', THR='Threonine', CYS='Cysteine', ASN='Asparagine', GLN='Glutamine', ASP='Aspartate', GLU='Glutamate', LYS='Lysine', ARG='Arginine', HIS='Histidine'); o = []
    for i in L:
        a, b = sdf(i); X = np.array([q[1] for q in a]); e = [q[0] for q in a]; nb = lambda k: [m for u in b for m in u if k in u and m != k]
        # the shared part: nitrogen, middle carbon, and the carbon with two oxygens
        cc = next(k for k in range(len(a)) if e[k] == 'C' and sorted(e[m] for m in nb(k)) == ['C', 'O', 'O'] and any(e[m] == 'C' and any(e[q] == 'N' for q in nb(m)) for m in nb(k)))
        ca = next(m for m in nb(cc) if e[m] == 'C'); n = next(m for m in nb(ca) if e[m] == 'N'); back = {cc, ca, n, *[m for m in nb(cc) if e[m] == 'O']}
        side = [m for m in nb(ca) if m not in back and e[m] != 'H']; up = (X[side[0]] if side else X[next(m for m in nb(ca) if e[m] == 'H')]) - X[ca]
        M = frame(X[cc] - X[n], up); X = (X - X[ca]) @ M.T; keep = [k for k in range(len(a)) if e[k] != 'H']
        # turn the side chain round so that it can be seen from the front
        o.append([N[i], [[*num(X[k]), e[k], int(k in back)] for k in keep], [[keep.index(p), keep.index(q)] for p, q in b if p in keep and q in keep]])
    D3['acids'] = o; print('acids', len(o))
def sdf(i):
    t = open(get(f'https://files.rcsb.org/ligands/download/{i}_ideal.sdf', i + '.sdf')).read().split('\n'); n, m = int(t[3][:3]), int(t[3][3:6])
    return [(l.split()[3], np.array(l.split()[:3], float) / 10) for l in t[4:4 + n]], [(int(l[:3]) - 1, int(l[3:6]) - 1) for l in t[4 + n:4 + n + m]]
def coils():
    """the coil and four strands of ubiquitin, atom by atom, with the weak bonds between them"""
    s = read('1UBQ'); C = s[0]['A']; R = {r.seqid.num: r for r in C.get_polymer()}
    def piece(ids, hb):
        n = {}; a = []
        for i in ids:
            for m in ('N', 'CA', 'C', 'O', 'CB'):
                if m in R[i]: n[i, m] = len(a); a.append([P1(R[i], m), m[0], i])
        b = [[n[i, p], n[i, q]] for i in ids for p, q in (('N', 'CA'), ('CA', 'C'), ('C', 'O'), ('CA', 'CB')) if (i, p) in n and (i, q) in n] + [[n[i, 'C'], n[i + 1, 'N']] for i in ids if i + 1 in ids]
        h = [[n[i, 'N'], n[j, 'O']] for i in ids for j in ids if hb(i, j) and np.linalg.norm(P1(R[i], 'N') - P1(R[j], 'O')) < .325]
        X = np.array([q[0] for q in a]); return X, a, b, h
    X, a, b, h = piece(range(23, 35), lambda i, j: i - j == 4); ax = np.linalg.svd(X - X.mean(0))[2][0]; M = frame(np.cross(ax, [0, 1, 0]), ax); X = (X - X.mean(0)) @ M.T
    D3['coil'] = {'a': [[*num(p), q[1]] for p, q in zip(X, a)], 'b': b, 'h': h}
    X, a, b, h = piece([*range(1, 8), *range(10, 18), *range(40, 46), *range(65, 72)], lambda i, j: abs(i - j) > 2 and not (i > 9 and j > 9 and i < 18 and j < 18)); V = np.linalg.svd(X - X.mean(0))[2]; M = frame(V[1], V[0]); X = (X - X.mean(0)) @ M.T
    n1 = 5 * 7; Y = np.array([q[0] for q in a][:n1]); ax = Y[5 * 6 + 1] - Y[1]; M2 = frame(ax, Y[4] - Y[1]); Y = (Y - Y[1:n1:5].mean(0)) @ M2.T; D3['strand'] = num(Y)
    D3['sheet'] = {'a': [[*num(p), q[1]] for p, q in zip(X, a)], 'b': b, 'h': h}; print('coil', len(D3['coil']['h']), 'sheet', len(D3['sheet']['h']), 'weak bonds')
OILY = 'ALA VAL LEU ILE MET PHE TRP PRO CYS GLY TYR'.split()
def inside():
    s = read('1A6M'); C = s[0]['A']; X = []; k = []
    for r in C:
        if r.name in ('HOH', 'SO4', 'OXY'): continue
        for a in r:
            if a.element.name == 'H' or a.altloc not in ('\0', 'A'): continue
            # 0 loves water, 1 oily, 2 the haem, 3 its iron. The chain itself counts with its unit
            X.append(np.array(a.pos.tolist()) / 10); k.append((3 if a.element.name.upper() == 'FE' else 2) if r.name == 'HEM' else 1 if r.name in OILY else 0)
    X = np.array(X); c = X.mean(0); h = X[[i for i, q in enumerate(k) if q > 1]]; n = np.linalg.svd(h - h.mean(0))[2]; M = np.array([n[0], n[1], n[2]]); M[2] *= np.sign(np.linalg.det(M)); X = (X - c) @ M.T
    D3['inside'] = {'p': num(X, 2), 'k': ''.join(map(str, k))}; print('myoglobin', len(X), 'atoms; share of oily atoms within 0.8 nm of the middle and beyond 1.5:', np.mean([q == 1 for q, x in zip(k, X) if np.linalg.norm(x) < .8]), np.mean([q == 1 for q, x in zip(k, X) if np.linalg.norm(x) > 1.5]))
def grip():
    a, b = read('1V4S'), read('1V4T'); ka = kinds(a, 'A'); A = {r[0]: r for r in ribbon(a, 'A')}; B = {r[0]: r for r in ribbon(b, 'A')}; ids = sorted(set(A) & set(B)); A = [A[i] for i in ids]; B = [B[i] for i in ids]
    big = [i for i, n in enumerate(ids) if 75 <= n <= 201 or n < 60]  # both shapes lie on the part that moves least within itself
    best = None
    for lo, hi in ((205, 440), (70, 200)):
        m = [i for i, n in enumerate(ids) if lo <= n <= hi]; R, t = onto(CA(B)[m], CA(A)[m]); e = np.linalg.norm(CA(B)[m] @ R.T + t - CA(A)[m], axis=1); print('  part', lo, hi, 'median difference', round(float(np.median(e)), 3))
        if best is None or np.median(e) < best[0]: best = (np.median(e), R, t)
    _, R, t = best; g = next(r for r in a[0]['A'] if r.name == 'GLC'); G = np.array([q.pos.tolist() for q in g]).mean(0) / 10; X = CA(A); Y = CA(B) @ R.T + t; c = np.vstack([X, Y]).mean(0)
    move = (Y - X)[np.argsort(-np.linalg.norm(Y - X, axis=1))[:60]].mean(0); V = np.linalg.svd(np.vstack([X, Y]) - c)[2]; M = frame(V[0], move if abs(np.dot(unit(move), V[0])) < .8 else V[1])
    D3['shut'] = {**flat(A, M, -M @ c), 'x': atoms(g, M, -M @ c)}; op = flat(B, M @ R, M @ (t - c)); D3['open'] = {'p': op['p'], 'o': op['o'], 's': ''.join(ka.get(i, 'c') for i in ids)}
    print('glucokinase', len(ids), 'units; furthest moved', round(float(np.linalg.norm(X - Y, axis=1).max()), 2), 'nm')
    # what AlphaFold made of the same protein, from its sequence alone
    f = gemmi.read_structure(get('https://alphafold.ebi.ac.uk/files/AF-P35557-F1-model_v6.cif', 'AF6.cif')); f.setup_entities(); P = ribbon(f, 'A', ka); sure = [r['CA'][0].b_iso for r in f[0]['A'].get_polymer()]; at = {r[0]: r for r in P}; T = ribbon(a, 'A'); R, t = onto(np.array([at[r[0]][1] for r in T]), CA(T))
    for _ in range(4):
        e = np.linalg.norm(np.array([at[r[0]][1] for r in T]) @ R.T + t - CA(T), axis=1); g = e < max(.2, np.percentile(e, 70)); R, t = onto(np.array([at[r[0]][1] for r in T])[g], CA(T)[g])
    e = np.linalg.norm(np.array([at[r[0]][1] for r in T]) @ R.T + t - CA(T), axis=1); print('AlphaFold beside 1V4S: median', round(float(np.median(e)), 3), 'nm, 90% within', round(float(np.percentile(e, 90)), 3))
    D3['guess'] = {**flat(P, M @ R, M @ (t - c)), 'sure': [round(x) for x in sure], 'off': round(float(np.median(e)), 3)}; D3['real'] = flat(T, M, -M @ c)
def breath():
    ox = read('2DN1', True); de = read('2DN2'); O = [c.name for c in ox[0] if len(c.get_polymer()) > 100]; print('oxy chains', O, 'deoxy', [c.name for c in de[0]])
    ca = lambda s, c: {r.seqid.num: P1(r, 'CA') for r in s[0][c].get_polymer() if 'CA' in r}
    # which copy is which: try each way of pairing them up, and keep the closest. The two shapes are laid on one pair of chains, so the other pair is seen to turn
    import itertools
    al = [c for c in O if len(ox[0][c].get_polymer()) < 143]; be = [c for c in O if c not in al]; best = None
    for p in itertools.permutations(al):
        for q in itertools.permutations(be):
            ch = [p[0], q[0], p[1], q[1]]; X = []; Y = []
            for d, c in zip('ABCD', ch):
                x, y = ca(de, d), ca(ox, c)
                for i in sorted(set(x) & set(y)): X.append(x[i]); Y.append(y[i])
            X = np.array(X); Y = np.array(Y); R, t = onto(Y, X); e = np.sqrt((np.linalg.norm(Y @ R.T + t - X, axis=1) ** 2).mean())
            if best is None or e < best[0]: best = (e, ch, X, Y)
    e, ch, X, Y = best; n = sum(len(set(ca(de, d)) & set(ca(ox, c))) for d, c in zip('AB', ch[:2])); R, t = onto(Y[:n], X[:n]); R2, t2 = onto(Y[n:] @ R.T + t, X[n:]); print('haemoglobin', ch, 'overall', round(float(e), 3), 'nm; the second pair turns', round(float(np.degrees(np.arccos((np.trace(R2) - 1) / 2))), 1), 'degrees')
    c = X.mean(0); axis = np.array([X[:n].mean(0) - c, X[n:].mean(0) - c]); V = np.linalg.svd(X - c)[2]; M = frame(axis[0], V[2]); D3['blood'] = []
    for d, k in zip('ABCD', ch):
        kd = kinds(de, d); A = {r[0]: r for r in ribbon(de, d, kd)}; B = {r[0]: r for r in ribbon(ox, k, kd)}; ids = sorted(set(A) & set(B)); a = flat([A[i] for i in ids], M, -M @ c); b = flat([B[i] for i in ids], M @ R, M @ (t - c)); hm = [next(r for r in s[0][q] if r.name == 'HEM') for s, q in ((de, d), (ox, k))]
        # the haem in both shapes, with its atoms in the same order, and the oxygen
        h0 = {x.name: x for x in hm[0]}; h1 = {x.name: x for x in hm[1]}; keep = [m for m in h0 if m in h1 and h0[m].element.name != 'H']; p0 = np.array([h0[m].pos.tolist() for m in keep]) / 10; p1 = np.array([h1[m].pos.tolist() for m in keep]) / 10
        bd = [[i, j] for j in range(len(keep)) for i in range(j) if np.linalg.norm(p0[i] - p0[j]) < (.225 if 'FE' in (keep[i], keep[j]) else .17)]; oxy = [x for r in ox[0][k] if r.name == 'OXY' for x in r]
        D3['blood'].append({'a': a, 'b': {'p': b['p'], 'o': b['o']}, 'h': {'e': [h0[m].element.name.capitalize() for m in keep], 'p': num((p0 - c) @ M.T), 'q': num((p1 @ R.T + t - c) @ M.T), 'b': bd}, 'ox': num([M @ (R @ (np.array(x.pos.tolist()) / 10) + t - c) for x in oxy[:2]])})
def plaque():
    """one layer of the tangles in Alzheimer's disease, and the turn and rise to the next"""
    s = read('5O3L'); C = {c.name: np.array([P1(r, 'CA') for r in c.get_polymer()]) for c in s[0]}; n = list(C); mid = lambda c: C[c].mean(0); ax = None
    L = sorted(n, key=lambda c: mid(c)[2]); pairs = {c: min((d for d in n if d != c), key=lambda d: np.linalg.norm(C[c] - C[d], axis=1).mean()) for c in n}
    a = L[len(L) // 2]; b = min((d for d in n if mid(d)[2] > mid(a)[2] + .2), key=lambda d: np.linalg.norm(C[a] - C[d], axis=1).mean()); R, t = onto(C[a], C[b]); w, v = np.linalg.eig(R); ax = np.real(v[:, np.argmin(abs(w - 1))]); ax *= np.sign(ax[2]); rise = float(np.dot(t, ax)); turn = float(np.degrees(np.arctan2(np.dot(np.cross(R[:, 0], [1, 0, 0]) * -1, ax), R[0, 0])))
    o = np.linalg.lstsq(np.eye(3) - R + np.outer(ax, ax), t - ax * rise, rcond=None)[0]; other = min((d for d in n if np.linalg.norm(C[a] - C[d], axis=1).mean() > 1.5), key=lambda d: abs(np.dot(mid(d) - mid(a), ax)))
    M = frame([1, 0, 0] - ax * ax[0], np.cross(ax, [1, 0, 0])); base = M @ (o + ax * np.dot(mid(a) - o, ax)); D3['tangle'] = {'rise': round(rise, 4), 'turn': round(turn, 3), 'c': []}
    for c in (a, other): D3['tangle']['c'].append(flat(ribbon(s, c), M, -base))
    print('tau', a, b, other, 'rise', rise, 'turn', turn, 'size', np.ptp(np.vstack([C[a], C[other]]) @ M.T, 0))
def new():
    s = read('1QYS'); R = ribbon(s, 'A'); A = CA(R); V = np.linalg.svd(A - A.mean(0))[2]; M = frame(V[0], V[1]); D3['top7'] = flat(R, M, -M @ A.mean(0)); print('top7', len(R))

# ---------- a protein folding. Each unit is one ball, drawn to the ones it touches in the finished shape and to no others (a Go model) ----------
def folding():
    import openmm as mm, openmm.unit as u
    s = read('1UBQ'); X = np.array([P1(r, 'CA') for r in s[0]['A'].get_polymer()]); n = len(X); H = {r.seqid.num: np.array([a.pos.tolist() for a in r if a.element.name != 'H']) / 10 for r in s[0]['A'].get_polymer()}
    con = [(i, j) for i in range(n) for j in range(i + 4, n) if np.linalg.norm(H[i + 1][:, None] - H[j + 1][None], axis=2).min() < .45]; print('ubiquitin', n, 'units,', len(con), 'contacts')
    S = mm.System(); [S.addParticle(100) for _ in range(n)]; b = mm.HarmonicBondForce(); [b.addBond(i, i + 1, float(np.linalg.norm(X[i] - X[i + 1])), 20000) for i in range(n - 1)]
    a = mm.HarmonicAngleForce(); an = lambda p, q, r: float(np.arccos(np.dot(unit(p - q), unit(r - q)))); [a.addAngle(i, i + 1, i + 2, an(X[i], X[i + 1], X[i + 2]), 40) for i in range(n - 2)]
    def dih(p): b0, b1, b2 = p[0] - p[1], p[2] - p[1], p[3] - p[2]; b1 = unit(b1); v = b0 - np.dot(b0, b1) * b1; w = b2 - np.dot(b2, b1) * b1; return float(np.arctan2(np.dot(np.cross(b1, v), w), np.dot(v, w)))
    d = mm.PeriodicTorsionForce()
    for i in range(n - 3): p = dih(X[i:i + 4]); d.addTorsion(i, i + 1, i + 2, i + 3, 1, p + np.pi, 1.0); d.addTorsion(i, i + 1, i + 2, i + 3, 3, 3 * p + np.pi, .5)
    c = mm.CustomBondForce('e*(5*(r0/r)^12-6*(r0/r)^10)'); c.addPerBondParameter('r0'); c.addGlobalParameter('e', 1.0); [c.addBond(i, j, [float(np.linalg.norm(X[i] - X[j]))]) for i, j in con]
    r = mm.CustomNonbondedForce('(0.4/r)^12'); r.setNonbondedMethod(r.CutoffNonPeriodic); r.setCutoffDistance(.9); [r.addParticle([]) for _ in range(n)]; [r.addExclusion(i, j) for i in range(n) for j in range(i + 1, min(n, i + 4))]; [r.addExclusion(i, j) for i, j in con]
    for f in (b, a, d, c, r): S.addForce(f)
    r0 = np.array([np.linalg.norm(X[i] - X[j]) for i, j in con]); I, J = np.array(con).T; Q = lambda P: float((np.linalg.norm(P[I] - P[J], axis=1) < 1.2 * r0).mean())
    best = None; T = float(os.environ.get('T', 85))
    for seed in range(1, 40):
        g = mm.LangevinMiddleIntegrator(T, 1, .01); g.setRandomNumberSeed(seed); cx = mm.Context(S, g, mm.Platform.getPlatformByName('Reference')); cx.setPositions(X); cx.setVelocitiesToTemperature(300, seed); g.setTemperature(300); g.step(15000); g.setTemperature(T); F = []; q = 0; after = 0
        for k in range(1600):
            g.step(250); P = np.array(cx.getState(getPositions=True).getPositions(asNumpy=True).value_in_unit(u.nanometer)); F.append(P); q = Q(P); after = after + 1 if q > .9 else 0
            if after > 25: break
        Z = [Q(P) for P in F]; go = next((i for i in range(len(Z) - 1, -1, -1) if Z[i] < .3), 0); print('  seed', seed, 'frames', len(F), 'start', round(Z[0], 2), 'end', round(Z[-1], 2), 'last loose at', go)
        if after > 25 and 40 < len(F) < 900 and Z[0] < .25: best = F; break
    F = best; Fk = [F[0]]
    # keep pictures that are about equally different from each other, so that nothing drags or jumps, then lay each on the one before
    m = 150; dist = [0]
    for p, q in zip(F, F[1:]): R, t = onto(q, p); dist.append(dist[-1] + float(np.sqrt((np.linalg.norm(q @ R.T + t - p, axis=1) ** 2).mean())) + .02)
    at = np.interp(np.linspace(0, dist[-1], m), dist, range(len(F))); G = [F[int(x)] * (1 - x % 1) + F[min(len(F) - 1, int(x) + 1)] * (x % 1) for x in at]
    R0 = onto(G[-1], X); V = np.linalg.svd(X - X.mean(0))[2]; M = frame(V[0], V[1]); out = [None] * m; out[-1] = (G[-1] @ R0[0].T + R0[1] - X.mean(0)) @ M.T
    for i in range(m - 2, -1, -1): R, t = onto(G[i], out[i + 1]); out[i] = G[i] @ R.T + t; out[i] -= out[i].mean(0) * 1.0
    out = np.array(out); sc = float(np.abs(out).max()); raw = np.round(out / sc * 32767).astype('<i2')
    D3['fold'] = {'m': m, 'n': n, 'k': round(sc, 4), 'p': base64.b64encode(raw.tobytes()).decode(), 'q': [round(Q(P), 2) for P in G], 's': flat(ribbon(s, 'A'))['s'], 'c': [[int(i), int(j)] for i, j in con if j - i > 5][::2]}; print('folding', m, 'pictures, reach', sc, 'nm')

# ---------- skins, packed the way site/body.js reads them ----------
def zz(a): a = a.astype(np.int64); return np.where(a >= 0, a * 2, -a * 2 - 1)
def var(a):
    o = bytearray()
    for v in a.tolist():
        while v > 127: o.append(v & 127 | 128); v >>= 7
        o.append(v)
    return base64.b64encode(bytes(o)).decode()
def surface(P, h, sg, tris):
    lo = P.min(0) - 4 * sg; n = np.ceil((P.max(0) + 4 * sg - lo) / h).astype(int) + 1; g = np.zeros(n, np.float32); np.add.at(g, tuple(((P - lo) / h).round().astype(int).T), 1); g = nd.gaussian_filter(g, sg / h)
    V, F, _, _ = marching_cubes(g, .32 * np.percentile(g[g > g.max() * .02], 60)); V = V * h + lo; return thin(V, F[:, ::-1], tris)
def thin(V, F, tris):
    k = 400 / np.ptp(V, 0).max(); W = (V * k).astype(np.float32); F = F.astype(np.int32)
    for ag in (5, 7, 9, 11):
        if len(F) < tris * 1.15: break
        W, F = fs.simplify(W, F, target_count=int(tris), agg=ag); W = np.asarray(W, np.float32); F = np.asarray(F, np.int32)
    return np.array(W, float) / k, F
def save(name, parts, scale):
    q = 1 / 4000; vs = []; ix = []; cs = []; base = 0; prev = np.zeros(3, np.int64); last = 0; T = 0
    for V, F, c in parts:
        u, first = np.unique(F.ravel(), return_index=True); order = u[np.argsort(first)]; mp = np.zeros(len(V), int); mp[order] = np.arange(len(order)); F = mp[F]
        a = np.round(V[order] / scale / q).astype(np.int64); vs.append(zz(np.diff(np.vstack([prev, a]), axis=0)).ravel()); prev = a[-1]; f = (F + base).ravel(); ix.append(zz(np.diff(np.r_[last, f]))); last = f[-1]; base += len(a); cs.append([len(a), *c]); T += len(F)
    json.dump({'q': q, 'n': base, 't': T, 'c': cs, 'v': var(np.concatenate(vs)), 'i': var(np.concatenate(ix))}, open(OUT + name + '.json', 'w'), separators=(',', ':')); print(name, T, 'triangles', os.path.getsize(OUT + name + '.json') // 1024, 'KB, 1 unit is', scale, 'nm')
heavy = lambda c: np.array([a.pos.tolist() for r in c.get_polymer() for a in r if a.element.name != 'H']) / 10
def skins():
    # tubulin: 8 nm of one of the 13 threads of a microtubule, upright (+y is the plus end), with z pointing outwards, and kinesin's foot where it grips it, in the same frame
    s = read('3J8Y'); A, B, K = (heavy(s[0][c]) for c in 'ABK'); c = (A.mean(0) + B.mean(0)) / 2; y = unit(B.mean(0) - A.mean(0)); z = K.mean(0) - c; z = unit(z - y * np.dot(z, y)); M = np.array([np.cross(y, z), y, z]); print('kinesin sits', np.round(M @ (K.mean(0) - c), 2), 'nm from the middle of the tubulin; its last unit is at', np.round(M @ (P1([r for r in s[0]['K'].get_polymer()][-1], 'CA') - c), 2))
    save('tubulin', [(*surface((A - c) @ M.T, .14, .2, 1100), (96, 140, 200)), (*surface((B - c) @ M.T, .14, .2, 1100), (150, 188, 232))], 10)
    save('kinesin', [(*surface((K - c) @ M.T, .12, .17, 3600), (240, 150, 90))], 10)
    # a coronavirus spike, upright, with the tips that grip our cells in another colour
    s = read('6VXX'); C = [np.array([a.pos.tolist() for r in s[0][q].get_polymer() for a in r]) / 10 for q in 'ABC']; T = [np.array([a.pos.tolist() for r in s[0][q].get_polymer() if 319 <= r.seqid.num <= 541 for a in r]) / 10 for q in 'ABC']; R = [np.array([a.pos.tolist() for r in s[0][q].get_polymer() if not 319 <= r.seqid.num <= 541 for a in r]) / 10 for q in 'ABC']
    c = np.vstack(C).mean(0); y = np.cross(C[1].mean(0) - C[0].mean(0), C[2].mean(0) - C[0].mean(0)); y *= np.sign(np.dot(np.vstack(T).mean(0) - c, y)); M = frame([1, .1, .2] - unit(y) * np.dot([1, .1, .2], unit(y)), y); yy = (np.vstack(C) - c) @ M.T; print('spike from', np.round(yy.min(0), 1), 'to', np.round(yy.max(0), 1), 'tips', [np.round(M @ (t.mean(0) - c), 1).tolist() for t in T])
    save('spike', [(*surface((np.vstack(R) - c) @ M.T, .2, .26, 5200), (205, 92, 92)), (*surface((np.vstack(T) - c) @ M.T, .2, .26, 1800), (255, 176, 130))], 15)
    # an antibody, stem down
    s = read('1IGT'); H = {c: heavy(s[0][c]) for c in 'ABCD'}; fc = lambda c: np.array([P1(r, 'CA') for r in s[0][c].get_polymer() if r.seqid.num > 245]); fab = lambda c: np.array([P1(r, 'CA') for r in s[0][c].get_polymer() if r.seqid.num < 215]); st = np.vstack([fc('B'), fc('D')]).mean(0); a1 = np.vstack([fab('A'), fab('B')]).mean(0); a2 = np.vstack([fab('C'), fab('D')]).mean(0)
    x = a2 - a1; y = (a1 + a2) / 2 - st; M = frame(x, y); c = (a1 + a2 + st) / 3; tips = [M @ (np.vstack([np.array([P1(r, 'CA') for r in s[0][q].get_polymer() if r.seqid.num < 110]) for q in k]).mean(0) - c) for k in ('AB', 'CD')]; print('antibody tips', np.round(tips, 2))
    save('antibody', [(*surface((H[k] - c) @ M.T, .16, .2, t), col) for k, t, col in (('A', 2200, (255, 208, 110)), ('B', 4400, (96, 176, 240)), ('C', 2200, (255, 208, 110)), ('D', 4400, (96, 176, 240)))], 15)
    # caffeine's cloud of electrons: each atom's own cloud, added up, drawn where it is 0.02 electrons to a cubic bohr
    a, b = sdf('CFF'); X = np.array([q[1] for q in a]); V = np.linalg.svd(X - X.mean(0))[2]; M = frame(V[0], V[1]); X = (X - X.mean(0)) @ M.T; D3['caffeine'] = {'a': [[*num(p), q[0]] for p, q in zip(X, a)], 'b': [list(q) for q in b], 'd': [int(t) for t in doubles('CFF')]}
    h = .012; lo = X.min(0) - .3; n = np.ceil((X.max(0) + .3 - lo) / h).astype(int); G = np.stack(np.meshgrid(*[lo[i] + h * np.arange(n[i]) for i in range(3)], indexing='ij'), -1); rho = np.zeros(n)
    for p, q in zip(X, a):
        N, z = {'H': (1, 2.2), 'C': (4, 3.0), 'N': (5, 3.4), 'O': (6, 3.9)}[q[0]]; r = np.linalg.norm(G - p, axis=-1) / .0529; z = z * .62 if q[0] != 'H' else 2.3; rho += N * z ** 3 / 8 / np.pi * np.exp(-z * r)
    V, F, _, _ = marching_cubes(rho, .012); V = V * h + lo; V, F = thin(V, F[:, ::-1], 7000); near = np.argmin(np.linalg.norm(V[:, None] - X[None], axis=2), axis=1); save('caffeine', [(V, F, (120, 190, 255))], 1)
def doubles(i):
    t = open(i + '.sdf').read().split('\n'); n, m = int(t[3][:3]), int(t[3][3:6]); return [l[6:9] for l in t[4 + n:4 + n + m]]
if __name__ == '__main__':
    if sys.argv[1:]: D3.update(json.load(open(OUT + 'protein.json')) if os.path.exists(OUT + 'protein.json') else {})
    for f in (glow, acids, coils, inside, grip, breath, plaque, new, folding, skins):
        if not sys.argv[1:] or f.__name__ in sys.argv: f()
    json.dump(D3, open(OUT + 'protein.json', 'w'), separators=(',', ':')); print('protein.json', os.path.getsize(OUT + 'protein.json') // 1024, 'KB', {k: len(json.dumps(v)) // 1024 for k, v in D3.items()})
