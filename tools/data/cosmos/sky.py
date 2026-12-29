"""Maps of the oldest light, made ready to lie on a ball. Makes cmb.webp, wmap.webp, cobe.webp and radio.webp in site/img/cosmos.
Run: python3 sky.py <folder>, which needs numpy, scipy, pillow and healpy, and in that folder:
  planck/0.fits to 191.fits   https://alasky.cds.unistra.fr/PLANCK/R2/COM_CMB_IQU-smica-field-Int_2048_R2.00/Norder2/Dir0/Npix<n>.fits
  wk/0.fits to 767.fits       https://alasky.cds.unistra.fr/WMAP9yr/WMAPK9yr/Norder3/Dir0/Npix<n>.fits
  wmap.png, cobe.png          WMAP_2012.png and COBE_cmb_fluctuations.png from Wikimedia Commons

Each picture is the whole sky in galactic coordinates: longitude 180 to -180 from left to right as seen from inside, latitude 90 to -90 from top to bottom.
Grey 128 is the average. In cmb and wmap each step of grey is 2.4 millionths of a degree, and cobe only shows warmer and cooler. radio is the glow of the Milky Way at 23 GHz, on a squeezed scale."""
import os, sys, warnings
import numpy as np, healpy as hp
from PIL import Image
warnings.filterwarnings('ignore')
src = sys.argv[1]
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../site/img/cosmos'); os.makedirs(out, exist_ok=True)

def tiles(folder, order, w):
    """join the tiles into one HEALPix map, nested"""
    n = np.arange(w * w); bits = int(np.log2(w)); x = np.zeros_like(n); y = np.zeros_like(n)
    for b in range(bits): x |= (n >> 2 * b & 1) << b; y |= (n >> 2 * b + 1 & 1) << b
    m = np.empty(12 * 4**order * w * w, 'f4')
    for i in range(12 * 4**order):
        with open(f'{src}/{folder}/{i}.fits', 'rb') as f: raw = f.read()
        end = raw.index(b'END' + b' ' * 77); at = (end // 2880 + 1) * 2880
        m[i * w * w:(i + 1) * w * w] = np.frombuffer(raw, '>f4', w * w, at).reshape(w, w)[ROW(x, y, w), COL(x, y, w)]
    return m
ROW, COL = (lambda x, y, w: w - 1 - x), (lambda x, y, w: y)
if __name__ == '__main__' and '--turn' in sys.argv:  # which way round are the tiles? The right one has no seams
    for name, R, K in [('x,y', lambda x, y, w: x, lambda x, y, w: y), ('y,x', lambda x, y, w: y, lambda x, y, w: x), ('-x,y', lambda x, y, w: w - 1 - x, lambda x, y, w: y), ('x,-y', lambda x, y, w: x, lambda x, y, w: w - 1 - y), ('-y,x', lambda x, y, w: w - 1 - y, lambda x, y, w: x), ('y,-x', lambda x, y, w: y, lambda x, y, w: w - 1 - x), ('-x,-y', lambda x, y, w: w - 1 - x, lambda x, y, w: w - 1 - y), ('-y,-x', lambda x, y, w: w - 1 - y, lambda x, y, w: w - 1 - x)]:
        ROW, COL = R, K; m = np.log(np.clip(tiles('wk', 3, 64), .01, None)); n = np.arange(len(m)); nb = hp.get_all_neighbours(512, n, nest=True)[int(sys.argv[-1])]; ok = (nb >= 0) & (nb // 4096 != n // 4096)
        print(name, np.nanmean(np.abs(m[ok] - m[nb[ok]])))
    sys.exit()

def flat(w):
    h = w // 2; lo = 180 - (np.arange(w) + .5) / w * 360; la = 90 - (np.arange(h) + .5) / h * 180
    return np.meshgrid(lo, la)
def save(name, v, q):
    Image.fromarray(np.clip(np.round(v), 0, 255).astype('u1')).save(f'{out}/{name}.webp', quality=q, method=6); print(name, os.path.getsize(f'{out}/{name}.webp') // 1024, 'KB')
lo, la = flat(2048)
p = tiles('planck', 2, 256); p = np.nan_to_num(p, nan=0) * 1e6; print('Planck: spread', p.std(), 'millionths of a degree')
save('cmb', 128 + hp.get_interp_val(p, lo, la, nest=True, lonlat=True) / 2.4, 72)
lo, la = flat(1024)
k = tiles('wk', 3, 64); print('WMAP at 23 GHz, mK:', np.percentile(k, [1, 50, 99, 100]))
k = hp.get_interp_val(np.nan_to_num(k), lo, la, nest=True, lonlat=True); save('radio', 255 * np.clip(np.arcsinh(np.maximum(k, 0) / .15) / np.arcsinh(60 / .15), 0, 1), 85)

def oval(name):
    """where each direction is on an oval (Mollweide) picture"""
    m = np.asarray(Image.open(f'{src}/{name}').convert('RGB')).astype('f4'); h, w = m.shape[:2]; t = np.radians(la); f = np.pi * np.sin(t)
    for _ in range(60): t = t - (2 * t + np.sin(2 * t) - f) / np.maximum(2 + 2 * np.cos(2 * t), 1e-3) * .8
    x = w / 2 * (1 - lo / 180 * np.cos(t) * .997); y = h / 2 * (1 - np.sin(t) * .997)
    return m[np.clip(y, 0, h - 1).astype(int), np.clip(x, 0, w - 1).astype(int)]
def undo(c, scale):
    """from the colours of a picture back to numbers from -1 to 1"""
    s = np.array(scale, 'f4'); u = np.linspace(0, len(s) - 1, 200); S = np.stack([np.interp(u, np.arange(len(s)), s[:, j]) for j in range(3)], 1)
    d = ((c[:, :, None] - S[None, None]) ** 2).sum(-1) if c.size < 3e5 else np.stack([((c - q) ** 2).sum(-1) for q in S], -1)
    return d.argmin(-1) / 199 * 2 - 1
# both pictures are coloured, so the numbers are read back from their colour scales. COBE's has thin lines drawn over it, which the smoothing hides
WMAP = [(33, 6, 98), (8, 42, 112), (0, 90, 168), (0, 141, 204), (0, 161, 199), (0, 160, 156), (0, 146, 65), (60, 160, 10), (246, 222, 0), (235, 120, 10), (213, 19, 19)]
COBE = [(0, 190, 255), (0, 120, 255), (60, 40, 255), (174, 0, 255), (255, 0, 235), (255, 0, 126), (255, 0, 0)]
from scipy.ndimage import gaussian_filter, median_filter
save('wmap', 128 + gaussian_filter(undo(oval('wmap.png'), WMAP), .8, mode='wrap') * 200 / 2.4, 80)
c = median_filter(undo(oval('cobe.png'), COBE), 13, mode='wrap'); save('cobe', 128 + gaussian_filter(c, 6, mode='wrap') * 110, 80)
