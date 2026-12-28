"""Makes site/img/earth/fires.png: where a satellite saw fires on the 15th of each month of 2026.
Needs numpy, h5py and pillow. Run from anywhere: python3 spots.py [folder for downloads]. It reads about 15 GB and keeps only the fires.

The picture is 12 maps in a column, January at the top. Each is 1440 by 720 squares of a quarter of a degree, from 90 N, 180 W.
The value is 36 times the base-10 logarithm of (1 + the total power of the fires in the square, in megawatts), and 0 where there were none.
Data: VIIRS Active Fires (I-band), NOAA-20 satellite, NOAA. Known gas flares, volcanoes, solar farms and hot roofs are left out, with a persistent hot spot within 1 km."""
import io, re, sys, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import h5py, numpy as np
from PIL import Image

BUCKET = 'https://noaa-nesdis-n20-pds.s3.amazonaws.com/'
KEEP = Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/fires'); KEEP.mkdir(exist_ok=True)
OUT = Path(__file__).resolve().parents[3] / 'site/img/earth/fires.png'

def get(u):
    for i in range(5):
        try: return urllib.request.urlopen(u, timeout=60).read()
        except Exception:
            if i == 4: raise

def keys(day):
    more, out = '', []
    while more is not None:
        x = get(f'{BUCKET}?list-type=2&prefix=VIIRS_EFIRE_VIIRSI_EDR/{day}/{more}').decode()
        out += re.findall('<Key>([^<]+)', x)
        t = re.search('<NextContinuationToken>([^<]+)', x)
        more = '&continuation-token=' + urllib.parse.quote(t[1]) if t else None
    return out

def fires(key):
    f = h5py.File(io.BytesIO(get(BUCKET + key)))
    if not f['FP_Latitude'].size: return np.zeros((0, 5), 'f4')
    return np.stack([f[k][:].astype('f4') for k in ('FP_Latitude', 'FP_Longitude', 'FP_FireRadiativePower', 'FP_PersistentAnomalyCategory', 'FP_Confidence')], 1)

maps = []
for m in range(1, 13):
    day, file = f'2026/{m:02}/15', KEEP / f'{m:02}.npy'
    if not file.exists():
        with ThreadPoolExecutor(24) as pool: np.save(file, np.concatenate(list(pool.map(fires, keys(day)))))
    F = np.load(file)
    F = F[(F[:, 3] <= 0) & (F[:, 2] > 0) & (np.abs(F[:, 0]) <= 90)]
    g = np.zeros((720, 1440))
    np.add.at(g, (np.minimum(719, ((90 - F[:, 0]) * 4).astype(int)), ((F[:, 1] + 180) * 4).astype(int) % 1440), F[:, 2])
    maps.append(np.minimum(255, np.ceil(36 * np.log10(1 + g))).astype('u1'))
    print(day, len(F), 'fire pixels', (g > 0).sum(), 'squares', round(F[:, 2].sum() / 1000), 'GW', flush=True)
Image.fromarray(np.concatenate(maps)).save(OUT)
print(OUT.stat().st_size // 1000, 'kB')
