"""Downloads and averages what make.py needs. Needs numpy, h5py, pillow and scipy.
    python3 get.py [folder]
floor.npy   heights of the land and the sea floor for the whole world, every 0.0879 degrees, from the open terrain tiles on AWS. Under the sea these are NOAA's ETOPO1.
warm.npy    how much warmer the top of the sea was in 2016 to 2025 than in 1982 to 1991, from three days of each month in NOAA's OISST v2.1, about 1 GB of files."""
import io, sys, urllib.request
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
from pathlib import Path
import h5py, numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates

KEEP = Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/ocean'); KEEP.mkdir(exist_ok=True)
TILES = 'https://elevation-tiles-prod.s3.amazonaws.com/terrarium/'
SST = 'https://noaa-cdr-sea-surface-temp-optimum-interpolation-pds.s3.amazonaws.com/data/v2.1/avhrr/'


def get(u):
    for i in range(6):
        try: return urllib.request.urlopen(u, timeout=60).read()
        except Exception:
            if i == 5: raise


def tiles(z, xs, ys):
    """a block of terrain tiles as heights in metres"""
    def one(q):
        a = np.asarray(Image.open(io.BytesIO(get(f'{TILES}{z}/{q[0]}/{q[1]}.png'))).convert('RGB')).astype('f4')
        return a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    with ThreadPoolExecutor(24) as p: got = list(p.map(one, [(x, y) for y in ys for x in xs]))
    n = len(xs)
    return np.concatenate([np.concatenate(got[i * n:i * n + n], 1) for i in range(len(ys))])


def flat(m, z, lat, lon, x0=0, y0=0):
    """the tiles are in Web Mercator: read them at these latitudes and longitudes"""
    n = 256 * 2 ** z
    x = (lon + 180) / 360 * n - .5 - x0 * 256
    s = np.sin(np.radians(np.clip(lat, -85.05, 85.05)))
    y = (.5 - np.log((1 + s) / (1 - s)) / (4 * np.pi)) * n - .5 - y0 * 256
    return map_coordinates(m, [y, x], order=1, mode='nearest')


def world():
    m = tiles(4, range(16), range(16))
    lat, lon = np.meshgrid(90 - (np.arange(2048) + .5) * 180 / 2048, -180 + (np.arange(4096) + .5) * 360 / 4096, indexing='ij')
    np.save(KEEP / 'floor.npy', flat(m, 4, lat, lon).astype('f4'))


def trench():
    """the Mariana Trench round the Challenger Deep: 9.6 to 14.2 N, 139.4 to 145.4 E"""
    z = 8; xs, ys = range(227, 232), range(117, 122)
    m = tiles(z, xs, ys)
    lat, lon = np.meshgrid(np.linspace(14.2, 9.6, 460), np.linspace(139.4, 145.4, 600), indexing='ij')
    np.save(KEEP / 'trench.npy', flat(m, z, lat, lon, xs[0], ys[0]).astype('f4'))


def day(q):
    """one day's sea temperatures, and nothing where there is land or ice"""
    y, m, d = q
    f = h5py.File(io.BytesIO(get(f'{SST}{y}{m:02}/oisst-avhrr-v02r01.{y}{m:02}{d:02}.nc')))
    v, ice = f['sst'][0, 0], f['ice'][0, 0]
    return np.where((v == -999) | (ice > 0), np.nan, v * .01).astype('f4')


def total(q):
    s = c = 0
    for d in q:
        a = day(d); ok = np.isfinite(a); s = s + np.where(ok, a, 0).astype('f8'); c = c + ok
    return s, c


def warm():
    def mean(years):
        with ProcessPoolExecutor(12) as p:
            got = list(p.map(total, [[(y, m, d) for d in (5, 15, 25)] for y in years for m in range(1, 13)]))
        s, c = sum(g[0] for g in got), sum(g[1] for g in got)
        return np.where(c > 300, s / np.maximum(c, 1), np.nan)
    a, b = mean(range(1982, 1992)), mean(range(2016, 2026))
    np.save(KEEP / 'warm.npy', (b - a).astype('f4'))
    w = np.cos(np.radians(-89.875 + np.arange(720) * .25))[:, None] * np.isfinite(b - a)
    print('average warming', np.nansum((b - a) * w) / w.sum(), 'share warmer', (w * (np.nan_to_num(b - a) > 0)).sum() / w.sum())


if __name__ == '__main__':
    for f in (world, trench, warm):
        if not (KEEP / {'world': 'floor.npy', 'trench': 'trench.npy', 'warm': 'warm.npy'}[f.__name__]).exists(): f(); print(f.__name__, flush=True)
