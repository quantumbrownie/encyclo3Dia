"""Cuts the Smithsonian's scan of Discovery into parts that can move, for the Space Shuttle page.

The scan is one surface, as the orbiter stands in the museum: wheels down and cargo doors shut. This script levels it and cuts out
  body    everything that never moves
  gear    the wheels, their open doors and the wells they fold into
  shut    pieces of clean belly laid over the wells, for when the wheels are up
  left, right   the two cargo doors
  liningL, liningR   the inside faces of the two doors, a little further in
In the file it writes, x points to the nose, y up and z to the right wing, in metres. y = 0 is the middle of the cargo bay, and
x = 0 is station 976.5 in NASA's drawings, which count inches from in front of the nose.

  curl -O https://smithsonian-open-access.s3.amazonaws.com/3d/d8c636ce-4ebc-11ea-b77f-2e728ce88125/resources/Orbiter_Space_Shuttle_OV-103_Discovery-150k-4096.glb
  python3 tools/data/shuttle/make.py Orbiter_Space_Shuttle_OV-103_Discovery-150k-4096.glb parts.glb
  npx @gltf-transform/cli optimize parts.glb site/data/shuttle/discovery.glb --compress meshopt --texture-compress webp --texture-size 2048 \\
      --flatten false --join false --palette false --simplify-ratio 0.35 --simplify-error 0.0003 --simplify-lock-border true
Needs numpy.
"""
import json, struct, sys
import numpy as np

raw = open(sys.argv[1], 'rb').read()
n = struct.unpack('<I', raw[12:16])[0]
doc, data = json.loads(raw[20:20 + n]), raw[28 + n:]

def read(i, kind, k):
    a = doc['accessors'][i]
    v = doc['bufferViews'][a['bufferView']]
    return np.frombuffer(data, kind, a['count'] * k, v.get('byteOffset', 0)).reshape(-1, k)

at = doc['meshes'][0]['primitives'][0]
P, N, U = (read(at['attributes'][k], '<f4', d).astype(float) for k, d in (('POSITION', 3), ('NORMAL', 3), ('TEXCOORD_0', 2)))
faces = read(at['indices'], '<u4', 1).reshape(-1, 3)

# Level it, so that the top of the cargo bay runs straight, and turn it to face along x
tri = P[faces]
cross = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
up = cross[:, 1] / (np.linalg.norm(cross, axis=1) + 1e-12)
c = tri.mean(1)
top = (abs(c[:, 0]) < .25) & (c[:, 2] > -7.5) & (c[:, 2] < 9) & (up > .9) & (c[:, 1] > 1)
lean = -np.arctan(np.polyfit(c[top, 2], c[top, 1], 1)[0])
AXIS = -1.76  # the middle of the cargo bay, below the point the scan was centred on

def level(q, shift=0.):
    y, z = q[:, 1] * np.cos(lean) + q[:, 2] * np.sin(lean), q[:, 2] * np.cos(lean) - q[:, 1] * np.sin(lean)
    return np.c_[z, y - shift, -q[:, 0]]

V = np.hstack([level(P, AXIS), level(N), U])[faces]  # triangles, corners, (x y z, normal, u v)

def split(T, axis, value):
    """Cut triangles along a plane. Gives the part above it and the part below."""
    s = T[:, :, axis] - value
    k = (s > 0).sum(1)
    hi, lo = [T[k == 3]], [T[k == 0]]
    for count, one, two in ((1, hi, lo), (2, lo, hi)):
        t, d = T[k == count], s[k == count]
        if not len(t): continue
        lone = np.argmax((d > 0) == (count == 1), axis=1)  # the corner that is alone on its side
        i = np.arange(len(t))
        a, b, e = (t[i, (lone + j) % 3] for j in range(3))
        da, db, de = (d[i, (lone + j) % 3] for j in range(3))
        ab, ae = a + (b - a) * (da / (da - db))[:, None], a + (e - a) * (da / (da - de))[:, None]
        one.append(np.stack([a, ab, ae], 1))
        two += [np.stack([ab, b, e], 1), np.stack([ab, e, ae], 1)]
    return np.concatenate(hi), np.concatenate(lo)

def box(T, *limits):
    """The part inside a box, and the rest. limits: (axis, low, high), ..."""
    rest = []
    for axis, low, high in limits:
        T, out = split(T, axis, low); rest.append(out)
        out, T = split(T, axis, high); rest.append(out)
    return T, np.concatenate(rest)

def centre(T): return T[:, :, :3].mean(1)
def facing(T):
    q = np.cross(T[:, 1, :3] - T[:, 0, :3], T[:, 2, :3] - T[:, 0, :3])
    return q / (np.linalg.norm(q, axis=1)[:, None] + 1e-12)

def terms(x, z, nx, nz): return np.stack([x ** i * z ** j for i in range(nx + 1) for j in range(nz + 1)], 1)

def dots(T, count=40000):
    """Points spread evenly over the parts that face down, as if painted on."""
    q = np.cross(T[:, 1, :3] - T[:, 0, :3], T[:, 2, :3] - T[:, 0, :3])
    area = np.linalg.norm(q, axis=1)
    T, area = T[(q[:, 1] < -.35 * area) & (area > 0)], area[(q[:, 1] < -.35 * area) & (area > 0)]
    rng = np.random.default_rng(1)
    w = rng.dirichlet((1, 1, 1), count)
    return (T[rng.choice(len(T), count, p=area / area.sum()), :, :3] * w[:, :, None]).sum(1)

class Belly:
    """A smooth curve through the belly around a place, that leaves out whatever hangs below it or stands up inside."""
    def __init__(self, T, x0, x1, z0, z1, nx=3, nz=2):
        part, _ = box(T, (0, x0, x1), (2, z0, z1))
        q = dots(part[centre(part)[:, 1] < -2])
        self.m, self.n = ((x0 + x1) / 2, (z0 + z1) / 2), (nx, nz)
        for _ in range(12):
            self.k = np.linalg.lstsq(terms(q[:, 0] - self.m[0], q[:, 2] - self.m[1], *self.n), q[:, 1], rcond=None)[0]
            off = abs(self(q[:, 0], q[:, 2]) - q[:, 1])
            q = q[off < max(.03, 2.2 * off.std())]
        self.dots = q
    def __call__(self, x, z): return terms(np.ravel(x) - self.m[0], np.ravel(z) - self.m[1], *self.n) @ self.k

def blanket(q):
    """A smooth surface through points, exact at the points: a thin plate bent as little as possible."""
    q = q[np.random.default_rng(1).permutation(len(q))[:500]]
    m, s = q[:, [0, 2]].mean(0), 2.
    X = (q[:, [0, 2]] - m) / s
    bend = lambda A, B: (lambda r: r * np.log(r + 1e-12) / 2)(((A[:, None] - B[None]) ** 2).sum(2))
    line = lambda A: np.c_[np.ones(len(A)), A]
    K = np.zeros((len(X) + 3,) * 2)
    K[:-3, :-3] = bend(X, X) + np.eye(len(X)) * 1e-3
    K[:-3, -3:], K[-3:, :-3] = line(X), line(X).T
    k = np.linalg.solve(K, np.r_[q[:, 1], 0, 0, 0])
    def at(x, z):
        A = (np.c_[np.ravel(x), np.ravel(z)] - m) / s
        return bend(A, X) @ k[:-3] + line(A) @ k[-3:]
    return at

def pieces(T, least, low):
    """Leave out loose scraps inside: parts joined to nothing else, smaller than so many triangles, that start above a height."""
    _, i = np.unique(np.round(T[:, :, :3].reshape(-1, 3), 3), axis=0, return_inverse=True)
    i = i.reshape(-1, 3); label = np.arange(i.max() + 1)
    while True:
        m = label[i].min(1); new = label.copy()
        for j in range(3): np.minimum.at(new, i[:, j], m)
        new = new[new]
        if (new == label).all(): break
        label = new
    who = label[i[:, 0]]
    keep = np.ones(len(T), bool)
    for w, count in zip(*np.unique(who, return_counts=True)):
        if count < least and low(T[who == w]): keep &= who != w
    return T[keep]

body, gear, shut = V, [], []
# each opening: where it is, how deep it goes, and where to borrow clean belly from
for name, (x0, x1, z0, z1), deep, (dx, dz), order in (
    ('nose wheel', (14.5, 17.8, -1.06, 1.06), 1.7, (-3.7, 0), (4, 4)),
    ('right wheels', (-6.0, -1.35, 2.42, 4.9), 1.3, (0, -3.66), (3, 2)),
    ('left wheels', (-6.0, -1.35, -4.9, -2.42), 1.3, (0, 3.66), (3, 2)),
    ('tank pipes', (-10.1, -8.2, -2.95, 2.95), .5, (2, 0), (3, 2))):
    part, rest = box(body, (0, x0, x1), (2, z0, z1))
    r = .3  # the belly just outside the opening
    low = Belly(rest, x0 - r, x1 + r, z0 - r, z1 + r, *order)
    h = blanket(low.dots)
    q = centre(part)
    y = q[:, 1] - np.concatenate([h(w[:, 0], w[:, 2]) for w in np.array_split(q, 60)])
    mine = (y < deep) | (y < 2.4) & (abs(q[:, 2]) < 2.66) & (abs(x0) < 11)
    # the skin on top of the wing and the nose stays, even where it is close to the belly
    mine &= ~((facing(part)[:, 1] > .2) & (y > (.7 if x0 > 0 else .25)) & ((abs(q[:, 2]) > 2.6) | (x0 > 0)))
    if x0 > 0:  # the nose is narrow: keep its sides, and take only what hangs down beyond the edge of the doors
        mine &= ~((facing(part)[:, 2] * np.sign(q[:, 2]) > .3) & (y > .1)) & ((abs(q[:, 2]) < .86) | (y < -.05))
    gear.append(part[mine])
    body = np.concatenate([rest, part[~mine]])
    if x0 > 0: z0, z1 = -.87, .87
    donor, _ = box(V, (0, x0 + dx, x1 + dx), (2, z0 + dz, z1 + dz))
    q, f = centre(donor), facing(donor)
    donor = donor[(f[:, 1] < -.4) & (q[:, 1] < -2.1)].copy()
    g = Belly(V, x0 + dx - .2, x1 + dx + .2, z0 + dz - .1, z1 + dz + .1, *order)
    x, z = donor[:, :, 0], donor[:, :, 2]
    y = donor[:, :, 1].ravel() - g(x, z)
    donor[:, :, 0] -= dx; donor[:, :, 2] -= dz
    X, Z = donor[:, :, 0].ravel(), donor[:, :, 2].ravel()
    donor[:, :, 1] = (h(X, Z) + np.clip(y, -.02, .02)).reshape(x.shape)
    e = .02
    s = np.stack([(h(X + e, Z) - h(X - e, Z)) / 2 / e, -np.ones(len(X)), (h(X, Z + e) - h(X, Z - e)) / 2 / e], 1)
    donor[:, :, 3:6] = (s / np.linalg.norm(s, axis=1)[:, None]).reshape(*x.shape, 3)
    shut.append(donor)
    print(f'{name}: {len(low.dots)} of 40000 points round it kept')
body = pieces(body, 1500, lambda T: T[:, :, 1].max() < .5 and abs(T[:, :, 2]).max() < 5.2 and T[:, :, 0].min() > -11 and T[:, :, 0].max() < 18)

HINGE = .56  # metres above the middle of the bay
part, rest = box(body, (0, -8.4, 9.85), (1, HINGE, 9))
right, left = split(part, 2, 0)
body = rest
def lining(T):
    q = T.copy()
    q[:, :, :3] -= q[:, :, 3:6] * np.array([0, .13, .13])
    q[:, :, 3:6] *= -1
    return q[:, ::-1]

parts = {'body': (body, 0), 'gear': (np.concatenate(gear), 0), 'shut': (np.concatenate(shut), 0), 'left': (left, 0), 'right': (right, 0),
         'liningL': (lining(left), 1), 'liningR': (lining(right), 1)}
blob, views, acc, meshes, nodes = b'', [], [], [], []
def add(b, target=None):
    global blob
    blob += b'\0' * (-len(blob) % 4)
    views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(b), **({'target': target} if target else {})})
    blob += b
    return len(views) - 1
for name, (T, skin) in parts.items():
    flat = T.reshape(-1, 8)
    keys, idx = np.unique(np.round(flat, 5), axis=0, return_inverse=True)
    idx = idx.reshape(-1, 3)
    idx = idx[(idx[:, 0] != idx[:, 1]) & (idx[:, 1] != idx[:, 2]) & (idx[:, 2] != idx[:, 0])]
    keys[:, 3:6] /= np.linalg.norm(keys[:, 3:6], axis=1)[:, None] + 1e-9
    f = keys.astype('<f4')
    A = {}
    for k, s, kind in (('POSITION', slice(0, 3), 'VEC3'), ('NORMAL', slice(3, 6), 'VEC3'), ('TEXCOORD_0', slice(6, 8), 'VEC2')):
        if skin and k == 'TEXCOORD_0': continue
        acc.append({'bufferView': add(f[:, s].tobytes(), 34962), 'componentType': 5126, 'count': len(f), 'type': kind,
                    **({'min': f[:, s].min(0).tolist(), 'max': f[:, s].max(0).tolist()} if k == 'POSITION' else {})})
        A[k] = len(acc) - 1
    acc.append({'bufferView': add(idx.astype('<u4').tobytes(), 34963), 'componentType': 5125, 'count': idx.size, 'type': 'SCALAR'})
    meshes.append({'name': name, 'primitives': [{'attributes': A, 'indices': len(acc) - 1, 'material': skin}]})
    nodes.append({'name': name, 'mesh': len(meshes) - 1})
    print(f'{name}: {len(idx)} triangles')
images = []
for i in (0, 2):  # its colours and its small bumps. The third picture, of shadows in the museum, isn't used
    v = doc['bufferViews'][doc['images'][i]['bufferView']]
    images.append({'bufferView': add(data[v['byteOffset']:v['byteOffset'] + v['byteLength']]), 'mimeType': 'image/jpeg'})
out = {'asset': {'version': '2.0', 'generator': 'encyclo3Dia, from the Smithsonian scan of Discovery (CC0)'}, 'scene': 0, 'scenes': [{'nodes': list(range(len(nodes)))}], 'nodes': nodes, 'meshes': meshes,
       'materials': [{'name': 'skin', 'doubleSided': True, 'normalTexture': {'index': 1}, 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': .8}},
                     {'name': 'lining', 'doubleSided': True, 'pbrMetallicRoughness': {'baseColorFactor': [.8, .82, .85, 1], 'metallicFactor': 0, 'roughnessFactor': .3}}],
       'textures': [{'source': 0}, {'source': 1}], 'images': images, 'accessors': acc, 'bufferViews': views, 'buffers': [{'byteLength': len(blob)}]}
blob += b'\0' * (-len(blob) % 4)
js = json.dumps(out).encode(); js += b' ' * (-len(js) % 4)
open(sys.argv[2], 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(blob)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(blob), 0x004E4942) + blob)
