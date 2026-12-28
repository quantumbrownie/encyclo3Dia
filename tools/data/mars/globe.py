"""Makes three pictures for the site from open USGS files. Needs rasterio, numpy, scipy, OpenCV and Pillow.
    python3 globe.py path/to/site
img/mars_h.webp    heights of the whole of Mars. The grey values are spread unevenly, so that the plains round the old
                   shoreline get steps of about 30 m. KNOTS, also in "heights" in pages/mars.md, says what each grey means.
                   Slightly see-through where the ground is below SEA but cut off from the northern plains
img/phobos_h.png   the shape of Phobos: red x 256 + green - 32768 is the height in metres over a ball of radius 11.1 km
img/phobos.jpg     Phobos from the Viking orbiters
"""
import os, sys
import numpy as np, cv2, rasterio
from PIL import Image
from scipy.ndimage import label
from rasterio.enums import Resampling

os.environ.setdefault('GDAL_DISABLE_READDIR_ON_OPEN', 'EMPTY_DIR')
MAPS = '/vsicurl/https://asc-pds-services.s3.us-west-2.amazonaws.com/mosaic/'
IMG = sys.argv[1] + '/img/'
SEA = -2540  # metres; also in pages/mars.md
KNOTS = [[0, -8300], [30, -5500], [170, -1300], [255, 21300]]

d = rasterio.open(MAPS + 'Mars_MGS_MOLA_DEM_mosaic_global_463m.tif')
z = d.read(1, out_shape=(1024, 2048), resampling=Resampling.average).astype(float)
g = np.interp(z, [k[1] for k in KNOTS], [k[0] for k in KNOTS])
g = np.rint(g).astype('u1')
lakes, _ = label(z < SEA)
north = lakes[200, 1024]
pits = cv2.dilate(((lakes > 0) & (lakes != north)).astype('u1'), np.ones((3, 3), 'u1')) & (lakes != north)
Image.fromarray(np.dstack([g, g, g, 255 - 100 * pits.astype('u1')])).save(IMG + 'mars_h.webp', quality=88, method=6)
area = np.cos(np.radians(90 - (np.arange(1024) + .5) / 1024 * 180))[:, None]
print('share of Mars under the sea:', ((lakes == north) * area).sum() / area.sum() / 2048)

p = rasterio.open(MAPS + 'Phobos_ME_HRSC_DEM_Global_2ppd.tif').read(1).astype(np.float32)
p = cv2.GaussianBlur(np.hstack([p[:, -20:], p, p[:, :20]]), (0, 0), 1)[:, 20:-20]
p = np.rint(cv2.resize(p, (361, 181), interpolation=cv2.INTER_AREA)).astype(int)
p[:, -1] = p[:, 0] = (p[:, -1] + p[:, 0]) // 2  # the two edges are the same line on the ground
p[0], p[-1] = int(p[0].mean()), int(p[-1].mean())
v = p + 32768
Image.fromarray(np.dstack([v >> 8, v & 255, v * 0]).astype('u1')).save(IMG + 'phobos_h.png')

v = rasterio.open(MAPS + 'Phobos_Viking_Mosaic_40ppd_DLRcontrol.tif').read(1, out_shape=(1024, 2048), resampling=Resampling.average)
Image.fromarray(v).save(IMG + 'phobos.jpg', quality=82)
