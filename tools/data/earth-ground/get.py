"""Downloads what make.py needs, cutting only the parts wanted out of large files. Needs rasterio, numpy and scipy.
    python3 get.py grand-canyon
Heights: USGS 3D Elevation Program, about 10 m apart (United States only), or Copernicus DEM GLO-30, about 30 m apart (everywhere). Colour: Sentinel-2, the middle value of a few clear days, or a darker one ('pick') where small clouds are always about.
The pictures are the ones not corrected for slopes (level 1C): the corrected ones have bright and black edges along cliffs."""
import json, os, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MAX_RETRY='4', GDAL_HTTP_RETRY_DELAY='2')
import numpy as np, rasterio
from scipy.ndimage import binary_dilation
from rasterio.enums import Resampling
from rasterio.transform import from_bounds
from rasterio.vrt import WarpedVRT
from places import PLACES

USGS = '/vsicurl/https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/13/TIFF/current/{0}/USGS_13_{0}.tif'
COPERNICUS = '/vsicurl/https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_{0}_00_DEM/Copernicus_DSM_COG_10_{0}_00_DEM.tif'
BUCKET = 'gcp-public-data-sentinel-2'


def scene(square, day):
    """the colour picture of one map square on one day. day: satellite and date, such as S2C 20260610"""
    craft, date = day.split()
    zone = f'tiles/{square[:2]}/{square[2]}/{square[3:]}/{craft}_MSIL1C_{date}'
    url = f'https://storage.googleapis.com/storage/v1/b/{BUCKET}/o?fields=items/name&matchGlob={zone}*/GRANULE/*/IMG_DATA/*_TCI.jp2'
    name = json.load(urllib.request.urlopen(url))['items'][0]['name']
    # the whole picture, about 130 MB: much faster than reading parts of it from afar. Delete the folder afterwards
    file = 'pictures/' + name.split('/')[-1]
    if not os.path.exists(file):
        os.makedirs('pictures', exist_ok=True)
        urllib.request.urlretrieve(f'https://storage.googleapis.com/{BUCKET}/{name}', file + '.part')
        os.rename(file + '.part', file)
    return file


def read(url, box, size, **k):
    with rasterio.open(url) as d, WarpedVRT(d, crs='EPSG:4326', transform=from_bounds(*box, *size), width=size[0], height=size[1], resampling=Resampling.average, **k) as v:
        return v.read(masked=True)


def join(parts, trim=0):
    """neighbouring map squares into one. Pictures overlap, so the dark pixels along each one's edge can be trimmed off"""
    if trim:
        for a in parts:
            a.mask = binary_dilation(np.ma.getmaskarray(a), np.ones((1, 2 * trim + 1, 2 * trim + 1)))
    a = parts[0]
    for b in parts[1:]:
        a = np.ma.where(np.ma.getmaskarray(a), b, a)
    return a


for name in sys.argv[1:]:
    p = PLACES[name]
    with ThreadPoolExecutor(8) as x:
        # Copernicus files don't say where they end: everything outside, and the sea, is 0
        dem = [x.submit(read, COPERNICUS.format(s), p['box'], p['size'], src_nodata=0, nodata=0) if '_' in s else x.submit(read, USGS.format(s), p['box'], p['size']) for s in p['squares']]
        days = [[x.submit(lambda s, day: read(scene(s, day), p['box'], p['picture'], src_nodata=0, nodata=0), s, day) for s in p['zones']] for day in p['days']]
        z = join([f.result() for f in dem])[0]
        c = np.ma.stack([join([f.result() for f in day], 3) for day in days])
    # nanpercentile takes minutes, so only where a day is missing something
    best = np.percentile(c.data, p.get('pick', 50), axis=0).astype('f4')
    gaps = np.ma.getmaskarray(c).any(axis=0)
    if gaps.any():
        best[gaps] = np.nan_to_num(np.nanpercentile(c.astype('f4').filled(np.nan)[:, gaps], p.get('pick', 50), axis=0))
    print(name, 'heights missing', np.ma.getmaskarray(z).mean(), 'colour missing', np.ma.getmaskarray(c).mean(axis=(1, 2, 3)))
    np.save(f'{name}_dem.npy', z.filled(0 if '_' in p['squares'][0] else np.nan).astype('f4'))
    np.save(f'{name}_rgb.npy', best.astype('u1').transpose(1, 2, 0))
