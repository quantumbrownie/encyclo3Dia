"""Run from the project folder: python3 tools/data/quantum/island.py   (needs rasterio, numpy, opencv-python-headless and pillow)
Helgoland for the Quantum mechanics page: the middle value of four clear Sentinel-2 days (10 m), and heights from the Copernicus DEM (30 m).
Writes site/img/quantum/helgoland.webp (the picture) and helgoland-height.webp (one shade a quarter of a metre, 0 is the sea)."""
import os,numpy as np,cv2,rasterio
from rasterio.vrt import WarpedVRT
from rasterio.transform import from_bounds
from rasterio.enums import Resampling
from PIL import Image
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR')
W,S,E,N=7.862,54.1655,7.932,54.2005          # about 4.55 by 3.9 km
SIZE,HS=(1120,960),(280,240)
DAYS=['2026/8/S2C_32UMF_20260814_0','2026/6/S2C_32UMF_20260605_0','2025/6/S2A_32UMF_20250602_0','2024/7/S2B_32UMF_20240720_0','2024/6/S2A_32UMF_20240625_0']
def read(u,size,how):
    with rasterio.open(u) as d,WarpedVRT(d,crs='EPSG:4326',transform=from_bounds(W,S,E,N,*size),width=size[0],height=size[1],resampling=how) as v:return v.read().astype(np.float32)
P=[read(f'https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/32/U/MF/{d}_L2A/TCI.tif',SIZE,Resampling.cubic) for d in DAYS]
a=np.median(np.stack(P),0).transpose(1,2,0)
h=read('https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N54_00_E007_00_DEM/Copernicus_DSM_COG_10_N54_00_E007_00_DEM.tif',HS,Resampling.cubic_spline)[0]
print('heights',h.min(),h.max(),'colours',a.min((0,1)),a.max((0,1)))
a=255*np.clip((a-12)/200,0,1)**.8
soft=cv2.GaussianBlur(a,(0,0),2.2);a=np.clip(a+.7*(a-soft),0,255)
Image.fromarray(a.astype(np.uint8)).save('site/img/quantum/helgoland.webp',quality=84,method=6)
Image.fromarray(np.clip(h*4,0,255).round().astype(np.uint8)).save('site/img/quantum/helgoland-height.webp',lossless=True)
