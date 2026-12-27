"""Makes site/data/land/*.json: the ground of Olympus Mons, Valles Marineris and the Face of Mars.
Run get.py first, in the same folder. Needs numpy, scipy, OpenCV and Pillow.
    python3 make.py path/to/site olympus-mons valles-marineris face-of-mars
The file format is described at the top of site/land.js."""
import sys, json, base64, io
import numpy as np, cv2
from PIL import Image
from scipy.ndimage import gaussian_filter as blur, map_coordinates, distance_transform_edt as dist
SITE = sys.argv[1]
K = np.pi / 180 * 3396190  # metres in a degree, in the maps' own projection


def pack(h):
    """whole numbers as differences, zigzag, 7 bits to a byte"""
    d = np.diff(h.ravel(), prepend=0)
    out = bytearray()
    for v in np.where(d < 0, -2 * d - 1, 2 * d).tolist():
        while v > 127:
            out.append(v & 127 | 128)
            v >>= 7
        out.append(v)
    return base64.b64encode(out).decode()


def save(name, box, z, q, rgb, quality, **more):
    h = np.rint(z / q).astype(int)
    b = io.BytesIO()
    Image.fromarray(rgb.clip(0, 255).astype('u1')).save(b, 'WEBP', quality=quality, method=6)
    s = json.dumps({'box': box, 'w': h.shape[1], 'h': h.shape[0], 'q': q, 'z': pack(h), 'map': base64.b64encode(b.getvalue()).decode(), **more}, separators=(',', ':'))
    open(f'{SITE}/data/land/{name}.json', 'w').write(s)
    print(name, h.shape, rgb.shape, 'heights', z.min(), z.max(), len(s) // 1000, 'kB')


def wide(name, src, box, size, picture, q):
    """a large area, from the MOLA heights and the Viking colour map. box: west, south, east, north"""
    full = {'olympus': (-144.5, 8.5, -123.1, 28.8), 'valles': (-102, -20, -26, 4)}[src]
    z, c = np.load(src + '_dem.npy')[0].astype(np.float32), np.load(src + '_clr.npy').transpose(1, 2, 0)
    def cut(a, w, h):
        sx, sy = a.shape[1] / (full[2] - full[0]), a.shape[0] / (full[3] - full[1])
        return cv2.resize(a[round((full[3] - box[3]) * sy):round((full[3] - box[1]) * sy), round((box[0] - full[0]) * sx):round((box[2] - full[0]) * sx)], (w, h), interpolation=cv2.INTER_AREA)
    rgb = cut(c, *picture).astype(float)
    # colours from the globe's own map, so the edge doesn't show, with the fine detail from Viking
    g = np.asarray(Image.open(f'{SITE}/img/mars.jpg').convert('RGB')).astype(np.float32)
    H, W = g.shape[:2]
    lon = box[0] + (np.arange(picture[0]) + .5) / picture[0] * (box[2] - box[0])
    lat = box[3] - (np.arange(picture[1]) + .5) / picture[1] * (box[3] - box[1])
    X, Y = np.meshgrid(((lon + 180) / 360 * W - .5).astype(np.float32), ((90 - lat) / 180 * H - .5).astype(np.float32))
    v, deg = rgb.mean(2), picture[0] / (box[2] - box[0])
    rgb = cv2.remap(g, X, Y, cv2.INTER_CUBIC) * np.clip(v / blur(v, .35 * deg), .5, 1.6)[..., None]
    save(name, box, cut(z, *size), q, rgb, 80)


def face():
    lat, lon, hx, hy, n = 40.753, -9.4646, .078, .058, 360
    m = int(n * hy / hx / np.cos(np.radians(lat)))
    box = [lon - hx, lat - hy, lon + hx, lat + hy]
    sx, sy = 2 * hx * K / n * np.cos(np.radians(lat)), 2 * hy * K / m
    def grid(n, m):
        return np.meshgrid((box[0] + (np.arange(n) + .5) / n * 2 * hx) * K, (box[3] - (np.arange(m) + .5) / m * 2 * hy) * K)
    def take(a, x0, y0, p, n=n, m=m):
        X, Y = grid(n, m)
        return map_coordinates(a, [(y0 - Y) / p - .5, (X - x0) / p - .5], order=1, cval=np.nan)
    # two overlapping height models from the Context Camera. Neither covers the whole hill
    parts = [(20.918237246364257, -576239.3522887988, 2509390.7719850303, 4505, 741), (22.529511715335445, -586428.9476650787, 2417083.082546049, 85, 1140)]
    zs, os_ = [], []
    for k, (p, x0, y0, r, c) in enumerate(parts):
        h = int(8000 / p)
        for kind, to in (('dtm', zs), ('orthoimage', os_)):
            a = np.load(f'face{k}_{kind}.npy').astype(float)
            a[a < -30000] = np.nan
            to.append(take(a, x0 + (c - h) * p, y0 - (r - h) * p, p))
    def join(a, b):
        wa, wb = [np.clip(dist(~np.isnan(v)) / 12, 0, 1) for v in (a, b)]
        s = (np.nan_to_num(a) * wa + np.nan_to_num(b) * wb) / np.maximum(wa + wb, 1e-9)
        s[wa + wb == 0] = np.nan
        return s
    zs[1] += np.nanmedian(zs[0] - zs[1])
    z = join(*zs)
    # the north-west corner is in neither: level ground, with the hill's edge carried smoothly down to it
    gap = np.isnan(z)
    X, Y = np.meshgrid(np.arange(n), np.arange(m))
    low = ~gap & (z < np.nanmedian(z) + 15)
    A = np.c_[X[low], Y[low], np.ones(low.sum())]
    plain = (np.c_[X.ravel(), Y.ravel(), np.ones(n * m)] @ np.linalg.lstsq(A, z[low], rcond=None)[0]).reshape(m, n)
    away = dist(gap)
    fixed = ~gap | (away > 14)
    f = np.where(gap, plain, z)
    for _ in range(1500):
        f = np.where(fixed, f, blur(f, 1))
    # calm the ground towards the gap, so the join doesn't show as a step
    k = np.clip(1 - dist(~gap) / 22, 0, 1)[..., None][..., 0]
    k = blur(k * k * (3 - 2 * k), 2) * np.clip(1 - (f - plain) / 60, 0, 1)
    f = blur(f, 1.1)
    z = f * (1 - k) + blur(f, 7) * k - np.median(plain)

    # HiRISE photo, moved to fit the heights. The Context Camera's own picture fills in around it
    H = np.load('hirise.npy').astype(np.float64)
    H[H == 0] = np.nan
    N = 1600; M = int(N * m / n)
    def hill(az, el):
        gy, gx = np.gradient(z, sy, sx); a, e = np.radians([az, el])
        return (-gx * np.sin(a) * np.cos(e) + gy * np.cos(a) * np.cos(e) + np.sin(e)) / np.sqrt(1 + gx ** 2 + gy ** 2)
    p = .3001839513540754 * 8
    shade, best = hill(250, 35), (0,)
    for dy in range(-30, 31):
        for dx in range(-14, 15):
            h = take(H[::4, ::4], -564870.9610504548 + dx * 20, 2417722.500595975 + dy * 20, p * 4, n // 2, m // 2)
            ok = ~np.isnan(h)
            r = np.corrcoef(h[ok], cv2.resize(shade, (n // 2, m // 2))[ok])[0, 1]
            best = max(best, (r, dx * 20, dy * 20))
    print('photo moved by (east, north, metres)', best)
    h = take(H, -564870.9610504548 + best[1], 2417722.500595975 + best[2], p, N, M)
    o = [v / np.nanmedian(v) for v in os_]
    o = join(*o)
    o = cv2.resize(np.where(np.isnan(o), 1, o), (N, M), interpolation=cv2.INTER_CUBIC)
    # even out the photo's own light and shade across the level ground
    X, Y = np.meshgrid(np.linspace(-1, 1, N), np.linspace(-1, 1, M))
    T = np.stack([np.ones_like(X), X, Y, X * X, X * Y, Y * Y], 2)
    ok = ~np.isnan(h) & (cv2.resize(z, (N, M)) < 12)
    h /= T @ np.linalg.lstsq(T[ok][::50], h[ok][::50], rcond=None)[0]
    w = np.clip(dist(~np.isnan(h)) / 90, 0, 1)
    g = np.nan_to_num(h) * w + (1 + (o - 1) * .8) * (1 - w)
    g = np.clip(1 + (g - 1) * .62, .25, 1.75)
    save('face-of-mars', box, z, .1, g[..., None] * np.array([172, 103, 62]), 78, light=1)
    print('hill top above the plain', z.max(), 'missing', gap.mean())


for name in sys.argv[2:]:
    if name == 'olympus-mons': wide(name, 'olympus', [-142.8, 9.6, -124.8, 27.6], (560, 560), (1100, 1100), 4)
    if name == 'valles-marineris': wide(name, 'valles', [-101, -19, -29, 3], (1600, 489), (2800, 855), 5)
    if name == 'face-of-mars': face()
