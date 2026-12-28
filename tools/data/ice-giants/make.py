"""Makes the files for the site's pages about Uranus, Neptune, Triton and their moons. Needs numpy, OpenCV and Pillow.
    python3 make.py path/to/downloads path/to/site [name of one step ...]
Put these in the downloads folder first:
    ah5.dat, nmoh.dat   https://raw.githubusercontent.com/mattkjames7/libinternalfield/main/data/coeffs/uranus/ah5.dat (and neptune/nmoh.dat)
    uranus.jpg, neptune.jpg   site/img/ as it was on 27 December 2026: maps by Oleg Pluton and by Solar System Scope
    PIA18668.jpg        https://images-assets.nasa.gov/image/PIA18668/PIA18668~orig.jpg
    miranda.png, ariel.png, umbriel.png, titania.png, oberon.png, proteus.png, nereid.png
                        https://github.com/Stellarium/stellarium/tree/master/textures
What it makes:
img/uranus.jpg             softer bands than the original, and the pale cap that now covers the north
img/uranus_rings.png       one row from 37,000 to 53,000 km from the centre, with rings from the table of the Ring-Moon Systems Node.
                           Each is drawn at least 90 km wide, because in life most are under 10 km and would not show
img/neptune.jpg            without the Great Dark Spot, which had gone by 1994
img/neptune_1989.webp      the same map in the deep blue of the pictures from 1989
data/field/*.json          magnetic field lines, in the same form as tools/data/jupiter/make.py. Both fields lean so far over that the
                           lines start from the magnetic equator, not the planet's own
img/triton.jpg             Voyager 2's map from -180 to 180 degrees, with its boosted colours toned down, its grid taken out,
                           and plain grey where nothing has been seen
img/<moon>.jpg             maps of seven moons
"""
import json, os, sys
import numpy as np, cv2
from PIL import Image

Image.MAX_IMAGE_PIXELS = None
IN, SITE = sys.argv[1], sys.argv[2]
IMG = SITE + '/img/'
load = lambda n: np.asarray(Image.open(os.path.join(IN, n)).convert('RGB')).astype(np.float32)
save = lambda a, n, q=85: Image.fromarray(np.clip(a, 0, 255).astype('u1')).save(IMG + n, quality=q, **({'method': 6} if n.endswith('webp') else {'progressive': True}))
step = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


def uranus():
    a = cv2.resize(load('uranus.jpg'), (1024, 512), interpolation=cv2.INTER_CUBIC)
    flat = a.mean((0, 1))
    row = cv2.GaussianBlur(a.mean(1, keepdims=True), (1, 0), 6)
    a = flat + .35 * (row - flat) + .5 * (a - cv2.GaussianBlur(a.mean(1, keepdims=True), (1, 0), 3))
    la = (90 - (np.arange(512) + .5) / 512 * 180)[:, None, None]
    cap = step(la, 40, 52) * .75 + step(la, 66, 80) * .25
    a = a * (1 + .1 * cap) + np.array([20, 17, 15]) * cap
    save(a * 1.14, 'uranus.jpg', 90)


def uranus_rings():
    # middle and width in km, and how much light each stops, from https://pds-rings.seti.org/uranus/uranus_rings_table.html
    R = [(41838, 1.5, .3), (42234, 2.3, .5), (42571, 2.3, .3), (44718, 8.5, .4), (45661, 9.5, .3), (47176, 1.6, .4), (47627, 2.2, .3), (48300, 4.6, .5), (50024, 2.3, .1), (51149, 58, 1.4)]
    r = np.linspace(37000, 53000, 2048)
    al = np.zeros_like(r)
    for m, w, t in R:
        W = max(w, 90)
        al = np.maximum(al, (1 - np.exp(-t * 1.6)) * (.45 + .55 * min(1, w / 20)) * np.exp(-((r - m) / (W * .55)) ** 4))
    al = np.maximum(al, .035 * step(r, 38000, 39500) * (1 - step(r, 40500, 41500)))
    c = np.full((2048, 3), [176, 182, 188.])
    Image.fromarray(np.dstack([c[None].astype('u1'), (al[None] * 255).astype('u1')])).save(IMG + 'uranus_rings.png')


def neptune():
    a = load('neptune.jpg')
    h, w = a.shape[:2]
    # the spot and its white clouds, near 20 south and 158 east, are covered with the same latitudes from elsewhere
    y0, y1, x0, x1 = int(.51 * h), int(.68 * h), int(.79 * w), w
    m = np.zeros((h, w), np.float32); m[y0:y1, x0:x1] = 1
    m = cv2.GaussianBlur(m, (0, 0), 9)[..., None]
    b = np.roll(a, w // 2 - 40, 1)
    b = b - cv2.GaussianBlur(b, (0, 0), 30) + cv2.GaussianBlur(np.median(a, 1, keepdims=True).repeat(w, 1), (0, 0), 3)
    a = a * (1 - m) + b * m
    # the two edges have to meet
    k = np.clip(1 - np.arange(w) / 60, 0, 1) / 2; d = (a[:, -1:] - a[:, :1])
    d = cv2.GaussianBlur(d.repeat(3, 1), (0, 0), 4)[:, :1]
    a = a + d * k[None, :, None] - d * k[::-1][None, :, None]
    save(a, 'neptune.jpg', 88)
    mean = a.mean((0, 1))
    deep = np.array([52, 92, 190]) + (a - mean) * [1.5, 1.7, 1.5]
    la = (90 - (np.arange(h) + .5) / h * 180)[:, None, None]
    deep = deep - 26 * np.exp(-((la + 62) / 9) ** 2) - 12 * np.exp(-((la - 50) / 14) ** 2)
    save(deep, 'neptune_1989.webp', 88)


def fields():
    for name, f, REQ, RPOL, flip in (('uranus', 'ah5.dat', 25559., 24973., 1), ('neptune', 'nmoh.dat', 24764., 24341., 0)):
        g, h, top = np.zeros((31, 31)), np.zeros((31, 31)), 0
        for row in open(os.path.join(IN, f)):
            q = row.split()
            if len(q) == 4 and q[0] in 'gh' and int(q[1]) <= 8:  # finer detail is not known
                (g if q[0] == 'g' else h)[int(q[1]), int(q[2])] = float(q[3]); top = max(top, int(q[1]))
        RMEAN = (REQ * REQ * RPOL) ** (1 / 3)

        def field(p):  # p is n by 3, in equatorial radii, with z along the spin. Schmidt semi-normalised coefficients
            r = np.linalg.norm(p, axis=1); c, s = p[:, 2] / r, np.maximum(np.hypot(p[:, 0], p[:, 1]) / r, 1e-9); f = np.arctan2(p[:, 1], p[:, 0])
            P, dP = {(0, 0): np.ones_like(r)}, {(0, 0): np.zeros_like(r)}
            Br, Bt, Bf = np.zeros_like(r), np.zeros_like(r), np.zeros_like(r)
            for n in range(1, top + 1):
                for m in range(n + 1):
                    if n == m:
                        k = 1 if n == 1 else np.sqrt((2 * n - 1) / (2 * n))
                        P[n, m] = k * s * P[n - 1, m - 1]; dP[n, m] = k * (s * dP[n - 1, m - 1] + c * P[n - 1, m - 1])
                    else:
                        a, b = (2 * n - 1) / np.sqrt(n * n - m * m), np.sqrt(((n - 1) ** 2 - m * m) / (n * n - m * m))
                        P[n, m] = a * c * P[n - 1, m] - (b * P[n - 2, m] if n - 2 >= m else 0)
                        dP[n, m] = a * (c * dP[n - 1, m] - s * P[n - 1, m]) - (b * dP[n - 2, m] if n - 2 >= m else 0)
                    k, w = r ** -(n + 2.), g[n, m] * np.cos(m * f) + h[n, m] * np.sin(m * f)
                    Br += (n + 1) * k * w * P[n, m]; Bt -= k * w * dP[n, m]
                    Bf += m * k * (g[n, m] * np.sin(m * f) - h[n, m] * np.cos(m * f)) * P[n, m] / s
            e = Br * s + Bt * c
            return np.stack([e * np.cos(f) - Bf * np.sin(f), e * np.sin(f) + Bf * np.cos(f), Br * c - Bt * s], 1)

        tall = lambda p: np.sqrt(p[:, 0] ** 2 + p[:, 1] ** 2 + (p[:, 2] * REQ / RPOL) ** 2)

        def trace(p, way):
            p, live, path = p.copy(), tall(p) > 1, [p.copy()]
            unit = lambda q: (lambda b: b / np.linalg.norm(b, axis=1)[:, None])(field(q)) * way
            for _ in range(6000):
                if not live.any(): break
                q = p[live]; l = .01 * np.linalg.norm(q, axis=1)[:, None]
                a = unit(q); b = unit(q + a * l / 2); c = unit(q + b * l / 2); d = unit(q + c * l)
                n = q + (a + 2 * b + 2 * c + d) * l / 6
                low = tall(n) < 1; u, v = tall(q), tall(n)
                n[low] = (q + (n - q) * ((u - 1) / np.maximum(u - v, 1e-9))[:, None])[low]
                p[live] = n; i = np.flatnonzero(live); live[i[low]] = False; path.append(p.copy())
            assert not live.any(), 'a line never came down'
            return np.array(path)

        # the magnet's own axis and centre. The centre is the usual one, from the second degree
        M = np.array([g[1, 1], h[1, 1], g[1, 0]]); L0 = np.linalg.norm(M); ax = M / L0
        G, S3 = g, np.sqrt(3)
        l0 = 2 * G[1, 0] * G[2, 0] + S3 * (G[1, 1] * G[2, 1] + h[1, 1] * h[2, 1])
        l1 = -G[1, 1] * G[2, 0] + S3 * (G[1, 0] * G[2, 1] + G[1, 1] * G[2, 2] + h[1, 1] * h[2, 2])
        l2 = -h[1, 1] * G[2, 0] + S3 * (G[1, 0] * h[2, 1] - h[1, 1] * G[2, 2] + G[1, 1] * h[2, 2])
        E = (l0 * G[1, 0] + l1 * G[1, 1] + l2 * h[1, 1]) / (4 * L0 ** 2)
        mid = np.array([l1 - G[1, 1] * E, l2 - h[1, 1] * E, l0 - G[1, 0] * E]) / (3 * L0 ** 2)
        print(name, 'magnet leans', np.degrees(np.arccos(ax[2])).round(1), 'degrees, centre is', np.linalg.norm(mid).round(2), 'radii out; degree', top)
        u = np.cross(ax, [0, 0, 1.]); u /= np.linalg.norm(u); v = np.cross(ax, u)
        around = lambda R, d: mid + R * (np.cos(np.radians(d))[:, None] * u + np.sin(np.radians(d))[:, None] * v)

        def pack(L, n=None):
            d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]
            k = np.r_[True, np.diff(d) > 0]; L, d = L[k], d[k]
            if n: L = np.stack([np.interp(np.linspace(0, d[-1], n), d, L[:, j]) for j in range(3)], 1)
            L = np.rint(L * REQ / RMEAN * 1000).astype(int)
            # the axis the planet turns about points to what is called south on Uranus, so there the whole field is turned over
            return (np.stack([L[:, 0], -L[:, 2], L[:, 1]], 1) if flip else np.stack([L[:, 0], L[:, 2], -L[:, 1]], 1)).ravel().tolist()

        lines = []
        for k, R in enumerate([2, 3.2, 5, 8]):
            s = around(R, np.arange(16) * 22.5 + 11.25 * (k % 2)); A, B = trace(s, -1), trace(s, 1)
            lines += [pack(np.vstack([A[::-1, i], B[1:, i]]), 40 + 8 * k) for i in range(16)]
        s = around(12, np.arange(120) * 3.); ends = [trace(s, w)[-1] for w in (-1, 1)]
        ends = [np.asarray(e) for e in ends]
        up = lambda e: (-1 if flip else 1) * e[:, 2].mean()
        ends.sort(key=up, reverse=True)
        for n, q in zip(('north', 'south'), ends):
            la = (-1 if flip else 1) * np.degrees(np.arctan2(q[:, 2], np.hypot(q[:, 0], q[:, 1])))
            c = q.mean(0); y = (-1 if flip else 1) * c[1]
            print(' ', n, 'oval: latitudes', la.min().round(), 'to', la.max().round(), '; middle at latitude', ((-1 if flip else 1) * np.degrees(np.arcsin(c[2] / np.linalg.norm(c)))).round(), 'longitude', np.degrees(np.arctan2(y, c[0])).round())
        json.dump({'colors': ['#ff5a6e', '#a05cff'], 'lines': lines, 'north': pack(ends[0]), 'south': pack(ends[1])}, open(SITE + f'/data/field/{name}.json', 'w'), separators=(',', ':'))


def triton():
    W, H = 4096, 2048
    big = Image.open(os.path.join(IN, 'PIA18668.jpg')).convert('RGB')
    a = np.asarray(big)
    w0, h0 = big.size
    # thin dark lines every 30 degrees are drawn over the map: each is filled from both its sides
    a = a.copy()
    for k in range(1, 12):
        x = round(k * w0 / 12); L, R = x - 7, x + 7
        t = np.linspace(0, 1, 15)[None, :, None]; a[:, L:R + 1] = a[:, L - 6:L].mean(1, keepdims=True) * (1 - t) + a[:, R + 1:R + 7].mean(1, keepdims=True) * t
    for k in range(1, 6):
        y = round(k * h0 / 6); L, R = y - 7, y + 7
        t = np.linspace(0, 1, 15)[:, None, None]; a[L:R + 1] = a[L - 6:L].mean(0, keepdims=True) * (1 - t) + a[R + 1:R + 7].mean(0, keepdims=True) * t
    seen = (a.max(2) > 12).astype('u1')
    seen = cv2.resize(cv2.morphologyEx(seen, cv2.MORPH_CLOSE, np.ones((25, 25), 'u1')), (W, H), interpolation=cv2.INTER_AREA)
    a = cv2.resize(a, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32)
    n = np.argmax(seen > 0, 0)  # where the map begins in each column
    d = np.arange(H)[:, None] - n[None]
    soft = step(d + cv2.GaussianBlur(np.random.default_rng(1).normal(size=(H, W)).astype(np.float32), (0, 0), 14) * 220, 6, 50)[..., None]
    g = a.mean(2, keepdims=True)
    wide = cv2.GaussianBlur(a, (0, 0), 40)  # the colour changes slowly, and the fine speckle in it is noise
    tint = (wide - wide.mean(2, keepdims=True)) * .33
    c = (g + tint) * np.array([1.07, .985, .945]) * 1.12
    c = 255 * (np.clip(c, 0, 255) / 255) ** .92
    save(c * soft + np.array([112, 106, 104]) * (1 - soft), 'triton.jpg', 80)


def moons():
    for n, keep, bright in (('miranda', .8, 1.15), ('ariel', 1, 1.55), ('umbriel', 1, 1.05), ('titania', .45, 1.2), ('oberon', .4, 1.35), ('proteus', 1, .75), ('nereid', 1, 1)):
        a = load(n + '.png'); g = a.mean(2, keepdims=True)
        save((g + (a - g) * keep) * bright, n + '.jpg', 88)


for f in (uranus, uranus_rings, neptune, fields, triton, moons):
    if len(sys.argv) < 4 or f.__name__ in sys.argv[3:]: f()
