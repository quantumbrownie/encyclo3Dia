"""Telescope pictures of galaxies for the Galaxy page. Makes the webp files in site/img/cosmos that aren't maps of the sky (those are from sky.py).
Get these into one folder and pass it as the argument. Needs numpy, scipy and pillow.
  https://storage.noirlab.edu/media/archives/images/large/<name>.jpg for gemini0607a, noao-ngc1300, noirlab2416a, noirlab2521bp, noirlab2612a
  hudf.jpg, https://images-assets.nasa.gov/image/GSFC_20171208_Archive_e001061/GSFC_20171208_Archive_e001061~orig.jpg
Each galaxy is cut out, cleared of the glow of the sky and faded to black at its edge, because the site adds its light to what is behind."""
import os, sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, zoom
Image.MAX_IMAGE_PIXELS = None
src = sys.argv[1]
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../site/img/cosmos'); os.makedirs(out, exist_ok=True)
# file, middle and half-width of the cut as shares of the picture's width, size in pixels, sky level to take away, brightness, where the fade starts (share of the half-width)
P = {
  'm74': ('gemini0607a', .485, .47, .485, 1280, .03, 1.1, .74),
  'n1300': ('noao-ngc1300', .5, .515, .46, 720, .17, 1.35, .72),
  'n4449': ('noirlab2416a', .5, .5, .5, 720, .12, 1.15, .62),
  'n4261': ('noirlab2521bp', .642, .562, .155, 560, .3, 1.5, .4),
  'm104': ('noirlab2612a', .505, .315, .15, 720, .27, 1.5, .4),
}
for name, (f, cx, cy, half, px, sky, gain, fade) in P.items():
    m = Image.open(f'{src}/{f}.jpg').convert('RGB'); w = m.width; h = int(half * w); x, y = int(cx * w), int(cy * w)
    m = np.asarray(m.crop((x - h, y - h, x + h, y + h)).resize((px, px), Image.LANCZOS)).astype('f4') / 255
    u = (np.arange(px) + .5) / px * 2 - 1; r = np.hypot(*np.meshgrid(u, u)); e = np.clip((1 - r) / (1 - fade), 0, 1); e = e * e * (3 - 2 * e)
    m = np.clip((m - sky) * gain, 0, 1) * e[..., None]
    Image.fromarray((m * 255).round().astype('u1')).save(f'{out}/{name}.webp', quality=84, method=6); print(name, os.path.getsize(f'{out}/{name}.webp') // 1024, 'KB')
if os.path.exists(f'{src}/hudf.jpg'):
    m = Image.open(f'{src}/hudf.jpg').convert('RGB'); s = min(m.size); m = m.crop(((m.width - s) // 2, (m.height - s) // 2, (m.width + s) // 2, (m.height + s) // 2)).resize((1400, 1400), Image.LANCZOS)
    m.save(f'{out}/hudf.webp', quality=80, method=6); print('hudf', os.path.getsize(f'{out}/hudf.webp') // 1024, 'KB')
