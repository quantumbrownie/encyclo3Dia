"""Downloads what make.py needs, cutting only the parts wanted out of large USGS files. Needs rasterio, pyproj and numpy.
    python3 get.py
"""
import os
import numpy as np, rasterio
from rasterio.warp import transform
from rasterio.windows import from_bounds

os.environ.setdefault('GDAL_DISABLE_READDIR_ON_OPEN', 'EMPTY_DIR')
MAPS = '/vsicurl/https://asc-pds-services.s3.us-west-2.amazonaws.com/mosaic/'
ARD = '/vsicurl/https://astrogeo-ard.s3.us-west-2.amazonaws.com/mars/mro/'
K = np.pi / 180 * 3396190

for name, box in {'olympus': (-144.5, 8.5, -123.1, 28.8), 'valles': (-102, -20, -26, 4)}.items():
    for kind, file in {'dem': 'Mars_MGS_MOLA_DEM_mosaic_global_463m.tif', 'clr': 'Mars_Viking_ClrMosaic_global_925m.tif'}.items():
        d = rasterio.open(MAPS + file)
        w = from_bounds(*[v * K for v in box], d.transform).round_offsets().round_lengths()
        np.save(f'{name}_{kind}.npy', d.read(window=w))

for k, pair in enumerate(['P22_009642_2216_XN_41N009W__B01_010143_2216_XN_41N009W', 'F17_042318_2208_XN_40N009W__F17_042595_2207_XN_40N009W']):
    for kind in ('dtm', 'orthoimage'):
        d = rasterio.open(f'{ARD}ctx/controlled/usgs/{pair}/{pair}_{kind}.tif')
        x, y = transform(rasterio.crs.CRS.from_proj4('+proj=longlat +R=3396190 +no_defs'), d.crs, [-9.46], [40.745])
        r, c = d.index(x[0], y[0])
        h = int(8000 / d.transform.a)
        np.save(f'face{k}_{kind}.npy', d.read(1, window=((r - h, r + h), (c - h, c + h)), boundless=True))

d = rasterio.open(ARD + 'hirise/uncontrolled/PSP_003234_2210_RED/PSP_003234_2210_RED.tif')
np.save('hirise.npy', d.read(1, out_shape=(d.height // 8, d.width // 8)))
