"""Makes two files for the site's page about Jupiter. Needs numpy and Pillow.
    python3 make.py path/to/downloads path/to/site
Put these in the downloads folder first:
    jrm33.dat     https://raw.githubusercontent.com/mattkjames7/libinternalfield/main/data/coeffs/jupiter/jrm33.dat
    PIA23556.jpg  https://images-assets.nasa.gov/image/PIA23556/PIA23556~orig.jpg
data/field/jupiter.json  magnetic field lines, traced through the field that Juno measured (JRM33, to degree 13).
                         Every point is x, y, z in thousandths of a mean radius, in this site's axes: y is north, and
                         longitude 0 (System III) is x. "lines" are loops that cross the equator at REACH radii.
                         "north" and "south" are where lines from OVAL radii come down: about where the main aurora is.
                         "io" has a line for every 10 degrees of longitude
                         round Io's orbit, from the north to the south.
img/jupiter_s.webp       heat from the south pole on 2 February 2017, centred on the pole, 10 degrees of latitude to
                         each side, longitude 0 at the top and 90 east on the right
"""
import json, os, sys
import numpy as np
from PIL import Image

IN, SITE = sys.argv[1], sys.argv[2]
REQ, RPOL, RMEAN, TOP = 71492.0, 66854.0, 69911.0, 13  # km, and the highest degree used
REACH, OVAL, IO = [2, 3.2, 5, 8], 15, 5.9
g, h = np.zeros((TOP + 1, TOP + 1)), np.zeros((TOP + 1, TOP + 1))
for row in open(os.path.join(IN, 'jrm33.dat')):
    q = row.split()
    if len(q) == 4 and q[0] in 'gh' and int(q[1]) <= TOP:
        (g if q[0] == 'g' else h)[int(q[1]), int(q[2])] = float(q[3])


def field(p):
    """The field at points p (n by 3, in equatorial radii, z north), from Schmidt semi-normalised coefficients."""
    r = np.linalg.norm(p, axis=1)
    c, s = p[:, 2] / r, np.maximum(np.hypot(p[:, 0], p[:, 1]) / r, 1e-9)
    f = np.arctan2(p[:, 1], p[:, 0])
    P, dP = {(0, 0): np.ones_like(r)}, {(0, 0): np.zeros_like(r)}
    Br, Bt, Bf = np.zeros_like(r), np.zeros_like(r), np.zeros_like(r)
    for n in range(1, TOP + 1):
        for m in range(n + 1):
            if n == m:
                k = 1 if n == 1 else np.sqrt((2 * n - 1) / (2 * n))
                P[n, m] = k * s * P[n - 1, m - 1]
                dP[n, m] = k * (s * dP[n - 1, m - 1] + c * P[n - 1, m - 1])
            else:
                a, b = (2 * n - 1) / np.sqrt(n * n - m * m), np.sqrt(((n - 1) ** 2 - m * m) / (n * n - m * m))
                P[n, m] = a * c * P[n - 1, m] - (b * P[n - 2, m] if n - 2 >= m else 0)
                dP[n, m] = a * (c * dP[n - 1, m] - s * P[n - 1, m]) - (b * dP[n - 2, m] if n - 2 >= m else 0)
            k, w = r ** -(n + 2.0), g[n, m] * np.cos(m * f) + h[n, m] * np.sin(m * f)
            Br += (n + 1) * k * w * P[n, m]
            Bt -= k * w * dP[n, m]
            Bf += m * k * (g[n, m] * np.sin(m * f) - h[n, m] * np.cos(m * f)) * P[n, m] / s
    e = Br * s + Bt * c
    return np.stack([e * np.cos(f) - Bf * np.sin(f), e * np.sin(f) + Bf * np.cos(f), Br * c - Bt * s], 1)


def height(p):  # below 1 is inside the planet
    return np.sqrt(p[:, 0] ** 2 + p[:, 1] ** 2 + (p[:, 2] * REQ / RPOL) ** 2)


def trace(p, way, step=.01):
    """Follows the field from every point at once until each reaches the cloud tops."""
    p, live, path = p.copy(), np.ones(len(p), bool), [p.copy()]
    unit = lambda q: (lambda b: b / np.linalg.norm(b, axis=1)[:, None])(field(q)) * way
    for _ in range(6000):
        if not live.any(): break
        q = p[live]; l = step * np.linalg.norm(q, axis=1)[:, None]
        a = unit(q); b = unit(q + a * l / 2); c = unit(q + b * l / 2); d = unit(q + c * l)
        n = q + (a + 2 * b + 2 * c + d) * l / 6
        low = height(n) < 1; u, v = height(q), height(n)
        n[low] = (q + (n - q) * ((u - 1) / np.maximum(u - v, 1e-9))[:, None])[low]
        p[live] = n; i = np.flatnonzero(live); live[i[low]] = False
        path.append(p.copy())
    assert not live.any(), 'a line never came down'
    return np.array(path)  # steps by lines by 3


def equator(R, lons):
    a = np.radians(lons)
    return np.stack([R * np.cos(a), R * np.sin(a), 0 * a], 1)


def pack(L, n=None):
    """Evenly spaced points, in the site's axes and units."""
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]
    L, d = L[np.r_[True, np.diff(d) > 0]], d[np.r_[True, np.diff(d) > 0]]
    if n: L = np.stack([np.interp(np.linspace(0, d[-1], n), d, L[:, k]) for k in range(3)], 1)
    L = np.rint(L * REQ / RMEAN * 1000).astype(int)
    return np.stack([L[:, 0], L[:, 2], -L[:, 1]], 1).ravel().tolist()


def loop(p):  # from the north to the south, through each point
    N, S = trace(p, -1), trace(p, 1)
    return [np.vstack([N[::-1, i], S[1:, i]]) for i in range(len(p))]


b = field(equator(1, np.array([0.]))) / 1e5
print('field at longitude 0 on the equator, gauss:', np.linalg.norm(b))
lines = []
for k, R in enumerate(REACH):
    lines += [pack(L, 40 + 8 * k) for L in loop(equator(R, np.arange(16) * 22.5 + 11.25 * (k % 2)))]
feet = equator(OVAL, np.arange(120) * 3.)
north, south = trace(feet, -1)[-1], trace(feet, 1)[-1]
for n, q in (('north', north), ('south', south)):
    la = np.degrees(np.arctan2(q[:, 2], np.hypot(q[:, 0], q[:, 1])))
    print(n, 'oval, latitudes', la.min().round(1), 'to', la.max().round(1))
io = [pack(L, 40) for L in loop(equator(IO, np.arange(36) * 10.))]
os.makedirs(SITE + '/data/field', exist_ok=True)
json.dump({'lines': lines, 'north': pack(north), 'south': pack(south), 'io': io},
          open(SITE + '/data/field/jupiter.json', 'w'), separators=(',', ':'))

# the picture. Five of the cyclones, and the one at the pole, were found by eye in it (left) and in NASA's PIA24967 (right),
# which has a grid: its pole is at 687, 642, and latitude 80 south is 451 away
a = Image.open(os.path.join(IN, 'PIA23556.jpg')).convert('RGB')
S = 3999 / 750
here = np.array([[348, 107], [487, 153], [253, 217], [390, 235], [320, 335], [487, 305]]) * S
grid = (np.array([[635, 415], [922, 512], [423, 664], [715, 690], [573, 903], [918, 843]]) - [687, 642]) / 451
A = np.array([[x, -y, 1, 0] for x, y in grid] + [[y, x, 0, 1] for x, y in grid])
(c, s, x0, y0), *_ = np.linalg.lstsq(A, np.r_[here[:, 0], here[:, 1]], rcond=None)
print('turned by', np.degrees(np.arctan2(s, c)).round(2), 'degrees; misfit in degrees of latitude:',
      (np.abs(A @ [c, s, x0, y0] - np.r_[here[:, 0], here[:, 1]]) / np.hypot(c, s) * 10).round(2).max())
N = 1024
k = 2 / N
out = a.transform((N, N), Image.AFFINE, (c * k, -s * k, x0 - c + s, s * k, c * k, y0 - s - c), Image.BICUBIC)
out.save(SITE + '/img/jupiter_s.webp', quality=80, method=6)
back = np.linalg.inv([[c, -s], [s, c]])
print('whirls, for the page:', [[round(float(v), 3) for v in back @ (q - [x0, y0])] for q in here])
