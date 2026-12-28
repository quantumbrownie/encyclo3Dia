"""Makes site/data/land/tycho.json and maat-mons.json: heights and a picture of the ground, from open USGS maps.
Needs numpy, OpenCV and Pillow.    python3 ground.py path/to/site
The file format is described at the top of site/land.js."""
import base64, io, json, os, sys
import cv2, numpy as np
from PIL import Image
from usgs import Map

SITE = sys.argv[1]
blur = lambda a, s: cv2.GaussianBlur(a, (0, 0), s)


def kept(name, make):
    """downloads take about a minute, so they're kept in this folder"""
    f = name + '.npy'
    if not os.path.exists(f):
        np.save(f, make())
    return np.load(f)


def save(name, box, z, q, rgb):
    h = np.rint(z / q).astype(int)
    out = bytearray()
    d = np.diff(h.ravel(), prepend=0)
    for v in np.where(d < 0, -2 * d - 1, 2 * d).tolist():  # differences, zigzag, 7 bits to a byte
        while v > 127:
            out.append(v & 127 | 128)
            v >>= 7
        out.append(v)
    b = io.BytesIO()
    Image.fromarray(rgb.clip(0, 255).astype('u1')).save(b, 'WEBP', quality=80, method=6)
    s = json.dumps({'box': box, 'w': h.shape[1], 'h': h.shape[0], 'q': q, 'z': base64.b64encode(out).decode(), 'map': base64.b64encode(b.getvalue()).decode()}, separators=(',', ':'))
    open(f'{SITE}/data/land/{name}.json', 'w').write(s)
    print(name, h.shape, rgb.shape, 'heights', z.min(), z.max(), len(s) // 1000, 'kB')


def under(file, box, w, h):
    """the same patch of the globe's own map, so that the edges match it"""
    g = np.asarray(Image.open(f'{SITE}/img/{file}').convert('RGB')).astype(np.float32)
    H, W = g.shape[:2]
    X, Y = np.meshgrid(box[0] + (np.arange(w) + .5) / w * (box[2] - box[0]), box[3] - (np.arange(h) + .5) / h * (box[3] - box[1]))
    return cv2.remap(g, ((X + 180) / 360 * W - .5).astype(np.float32), ((90 - Y) / 180 * H - .5).astype(np.float32), cv2.INTER_CUBIC)


def ground(name, box, heights, metres, picture, steps, globe, size, q, tidy=0, radar=False):
    z = kept(name + '_z', lambda: Map(heights).box(*box, step=steps[0])) * metres
    v = kept(name + '_p', lambda: Map(picture).box(*box, step=steps[1])).astype(np.float32)
    if tidy:  # single wrong points first, then the grain
        m = cv2.medianBlur(cv2.medianBlur(z.astype(np.float32), 5), 5)
        z = blur(np.where(abs(z - m) > 700, m, z), tidy)
    z = cv2.resize(z, size, interpolation=cv2.INTER_AREA if size[0] <= z.shape[1] else cv2.INTER_CUBIC)
    g = under(globe, box, v.shape[1], v.shape[0])
    if radar:  # the fine radar picture, in the colours that the globe has for the same brightness
        near = cv2.medianBlur(cv2.medianBlur(v, 5), 5)  # thin lines without data
        v = np.where(cv2.erode(v, np.ones((3, 3))) < near * .35, near, v).astype(np.float32)
        order = lambda a: np.argsort(np.argsort(a.ravel())) / a.size
        tone = g.reshape(-1, 3)[np.argsort(g.sum(2).ravel())]
        tone = np.array([t.mean(0) for t in np.array_split(tone, 256)])
        c = tone[np.minimum(order(v) * len(tone), len(tone) - 1).astype(int)].reshape(g.shape)
    else:
        wide = v.shape[1] / 14
        c = blur(g, wide / 5) * np.clip(v / blur(v, wide), .1, 1.9)[..., None] ** .8
        c = 255 * (1 - np.exp(-c / 255 * 1.05))  # keeps the brightest slopes from turning plain white
        c *= (blur(g, wide) / blur(c, wide))  # as bright as the globe around it
    save(name, box, z, q, c)


ground('tycho', [-16.4, -46.9, -6.4, -39.7], 'Lunar_LRO_LOLA_Global_LDEM_118m_Mar2014.tif', .5,
       'Lunar_LRO_LROC-WAC_Mosaic_global_100m_June2013.tif', (2, 2), 'moon.jpg', (640, 460), 4)
ground('maat-mons', [-172.4, -6, -158.4, 7], 'Venus_Magellan_Topography_Global_4641m_v02.tif', 1,
       'Venus_Magellan_LeftLook_mosaic_global_225m.tif', (1, 4), 'venus_s.webp', (420, 390), 5, tidy=1.2, radar=True)
