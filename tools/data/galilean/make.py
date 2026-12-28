"""Makes the files for the site's pages about Io, Europa, Ganymede and Callisto. Needs rasterio, numpy, OpenCV and Pillow.
    python3 make.py path/to/downloads path/to/site [maps] [close] [field]
Put these in the downloads folder first. All are at https://asc-pds-services.s3.us-west-2.amazonaws.com/mosaic/
    Io_GalileoSSI-Voyager_Global_Mosaic_ClrMerge_1km.tif
    Europa_Voyager_GalileoSSI_global_mosaic_500m.tif
    Ganymede_Voyager_GalileoSSI_global_mosaic_1km.tif
    Callisto_Voyager_GalileoSSI_global_mosaic_1km.tif
What it makes:
img/<moon>.jpg             a map from -180 to 180 degrees. Io's boosted colours are toned down. The other three maps are grey,
                           and are tinted here: dark ground brown, bright ice pale. Places never photographed are filled with
                           the average of what lies around them
img/close/<name>.webp      the same map, sharper, round one place. The place is in the middle with north up, and "reach" is the
                           degrees from the middle to the edge. The places are in CLOSE below and in "close" on each page
data/field/ganymede.json   Ganymede's own magnetic field added to Jupiter's round it, in the same form as tools/data/jupiter/make.py.
                           The first "own" lines come back down to Ganymede. The rest lead off to Jupiter
"""
import json, os, sys
import numpy as np, cv2, rasterio
from PIL import Image

IN, SITE = sys.argv[1], sys.argv[2]
IMG = SITE + '/img/'
rad = np.radians
MOONS = {'io': ('Io_GalileoSSI-Voyager_Global_Mosaic_ClrMerge_1km', 0), 'europa': ('Europa_Voyager_GalileoSSI_global_mosaic_500m', 180),
         'ganymede': ('Ganymede_Voyager_GalileoSSI_global_mosaic_1km', 180), 'callisto': ('Callisto_Voyager_GalileoSSI_global_mosaic_1km', 180)}
# grey in the map, then the colour it becomes
TINT = {'europa': [(60, (92, 68, 54)), (120, (152, 128, 108)), (155, (192, 177, 158)), (190, (226, 222, 212)), (255, (252, 253, 254))],
        'ganymede': [(20, (44, 38, 33)), (55, (92, 83, 74)), (85, (138, 129, 118)), (120, (186, 180, 170)), (180, (236, 234, 230)), (255, (255, 255, 255))],
        'callisto': [(15, (30, 25, 21)), (45, (74, 63, 53)), (75, (112, 98, 84)), (120, (168, 156, 142)), (190, (232, 228, 220)), (255, (255, 254, 250))]}
CLOSE = {'io': {'loki': (12, 51, 15), 'boosaule': (-6, 92, 15), 'pele': (-16, 110, 18)},
         'europa': {'conamara': (9, 86, 14), 'cracks': (36, 142, 18), 'pwyll': (-25, 89, 16)},
         'ganymede': {'uruk': (8, -164, 22), 'tros': (8, -28, 20)},
         'callisto': {'valhalla': (16, -56, 24), 'asgard': (31, -140, 22), 'gipul': (66, -54, 15)}}


def colour(name, a):
    a = a.astype(np.float32)
    if name == 'io':
        m = a.mean(-1, keepdims=True)
        c = (m + (a - m) * .72) * [1.33, 1.28, 1.2]
        return 255 * (np.clip(c, 0, 255) / 255) ** .8
    K = TINT[name]
    return np.stack([np.interp(a, [k for k, _ in K], [c[i] for _, c in K]) for i in range(3)], -1)


def source(name):
    f, mid = MOONS[name]
    a = rasterio.open(f'{IN}/{f}.tif').read()
    a = np.moveaxis(a, 0, -1) if len(a) == 3 else a[0]
    # the last few columns can be empty: use the ones beside them, so that no line shows where the two ends meet
    have = np.flatnonzero((a.max(-1) if a.ndim == 3 else a)[a.shape[0] // 4:-a.shape[0] // 4].max(0) > 0)
    a = a.copy(); a[:, :have[0] + 2] = a[:, have[0] + 2:have[0] + 3]; a[:, have[-1] - 1:] = a[:, have[-1] - 2:have[-1] - 1]
    if mid == 180: a = np.roll(a, a.shape[1] // 2, 1)
    none = (a.max(-1) if a.ndim == 3 else a) == 0
    if name != 'io':  # only large gaps, not small deep shadows
        s = cv2.resize(none.astype('u1') * 255, (2048, 1024), interpolation=cv2.INTER_AREA)
        s = cv2.morphologyEx((s > 200).astype('u1'), cv2.MORPH_OPEN, np.ones((5, 5), 'u1'))
        soft = cv2.dilate(s, np.ones((7, 7), 'u1'))
        g = cv2.resize(a, (2048, 1024), interpolation=cv2.INTER_AREA).astype(np.float32)
        have = 1 - soft.astype(np.float32)
        fill, w = np.zeros_like(g), np.zeros_like(g)
        for k in (12, 40, 120):  # near neighbours count most
            pad = lambda q: cv2.GaussianBlur(np.hstack([q[:, -400:], q, q[:, :400]]), (0, 0), k)[:, 400:-400]
            n, d = pad(g * have), pad(have)
            fill += n / np.maximum(d, 1e-4) * (d + 1e-6) / k; w += (d + 1e-6) / k
        fill /= w
        up = lambda q: cv2.resize(q, a.shape[::-1], interpolation=cv2.INTER_LINEAR)
        k = up(cv2.GaussianBlur(soft.astype(np.float32), (0, 0), 1.5))
        a = (a * (1 - k) + up(fill) * k).astype('u1')
    return a


def maps():
    for name in MOONS:
        a = source(name)
        w = 4096 if name != 'callisto' else 3072
        c = colour(name, cv2.resize(a, (w, w // 2), interpolation=cv2.INTER_AREA))
        Image.fromarray(np.clip(c, 0, 255).astype('u1')).save(IMG + name + '.jpg', quality=74, progressive=True)


def close():
    os.makedirs(IMG + 'close', exist_ok=True)
    for name in MOONS:
        a = source(name)
        H, W = a.shape[:2]
        for place, (la0, lo0, reach) in CLOSE[name].items():
            N = min(1600, int(2 * reach / 180 * H * 1.1) // 2 * 2)
            y, x = np.mgrid[0:N, 0:N]; x = (x + .5) / N * 2 - 1; y = 1 - (y + .5) / N * 2
            r = np.hypot(x, y) * rad(reach); t = np.arctan2(x, y)
            la = np.arcsin(np.cos(r) * np.sin(rad(la0)) + np.sin(r) * np.cos(rad(la0)) * np.cos(t))
            lo = rad(lo0) + np.arctan2(np.sin(t) * np.sin(r) * np.cos(rad(la0)), np.cos(r) - np.sin(rad(la0)) * np.sin(la))
            u = ((np.degrees(lo) + 180) % 360 / 360 * W - .5).astype(np.float32); v = ((90 - np.degrees(la)) / 180 * H - .5).astype(np.float32)
            c = colour(name, cv2.remap(a, u, v, cv2.INTER_CUBIC, borderMode=cv2.BORDER_WRAP))
            Image.fromarray(np.clip(c, 0, 255).astype('u1')).save(f'{IMG}close/{place}.webp', quality=80, method=6)


def field():
    # a dipole of 719 nT at the equator, upside down compared with Jupiter's, in Jupiter's field of about 120 nT (Kivelson and others, 2002).
    # The dipole leans by 4 degrees. Units: Ganymede's radius, y north, x towards Jupiter
    lean = rad(4)
    M = -719. * np.array([np.sin(lean) * np.cos(rad(24)), np.cos(lean), -np.sin(lean) * np.sin(rad(24))])
    J = np.array([0, -120., 0])

    def B(p):
        r = np.linalg.norm(p); n = p / r
        b = (3 * n * (M @ n) - M) / r ** 3 + J
        return b / np.linalg.norm(b)

    def trace(p, way, far=7.):
        L = [np.array(p, float)]
        while True:
            q = L[-1]; r = np.linalg.norm(q); h = .02 * max(1, r * .6) * way
            a = B(q); b = B(q + a * h / 2); c = B(q + b * h / 2); d = B(q + c * h)
            q = q + (a + 2 * b + 2 * c + d) * h / 6
            if np.linalg.norm(q) < 1 or np.linalg.norm(q) > far or len(L) > 4000: L.append(q); return np.array(L)
            L.append(q)

    def even(L, n):
        d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]
        L = np.stack([np.interp(np.linspace(0, d[-1], n), d, L[:, k]) for k in range(3)], 1)
        return np.rint(L * 1000).astype(int).ravel().tolist()

    at = lambda la, lo: np.array([np.cos(rad(la)) * np.cos(rad(lo)), np.sin(rad(la)), -np.cos(rad(la)) * np.sin(rad(lo))])
    out = lambda la, lo: trace(at(la, lo) * 1.001, 1 if B(at(la, lo)) @ at(la, lo) > 0 else -1)

    def edge(lo, s):  # the latitude where lines stop coming back
        a, b = 5., 85.
        for _ in range(18):
            m = (a + b) / 2
            if np.linalg.norm(out(s * m, lo)[-1]) < 1.01: a = m
            else: b = m
        return a

    N = [edge(i * 6, 1) for i in range(60)]; S = [edge(i * 6, -1) for i in range(60)]
    print('edge of the closed field, latitudes', np.min(N).round(1), np.max(N).round(1), -np.max(S).round(1), -np.min(S).round(1))
    own = [even(out(edge(lo, 1) * k, lo), 40) for j, k in enumerate((.6, .8, .97)) for lo in np.arange(12) * 30. + 15 * (j % 2)]
    away = [even(out(s * la, i * 45 + 22.5 * k), 40) for s in (1, -1) for k, la in enumerate((42, 58, 76)) for i in range(8)]
    ring = lambda E, s: sum((np.rint(at(s * e, i * 6) * 1000).astype(int).tolist() for i, e in enumerate(E)), [])
    json.dump({'colors': ['#ff5a4d', '#b0304a'], 'own': len(own), 'lines': own + away, 'north': ring(N, 1), 'south': ring(S, -1)},
              open(SITE + '/data/field/ganymede.json', 'w'), separators=(',', ':'))


for f in (maps, close, field):
    if len(sys.argv) < 4 or f.__name__ in sys.argv[3:]: f()
