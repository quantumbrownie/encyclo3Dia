"""Makes site/data/land/<id>.json: real ground on Earth, from the files get.py saved in this folder. Needs numpy, OpenCV and Pillow.
    python3 make.py path/to/site grand-canyon
The file format is described at the top of site/land.js."""
import base64, io, json, sys
import numpy as np, cv2
from PIL import Image
from places import PLACES

SITE = sys.argv[1]


def pack(h):
    """whole numbers as differences, zigzag, 7 bits to a byte"""
    d = np.diff(h.ravel(), prepend=0)
    out = bytearray()
    for v in np.where(d < 0, -2 * d - 1, 2 * d).tolist():
        while v > 127:
            out.append(v & 127 | 128)
            v >>= 7
        out.append(v)
    return base64.b64encode(out).decode()


for name in sys.argv[2:]:
    p = PLACES[name]
    z = np.load(f'{name}_dem.npy')
    rgb = np.load(f'{name}_rgb.npy').astype('f4')
    # air scatters light, blue most: take off what even the darkest spots have, then lift the brightness evenly
    haze = np.percentile(rgb.reshape(-1, 3), .1, axis=0) * p.get('haze', .8)
    rgb = 255 * np.clip((rgb - haze) / (235 - haze), 0, 1) ** p.get('lift', .8)
    # snow comes out plain white, which leaves no room for light and shade on it
    if 'snow' in p:
        rgb = np.where(rgb > 110, 110 + (rgb - 110) * (p['snow'] - 110) / 145, rgb)
    # towards the edges, take on the globe's own colours, so the join with the land around doesn't show
    (W, S, E, N), (w, h) = p['box'], p['picture']
    globe = np.asarray(Image.open(f'{SITE}/img/earth/land_colour.jpg').convert('RGB')).astype('f4')
    u, v = np.meshgrid((np.arange(w) + .5) / w, (np.arange(h) + .5) / h)
    around = cv2.remap(globe, ((W + u * (E - W) + 180) / 360 * globe.shape[1] - .5).astype('f4'), ((90 - N + v * (N - S)) / 180 * globe.shape[0] - .5).astype('f4'), cv2.INTER_CUBIC) * 1.18  # the page draws its map a little brighter than this ground
    broad = cv2.GaussianBlur(rgb, (0, 0), w / 30)
    k = np.clip(1 - np.minimum(np.minimum(u, 1 - u), np.minimum(v, 1 - v) * h / w) / .16, 0, 1)
    k = k * k * (3 - 2 * k) * (cv2.resize(z, (w, h)) > .5)  # the globe's land colours say nothing about the sea
    k = cv2.GaussianBlur(k.astype('f4'), (0, 0), 4)[..., None]
    rgb = np.clip(rgb * (1 + k * (np.clip(around / broad, .4, 2.5) - 1)), 0, 255)
    b = io.BytesIO()
    Image.fromarray(rgb.astype('u1')).save(b, 'WEBP', quality=78, method=6)
    h = np.rint(z / p['step']).astype(int)
    s = json.dumps({'box': p['box'], 'w': h.shape[1], 'h': h.shape[0], 'q': p['step'], 'z': pack(h), 'map': base64.b64encode(b.getvalue()).decode()}, separators=(',', ':'))
    open(f'{SITE}/data/land/{name}.json', 'w').write(s)
    print(name, h.shape, rgb.shape, 'heights', z.min(), z.max(), len(s) // 1000, 'kB')
