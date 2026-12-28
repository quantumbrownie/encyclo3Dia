"""Makes the maps of Mercury, Venus and the Moon in site/img from open USGS files. Needs numpy, OpenCV and Pillow.
    python3 maps.py path/to/site venus_atmosphere.jpg
Downloads several gigabytes, so it takes a while the first time. What it needs from them is kept in this folder.
*_h.webp        heights. HEIGHTS, also in each page, says how many metres each grey means
mercury_n.jpg   slopes, stretched so that they show from afar
mercury.jpg     pictures from MESSENGER, with a little of the real colour
mercury_c.webp  the same ground with its faint colours turned up
venus_s.webp    Magellan's radar map, coloured by the USGS
venus.jpg       the cloud tops, from the Solar System Scope picture given as the second argument"""
import os, sys
import cv2, numpy as np
from PIL import Image
from usgs import Map

IMG = sys.argv[1] + '/img/'
HEIGHTS = {'moon': [[0, -9200], [60, -4200], [170, 2000], [255, 10800]], 'mercury': [[0, -5600], [60, -2200], [190, 1500], [255, 4500]], 'venus': [[0, -3000], [110, 300], [190, 2200], [255, 11600]]}
blur = lambda a, s: cv2.GaussianBlur(a.astype(np.float32), (0, 0), s)
small = lambda a, w, h: cv2.resize(a, (w, h), interpolation=cv2.INTER_AREA)


def kept(name, file, step):
    if not os.path.exists(name + '.npy'):
        np.save(name + '.npy', Map(file).box(step=step))
    return np.load(name + '.npy').squeeze().astype(np.float32)


def write(name, a, quality):
    Image.fromarray(a.clip(0, 255).astype('u1')).save(IMG + name, quality=quality, **({'method': 6} if name.endswith('webp') else {}))


def heights(name, z):
    g = np.rint(np.interp(small(z, 2048, 1024), [k[1] for k in HEIGHTS[name]], [k[0] for k in HEIGHTS[name]]))
    write(name + '_h.webp', np.dstack([g] * 3), 88)
    print(name, 'heights', z.min(), z.max())


def slopes(name, z, radius, stretch):
    z = small(z, 2048, 1024)
    z = np.hstack([z[:, -1:], z, z[:, :1]])
    la, px = np.radians(90 - (np.arange(1024) + .5) / 1024 * 180), np.pi * radius / 1024
    gx = (z[:, 2:] - z[:, :-2]) / 2 / (px * np.maximum(np.cos(la), .12))[:, None]
    gy = np.gradient(z, axis=0)[:, 1:-1] / px
    n = np.dstack([-gx * stretch, gy * stretch, np.ones_like(gx)])
    write(name + '_n.jpg', np.rint(n / np.linalg.norm(n, axis=2, keepdims=True) * 127.5 + 127.5), 88)


heights('moon', kept('moon_dem', 'Lunar_LRO_LOLA_Global_LDEM_118m_Mar2014.tif', 16) * .5)

z = kept('merc_dem', 'Mercury_Messenger_USGS_DEM_Global_665m_v2.tif', 4) * .5
z = np.roll(z, z.shape[1] // 2, 1)  # this map has longitude 180 in the middle
heights('mercury', z)
slopes('mercury', z, 2439400, 6)
b = small(kept('merc_bdr', 'Mercury_MESSENGER_MDIS_Basemap_BDR_Mosaic_Global_166m.tif', 20), 4096, 2048)
e = small(kept('merc_enh', 'Mercury_MESSENGER_MDIS_Basemap_EnhancedColor_Mosaic_Global_665m.tif', 5), 4096, 2048)
# fine detail from one map, and how bright each area is from the other, which was put together more evenly
near = blur(b, 40) + 8
fine = np.clip((b + 8) / near, .35, 2.4) ** .62 * (near / np.median(near)) ** .6
light = e.mean(2) + 12
known = np.clip(light / 60, 0, 1)
area = np.clip(light / np.median(light), .4, 2.2) ** .45 * known + 1 - known
pole = np.clip((np.abs(90 - (np.arange(2048) + .5) / 2048 * 180)[:, None] - 82) / 6, 0, 1)
o = fine * area ** .8
o = o * (1 - pole) + np.clip(o, .62, 1.5) * pole
o = 255 * (1 - np.exp(-o / np.median(o) * 150 / 255 * 1.35))
tint = blur((e[..., 0] - e[..., 2]) / 255, 3)[..., None] * np.array([12, 2, -14.]) * (1 - pole[..., None])
write('mercury.jpg', np.dstack([o * 1.03, o * .985, o * .93]) + tint, 80)
gap = blur(e.sum(2) < 30, 2)
fill = np.dstack([blur(e[..., i] * (1 - gap), 12) / np.maximum(blur(1 - gap, 12), .02) for i in range(3)])
k = np.clip(gap * 2, 0, 1)[..., None]
c = e * (1 - k) + fill * k
grey = c.mean(2, keepdims=True)
Image.fromarray((grey + (c - grey) * .85).clip(0, 255).astype('u1')).resize((3072, 1536), Image.BICUBIC).save(IMG + 'mercury_c.webp', quality=76, method=6)

v = small(kept('ven_dem', 'Venus_Magellan_Topography_Global_4641m_v02.tif', 2), 2048, 1024)
gap = cv2.dilate((np.abs(v) < 1).astype('u1'), np.ones((3, 3), 'u1'))  # strips that Magellan missed are filled in smoothly
part = lambda s: blur(v * (1 - gap), s) / np.maximum(blur(1. - gap, s), 1e-3)
w = np.clip(blur(1. - gap, 9) * 4, 0, 1)
heights('venus', np.where(gap > 0, part(9) * w + part(45) * (1 - w), v))
write('venus_s.webp', kept('ven_col', 'Venus_Magellan_C3-MDIR_Colorized_Global_Mosaic_4641m.tif', 2), 72)
Image.open(sys.argv[2]).convert('RGB').save(IMG + 'venus.jpg', quality=82)
