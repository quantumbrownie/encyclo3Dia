"""Makes site/img/earth/green.webp: how green the land was in each month of 2025. Needs numpy, netCDF4 and pillow.
    python3 green.py [folder for downloads]. It reads about 6 GB and keeps only the monthly maps.

The picture is 12 maps in a column, January at the top. Each is 1080 by 540 squares of a third of a degree, from 90 N, 180 W.
The value is 250 times the vegetation index (NDVI), and 0 for water and where the Sun was too low to measure it.
Data: NOAA Climate Data Record of NDVI, from the VIIRS camera on the NOAA-20 satellite. The greenest of eight days in each month is used, because clouds hide the ground and make it look less green."""
import re, sys, tempfile, urllib.request, warnings
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import netCDF4, numpy as np
from PIL import Image

BUCKET = 'https://noaa-cdr-ndvi-pds.s3.amazonaws.com/'
KEEP = Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/green'); KEEP.mkdir(exist_ok=True)
OUT = Path(__file__).resolve().parents[3] / 'site/img/earth/green.webp'
DAYS = (2, 6, 10, 14, 18, 22, 25, 28)


def get(u):
    for i in range(6):
        try: return urllib.request.urlopen(u, timeout=120).read()
        except Exception:
            if i == 5: raise


def one(day):
    file = KEEP / f'{day}.npy'
    if not file.exists():
        k = re.findall('<Key>([^<]+)', get(f'{BUCKET}?list-type=2&prefix=data/2025/VIIRS-Land_v001_JP113C1_NOAA-20_{day}').decode())
        if not k: return None
        n = netCDF4.Dataset('x', memory=get(BUCKET + k[0]))
        v = np.ma.filled(n['NDVI'][0], np.nan).astype('f4')
        v[(v < -.2) | (v > 1)] = np.nan
        np.save(file, v)
    return file


if __name__ == '__main__':
    maps = []
    with ProcessPoolExecutor(6) as pool:
        got = list(pool.map(one, [f'2025{m:02}{d:02}' for m in range(1, 13) for d in DAYS]))
    for m in range(12):
        a = np.stack([np.load(f) for f in got[m * 8:m * 8 + 8] if f])
        with warnings.catch_warnings():
            warnings.simplefilter('ignore')
            best = np.sort(np.where(np.isfinite(a), a, -1), 0)[-2]  # the second greenest, so that one bad day can't decide
            best[best < -.5] = np.nan
            # 0.05 to a third of a degree: 3600 by 7200 to 540 by 1080
            y = np.minimum(539, np.arange(3600) * 540 // 3600); x = np.arange(7200) * 1080 // 7200
            s = np.zeros((540, 1080)); c = np.zeros((540, 1080)); ok = np.isfinite(best); Y, X = np.meshgrid(y, x, indexing='ij')
            np.add.at(s, (Y[ok], X[ok]), best[ok]); np.add.at(c, (Y[ok], X[ok]), 1)
        g = np.where(c > 8, s / np.maximum(c, 1), 0)
        maps.append(np.clip(g * 250, 0, 255).round().astype('u1'))
        print(m + 1, (maps[-1] > 0).mean().round(3), flush=True)
    Image.fromarray(np.concatenate(maps)).save(OUT, quality=80, method=6)
    print(OUT.stat().st_size // 1000, 'kB')
