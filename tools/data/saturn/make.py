"""Makes the files for the site's pages about Saturn and its moons. Needs numpy, OpenCV and Pillow.
    python3 make.py path/to/downloads path/to/site
Put these in the downloads folder first. Every PIA picture is at https://images-assets.nasa.gov/image/<name>/<name>~orig.jpg
    cassini11.dat  https://raw.githubusercontent.com/mattkjames7/libinternalfield/main/data/coeffs/saturn/cassini11.dat
    PIA11142.jpg   colours of the rings           PIA17652.jpg   the hexagon round the north pole
    PIA22770.jpg   Titan's ground in infrared     PIA17655.jpg   Titan's northern seas, by radar
    PIA17188.jpg   where Enceladus's jets are     PIA18434 to PIA18439.jpg   colour maps of Dione, Enceladus, Iapetus, Mimas, Rhea and Tethys
What it makes:
img/rings.png            one row of colours from 74,000 to 141,000 km from Saturn's centre. How much light each ring stops
                         (alpha) is a rough value for each ring, varied with its brightness
img/saturn_n.webp        the hexagon, centred on the pole, 20 degrees of latitude to each side
data/field/saturn.json   magnetic field lines from Cassini's last orbits, in the same form as tools/data/jupiter/make.py
img/titan_s.webp         Titan's ground from -180 to 180 degrees, tinted, with the northern seas laid over it
img/titan_n.webp         the northern seas, 38 degrees of latitude to each side, longitude 0 at the bottom and 90 east on the right
img/<moon>.jpg           maps of six moons from -180 to 180 degrees, with their boosted colours toned down
img/enceladus_s.webp     the south of Enceladus, 36 degrees to each side, longitude 0 at the top and 90 east on the right
It also prints "at" for the jets on pages/enceladus.md.
"""
import json, os, sys
import numpy as np, cv2
from PIL import Image

Image.MAX_IMAGE_PIXELS = None
IN, SITE = sys.argv[1], sys.argv[2]
IMG = SITE + '/img/'
load = lambda n, mode='RGB': Image.open(os.path.join(IN, n)).convert(mode)
rad = np.radians


def rings():
    a = np.asarray(load('PIA11142.jpg'))[600:840].mean(0)
    # edges found in the picture, and where they are: C, B and A rings, the Encke gap and the F ring
    px = [1083, 3338, 8103, 8600, 10557, 10606, 11063, 11639]
    km = [74490, 91975, 117570, 122050, 133423, 133745, 136770, 140220]
    r = np.linspace(74000, 141000, 2048)
    c = np.stack([np.interp(np.interp(r, km, px), np.arange(len(a)), a[:, k]) for k in range(3)], 1)
    b = c.mean(1)
    # single colour frames don't line up perfectly at sharp edges, so the colour is averaged and only the brightness is kept fine
    soft = np.stack([np.convolve(np.pad(c[:, k], 150, 'edge'), np.ones(301) / 301, 'valid') for k in range(3)], 1)
    c = soft / np.maximum(soft.mean(1), 1)[:, None] * b[:, None]
    # typical share of light stopped by each ring
    base = np.interp(r, [74490, 91900, 92000, 99000, 105000, 117500, 117600, 122000, 122100, 136770, 136800], [.12, .2, .7, .85, .97, .93, .1, .16, .62, .55, .1])
    near = np.maximum(np.convolve(np.pad(b, 60, 'edge'), np.ones(121) / 121, 'valid'), 1)
    alpha = np.clip(base * np.clip(b / near, 0, 1.5) ** .8, 0, .98)
    alpha[b < 3] = 0
    alpha[r > 139500] = np.maximum(alpha, .5 * np.exp(-((r - 140220) / 120) ** 2))[r > 139500]
    c = np.clip(c / np.maximum(alpha, .08)[:, None] * 1.02, 0, 255)
    c[r > 139500] = [225, 214, 196]
    Image.fromarray(np.dstack([c[None].astype('u1'), (alpha[None] * 255).astype('u1')])).save(IMG + 'rings.png')


def hexagon():
    a = np.asarray(load('PIA17652.jpg'))
    m = a.max(2) > 12
    y, x = np.flatnonzero(m.mean(1) > .05), np.flatnonzero(m.mean(0) > .05)
    a = a[y[0]:y[-1] + 1, x[0]:x[-1] + 1]
    Image.fromarray(a).resize((1024, 1024), Image.LANCZOS).save(IMG + 'saturn_n.webp', quality=86, method=6)


def field():
    REQ, RPOL, RMEAN = 60268.0, 54364.0, 58232.0
    REACH, OVAL, MOON = [2, 3.2, 5, 8], 13, 238040 / REQ
    g = np.zeros(13)
    for row in open(os.path.join(IN, 'cassini11.dat')):
        q = row.split()
        if len(q) == 4 and q[0] == 'g': g[int(q[1])] = float(q[3])

    def B(p):  # the field has no longitude in it, so everything happens in one plane: p is (distance from the axis, north)
        r = np.hypot(*p); c, s = p[1] / r, p[0] / r
        P, dP = [1, c], [0, 1]
        for n in range(2, 13):
            P.append(((2 * n - 1) * c * P[-1] - (n - 1) * P[-2]) / n)
            dP.append(n * P[n - 1] + c * dP[-1])
        Br = sum((n + 1) * g[n] * r ** -(n + 2.) * P[n] for n in range(1, 13))
        Bt = sum(g[n] * r ** -(n + 2.) * s * dP[n] for n in range(1, 13))
        b = np.array([Br * s + Bt * c, Br * c - Bt * s])
        return b / np.hypot(*b)

    def trace(R, way):
        p, L = np.array([R, 0.]), [[R, 0.]]
        while p[0] ** 2 + (p[1] * REQ / RPOL) ** 2 > 1:
            h = .004 * np.hypot(*p) * way
            a = B(p); b = B(p + a * h / 2); c = B(p + b * h / 2); d = B(p + c * h)
            p = p + (a + 2 * b + 2 * c + d) * h / 6; L.append(p)
        return np.array(L)

    def loop(R, n):  # n evenly spaced points from the north to the south
        a, b = trace(R, 1), trace(R, -1)
        if a[-1, 1] < 0: a, b = b, a
        L = np.vstack([a[::-1], b[1:]])
        d = np.r_[0, np.cumsum(np.hypot(*np.diff(L, axis=0).T))]
        return np.stack([np.interp(np.linspace(0, d[-1], n), d, L[:, k]) for k in (0, 1)], 1)

    def at(L, lon):
        L = np.atleast_2d(L) * REQ / RMEAN * 1000
        return np.rint(np.stack([L[:, 0] * np.cos(rad(lon)), L[:, 1], -L[:, 0] * np.sin(rad(lon))], 1)).astype(int).ravel().tolist()

    lines = []
    for k, R in enumerate(REACH):
        L = loop(R, 40 + 8 * k)
        lines += [at(L, i * 22.5 + 11.25 * (k % 2)) for i in range(16)]
    O, M = loop(OVAL, 200), loop(MOON, 40)
    for n, p in ('north oval', O[0]), ('south oval', O[-1]), ('moon, north', M[0]), ('moon, south', M[-1]):
        print(n, 'latitude', np.degrees(np.arctan2(p[1], p[0])).round(1))
    ring = lambda p: sum((at(p, i * 3) for i in range(120)), [])
    json.dump({'colors': ['#ff4a5c', '#a24dff'], 'lines': lines, 'north': ring(O[0]), 'south': ring(O[-1]), 'moon': 'enceladus', 'enceladus': [at(M, i * 10) for i in range(36)]},
              open(SITE + '/data/field/saturn.json', 'w'), separators=(',', ':'))


def tint(g):  # Titan's ground: dark sand to pale ice
    k = [0, 45, 95, 150, 205, 255]
    return np.stack([np.interp(g, k, v) for v in ([38, 74, 128, 186, 226, 246], [24, 48, 88, 142, 190, 222], [14, 26, 48, 88, 138, 180])], -1)


def titan():
    g = np.asarray(load('PIA22770.jpg', 'L').resize((4096, 2048), Image.LANCZOS)).astype(np.float32)
    g = np.roll(g, 2048, 1)
    lo, hi = np.percentile(g[400:1500], [1, 99])
    g = np.clip((g - lo) / (hi - lo), 0, 1) * 215 + 20
    s = np.asarray(load('PIA17655.jpg')).astype(np.float32)
    cx, cy, R = 2498., 2443., 2417.  # pole, and 50 degrees north, in the picture

    def polar(la, lo):  # the radar map at these places: brightness of the land, and how surely it is liquid
        r = np.tan(rad(90 - la) / 2) / np.tan(rad(20)) * R
        return (cx + r * np.sin(rad(lo))).astype(np.float32), (cy + r * np.cos(rad(lo))).astype(np.float32)

    blue = (s[..., 2] > s[..., 0] + 6) | (s.max(2) < 40)
    wet = cv2.morphologyEx(blue.astype('u1'), cv2.MORPH_OPEN, np.ones((5, 5), 'u1'))  # not the thin black lines of the grid
    wet = cv2.morphologyEx(wet, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (23, 23)))  # nor the names written on the seas
    land = cv2.medianBlur(np.where((s[..., 0] > s[..., 2] + 25), s.mean(2), 0).astype('u1'), 11).astype(np.float32)
    none = cv2.dilate(((s.min(2) > 235)).astype('u1'), np.ones((3, 3), 'u1'))
    none = cv2.morphologyEx(none, cv2.MORPH_OPEN, np.ones((31, 31), 'u1'))  # no radar picture here
    fine = cv2.GaussianBlur(land, (0, 0), 1.5) - cv2.GaussianBlur(land, (0, 0), 90)
    wetb = cv2.GaussianBlur(wet.astype(np.float32), (0, 0), 2)
    fine[cv2.dilate(none, np.ones((41, 41), 'u1')) > 0] = 0

    def join(la, lo, base):
        x, y = polar(la, lo)
        s1 = lambda a: cv2.remap(a, x, y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
        w = np.clip((la - 51) / 5, 0, 1)
        # near the pole infrared pictures are poor, so the seas come from the radar and the land keeps a middling tone
        g2 = base * (1 - w) + w * np.clip(118 + .25 * (base - 118) + .85 * s1(fine), 40, 235)
        c, k = tint(g2), (s1(wetb) * w)[..., None]
        k = np.clip((k - .25) / .5, 0, 1)
        return c * (1 - k) + np.array([13, 30, 58]) * k

    la = 90 - (np.arange(2048) + .5) / 2048 * 180; lo = (np.arange(4096) + .5) / 4096 * 360 - 180
    out = tint(g)
    n = int((90 - 51) / 180 * 2048)
    lo2, la2 = np.meshgrid(lo, la[:n]); out[:n] = join(la2, lo2, g[:n])
    Image.fromarray(np.clip(out, 0, 255).astype('u1')).save(IMG + 'titan_s.webp', quality=80, method=6)
    N, reach = 1536, 38
    y, x = np.mgrid[0:N, 0:N]; x = (x + .5) / N * 2 - 1; y = (y + .5) / N * 2 - 1
    la, lo = 90 - np.hypot(x, y) * reach, np.degrees(np.arctan2(x, y))
    base = cv2.remap(g, ((lo + 180) / 360 * 4096 - .5).astype(np.float32), ((90 - la) / 180 * 2048 - .5).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    Image.fromarray(np.clip(join(la, lo, base), 0, 255).astype('u1')).save(IMG + 'titan_n.webp', quality=82, method=6)


def moons():
    # name, picture, width, how much of the boosted colour to keep, brightness
    for name, pia, w, keep, bright in (('dione', 'PIA18434', 2048, .08, 1.15), ('enceladus', 'PIA18435', 2816, .2, 1.45), ('iapetus', 'PIA18436', 2048, .55, 1.05),
                                       ('mimas', 'PIA18437', 2048, .25, 1.15), ('rhea', 'PIA18438', 2048, .3, 1.15), ('tethys', 'PIA18439', 2048, .3, 1.25)):
        big = load(pia + '.jpg')
        a = np.roll(np.asarray(big.resize((w, w // 2), Image.BOX)).astype(np.float32), w // 2, 1)
        snow = .62 if name == 'enceladus' else 1  # it is the whitest world there is, so its middle greys are lifted
        tone = lambda a, keep=keep: 255 * (np.clip((lambda m: m + (a - m) * keep)(a.mean(-1, keepdims=True)) * bright, 0, 250) / 255) ** snow
        Image.fromarray(tone(a).astype('u1')).save(IMG + name + '.jpg', quality=72, progressive=True)
        if name == 'enceladus':
            N, reach = 1600, 36
            H = big.size[1]
            s = np.asarray(big.crop((0, int(H * .78), big.size[0], H)))
            y, x = np.mgrid[0:N, 0:N]; x = (x + .5) / N * 2 - 1; y = (y + .5) / N * 2 - 1
            la, lo = -90 + np.hypot(x, y) * reach, np.degrees(np.arctan2(x, -y)) % 360
            o = cv2.remap(s, (lo / 360 * big.size[0] - .5).astype(np.float32), ((90 - la) / 180 * H - int(H * .78) - .5).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
            Image.fromarray(tone(o.astype(np.float32), .5).astype('u1')).save(IMG + 'enceladus_s.webp', quality=68, method=6)


def jets():
    # the circles in PIA17188, read off by eye: Damascus, Baghdad, Cairo and Alexandria
    P = '''334,674 349,708 411,759 446,804 458,852 490,882 557,947 565,976 590,1010 600,1061 593,1083 633,1123 649,1173 663,1198 673,1250 683,1270 712,1276 723,1323 753,1336 771,1362 795,1406 827,1431 679,1357 690,1405 704,1450 690,1486 686,1514 680,1548
    426,436 447,441 454,490 531,588 592,626 629,661 670,713 743,754 766,785 819,844 864,889 888,932 913,952 914,975 930,995 944,1041 959,1067 967,1105 991,1127 1030,1174 1005,1189 1009,1225 1014,1271 1022,1305 1061,1332 1057,1366 1074,1222 1106,1238 1127,1278 1148,1282 1157,1312 1169,1339 1211,1364 1229,1384 1251,1426 1274,1457
    686,291 715,333 738,374 881,345 927,286 897,421 944,441 957,470 976,529 1043,604 1067,640 1090,691 1125,736 1137,768 1155,820 1178,864 1183,895 1227,936 1257,968 1286,985 1331,1076 1347,1123 1363,1155 1364,1194 1368,1218
    1121,197 1124,237 1178,359 1188,421 1319,586 1426,687 1497,754 1287,1526'''
    # the edge of the map is at 66.5 south, and it is turned by 3.5 degrees from PIA18435: found by matching the two
    out = []
    for q in P.split():
        x, y = [(float(v) - 931) / 931 for v in q.split(',')]
        la = -90 + 2 * np.degrees(np.arctan(np.hypot(x, y) * np.tan(rad(23.5 / 2))))
        lo = (-np.degrees(np.arctan2(x, y)) - 3.5 + 180) % 360 - 180
        out.append([round(float(la), 1), round(float(lo), 1)])
    print(len(out), 'jets\n', json.dumps(out, separators=(',', ':')))


for f in (rings, hexagon, field, titan, moons, jets):
    if len(sys.argv) < 4 or f.__name__ in sys.argv[3:]: f()
