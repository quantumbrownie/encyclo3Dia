"""Makes the pictures laid over two poles. Needs numpy, scipy, OpenCV, Pillow and numba.    python3 poles.py path/to/site
moon_p.webp     the Moon's south pole, lit from one side, with the ground that never sees the Sun in blue
mercury_p.webp  Mercury's north pole, from MESSENGER's pictures
Both reach REACH degrees from the pole. For the south, longitude 0 is at the top; for the north, at the bottom. 90 east is on the right."""
import sys
import cv2, numpy as np
from numba import njit, prange
from PIL import Image
from scipy.ndimage import map_coordinates
from usgs import Map

IMG = sys.argv[1] + '/img/'
REACH, N = 8., 1024


def grid(reach, n):
    g = (np.arange(n) + .5) / n * 2 - 1
    return np.meshgrid(g * reach, -g * reach)


@njit(parallel=True)
def seen(P, n, px, R, tilt, sun, A):
    """how often each point can see any of the Sun, looking A ways round"""
    E = P.shape[0]; at = (E - n) // 2; m = E / 2 - .5
    out = np.zeros((n, n), np.float32)
    for j in prange(n):
        for i in range(n):
            y, x = j + at, i + at
            h, lit = P[y, x], 0
            cx, cy = (x - m) * px / R, (y - m) * px / R
            for a in range(A):
                dx, dy = np.cos(a * 2 * np.pi / A), np.sin(a * 2 * np.pi / A)
                up = np.tan(np.radians(tilt + sun) + cx * dx + cy * dy)  # the top of the Sun at its highest in this direction
                s, hidden = 1., False
                while s < 330:
                    q, p = int(y + dy * s + .5), int(x + dx * s + .5)
                    if p < 0 or q < 0 or p >= E or q >= E: break
                    d = s * px
                    if (P[q, p] - h - d * d / 2 / R) / d > up:
                        hidden = True
                        break
                    s += max(1., s * .03)
                lit += not hidden
            out[j, i] = lit / A
    return out


# the Moon: heights to 12 degrees out, because far mountains throw shadows too
far, R = 12., 1737.4e3
Z = Map('Lunar_LRO_LOLA_Global_LDEM_118m_Mar2014.tif').box(south=-90, north=-90 + far, step=2) * .5
E = int(N * far / REACH)
X, Y = grid(far, E)
c, lon = np.hypot(X, Y), np.degrees(np.arctan2(X, Y))
P = map_coordinates(cv2.GaussianBlur(Z, (0, 0), 1), [np.clip(Z.shape[0] * (1 - c / far) - .5, 0, Z.shape[0] - 1), ((lon + 180) % 360) / 360 * Z.shape[1] - .5], order=1, mode='nearest').astype(np.float32)
P[c > far] = np.median(P)
px = 2 * np.radians(far) * R / E
dark = seen(P, N, px, R, 1.54, .27, 90) == 0  # the Moon's tilt to the Sun's path, and half the width of the Sun
at = (E - N) // 2
D, near = P[at:at + N, at:at + N], c[at:at + N, at:at + N] < REACH
print('never sunlit:', round((dark & near).sum() * (px / 1e3) ** 2), 'square km')
gy, gx = np.gradient(cv2.GaussianBlur(D, (0, 0), .7), px)
s = np.clip((.75 + 1.3 * (gx + gy) * .7) / np.sqrt(1 + gx ** 2 + gy ** 2), 0, 1.6)
k = cv2.GaussianBlur(dark.astype(np.float32), (0, 0), 1)[..., None]
rgb = np.dstack([s * 150, s * 146, s * 140]) * (1 - k) + np.array([70, 150, 255.]) * (.45 + .6 * s[..., None]) * k
Image.fromarray(rgb.clip(0, 255).astype('u1')).save(IMG + 'moon_p.webp', quality=82, method=6)

# Mercury
m = Map('Mercury_MESSENGER_MDIS_Basemap_LOI_Mosaic_Global_166m.tif')
top = REACH + .5
Z = m.box(north=90, south=90 - top, step=2)
p = np.zeros((N, N), np.float32)
for dx in (-.25, .25):
    for dy in (-.25, .25):
        X, Y = grid(REACH, N)
        X, Y = X + dx * 2 * REACH / N, Y + dy * 2 * REACH / N
        c, lon = np.hypot(X, Y), np.degrees(np.arctan2(X, -Y))
        p += map_coordinates(Z, [np.clip(c / top * Z.shape[0] - .5, 0, Z.shape[0] - 1), ((lon + 180) % 360) / 360 * Z.shape[1] - .5], order=1, mode='nearest') / 4
p = 255 * (1 - np.exp(-p / 255 * 1.25))
Image.fromarray(np.dstack([p, p * .96, p * .9]).clip(0, 255).astype('u1')).save(IMG + 'mercury_p.webp', quality=80, method=6)
