"""Makes the pictures and shapes for the Ocean page from what get.py saved. Needs numpy, scipy, pillow and pyproj (9.6 or newer).
    python3 make.py [folder]
site/img/ocean/floor.jpg    the world with the water taken away, 4096 by 2048 from 90 N, 180 W, already shaded as if lit from the north-west
site/img/ocean/height.webp  the same, 2048 by 1024, as grey: height in metres = 9000 x sign(v) x v^2 on land and 11000 x the same under the sea, where v = value / 127.5 - 1
site/img/ocean/warm.webp    1440 by 720: change in sea temperature = (red - 128) / 40 degrees C. Green is 255 where it was measured and 0 for land and ice,
                            where red carries on from the nearest sea so that coasts don't change colour
site/data/ocean/one.bin     Athelstan Spilhaus's map of a single ocean: 145 by 145 points, as x, y, z of each point's place on the globe (16 bits, times 32767)
site/data/ocean/trench.bin  300 by 230 heights in metres (16 bits) round the Challenger Deep, 139.4 to 145.4 E and from 14.2 to 9.6 N"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from pyproj import Transformer
from scipy.ndimage import distance_transform_edt, gaussian_filter, zoom

KEEP = Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/ocean')
SITE = Path(__file__).resolve().parents[3] / 'site'
IMG, DATA = SITE / 'img/ocean', SITE / 'data/ocean'
for d in (IMG, DATA): d.mkdir(exist_ok=True)


def ramp(v, stops):
    x = [s[0] for s in stops]
    c = np.array([[int(s[1][i:i + 2], 16) for i in (1, 3, 5)] for s in stops], 'f4')
    return np.stack([np.interp(v, x, c[:, k]) for k in range(3)], -1)


def floor():
    h = np.clip(np.load(KEEP / 'floor.npy'), -10950, 8800)
    H, W = h.shape
    # the tiles stop at 85 degrees: smooth what is left across each pole
    for rows in (range(64, -1, -1), range(H - 65, H)):
        edge = h[rows[0]].copy()
        for i, r in enumerate(rows): h[r] = gaussian_filter(edge, 2 + 6 * i, mode='wrap') * (1 - i / 65) + edge.mean() * i / 65
    lat = np.radians(90 - (np.arange(H) + .5) * 180 / H)[:, None]
    m = 6371e3 * np.pi / H
    light = 0
    # two sizes of shading: the whole ridge, and the cracks across it
    for blur, tall, k in ((1, 14, .55), (5, 34, .45)):
        g = gaussian_filter(h, blur, mode=('nearest', 'wrap'))
        dy = np.gradient(g, axis=0) / m
        dx = (np.roll(g, -1, 1) - np.roll(g, 1, 1)) / (2 * m * np.maximum(.12, np.cos(lat)))
        nx, ny, nz = -dx * tall, dy * tall, 1
        light = light + k * (nx * -.55 + ny * .5 + nz * .67) / np.sqrt(nx ** 2 + ny ** 2 + nz ** 2)
    light = np.clip(.18 + 1.22 * light, .12, 1.5)[..., None]
    sea = ramp(h, [(-10950, '#1c1030'), (-8000, '#33204a'), (-6000, '#4d3a5c'), (-4800, '#6b566a'), (-3600, '#957a72'), (-2400, '#bd9a78'), (-1000, '#d6b98a'), (-150, '#e6d3a3'), (0, '#efe2bb')])
    land = np.asarray(Image.open(SITE / 'img/earth/land_colour.jpg').convert('RGB').resize((W, round(W * 150 / 360)), Image.LANCZOS)).astype('f4')
    pad = np.zeros((H, W, 3), 'f4'); pad[:land.shape[0]] = land
    top = ramp(h, [(0, '#7d8a64'), (1500, '#a39a7a'), (4000, '#d8d4cc'), (8800, '#ffffff')])
    lat_deg = np.degrees(lat)
    ice = np.clip((-60 - lat_deg) / 3, 0, 1)[..., None]
    pad = pad * (1 - ice) + np.array([226, 234, 242], 'f4') * ice
    pad = np.where(pad.sum(-1, keepdims=True) < 12, top, pad)
    c = np.where((h < 0)[..., None], sea * light, pad * np.clip(.35 + .75 * light, .3, 1.35))
    Image.fromarray(np.clip(c, 0, 255).astype('u1')).save(IMG / 'floor.jpg', quality=80, progressive=True, optimize=True)
    g = zoom(gaussian_filter(h, .8, mode=('nearest', 'wrap')), .5, order=1)
    v = np.where(g > 0, np.sqrt(np.maximum(g, 0) / 9000), -np.sqrt(np.maximum(-g, 0) / 11000))
    Image.fromarray(np.clip((v + 1) * 127.5, 0, 255).round().astype('u1')).save(IMG / 'height.webp', quality=88, method=6)
    w = np.cos(lat) * np.ones((1, W)); s = h < 0
    print('share under water', (w * s).sum() / w.sum(), 'average depth', -(w * s * h).sum() / (w * s).sum())


def warm():
    a = np.load(KEEP / 'warm.npy')[::-1]            # north at the top
    a = np.roll(a, 720, 1)                          # 180 W at the left
    ok = np.isfinite(a)
    near = gaussian_filter(np.where(ok, a, 0), 1.2, mode=('nearest', 'wrap')) / np.maximum(gaussian_filter(ok.astype('f4'), 1.2, mode=('nearest', 'wrap')), 1e-3)
    y, x = distance_transform_edt(~ok, return_distances=False, return_indices=True)
    v = np.clip(near[y, x] * 40 + 128, 0, 255).round().astype('u1')
    v[distance_transform_edt(~ok) > 4] = 128
    Image.fromarray(np.stack([v, ok * np.uint8(255), v * 0], -1)).save(IMG / 'warm.webp', lossless=True, method=6)


def one(n=145):
    t = Transformer.from_crs('+proj=spilhaus +R=1 +type=crs', '+proj=longlat +R=1 +type=crs', always_xy=True)
    f = Transformer.from_crs('+proj=longlat +R=1 +type=crs', '+proj=spilhaus +R=1 +type=crs', always_xy=True)
    lo, la = np.meshgrid(np.linspace(-180, 180, 721), np.linspace(-90, 90, 361))
    x, y = f.transform(lo, la); half = np.nanmax(np.abs(np.where(np.isfinite(x), x, 0)))
    s = np.linspace(-1, 1, n) * half * .9995
    X, Y = np.meshgrid(s, -s)
    lon, lat = t.transform(X, Y)
    print('half the width of the map, in radii of the globe', half, 'points missing', (~np.isfinite(lon)).sum())
    lo, la = np.radians(lon), np.radians(lat)
    # nothing is worked out in the very corners: these stay at 0, and the page leaves them out
    ok = np.isfinite(lo); lo, la = np.where(ok, lo, 0), np.where(ok, la, 0)
    P = np.stack([np.cos(la) * np.cos(lo), np.sin(la), -np.cos(la) * np.sin(lo)], -1) * ok[..., None]
    (P * 32767).round().astype('<i2').tofile(DATA / 'one.bin')


def trench():
    a = np.load(KEEP / 'trench.npy')
    a = (a[::2, ::2] + a[1::2, ::2] + a[::2, 1::2] + a[1::2, 1::2]) / 4
    print('trench', a.shape, a.min(), a.max())
    a.round().astype('<i2').tofile(DATA / 'trench.bin')


for f in sys.argv[2:] or ['floor', 'one', 'trench', 'warm']: globals()[f]()
