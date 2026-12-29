"""Works out how to bring the close-up satellite photos to the colours of the globe, and saves it as site/img/earth/photo_tone.webp.
Run: python3 make.py <working folder>. It downloads 128 small overview tiles from EOX the first time.
The picture is three maps of the world on top of each other: how to change red, green and blue on land; the colour of the sea; and where there is sea."""
import concurrent.futures as cf, os, subprocess, sys
import numpy as np
from PIL import Image

work = sys.argv[1]
img = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'site', 'img', 'earth')
os.makedirs(work, exist_ok=True)

def get(a):
    x, y = a; f = f'{work}/{x}_{y}.jpg'
    if not os.path.exists(f):
        subprocess.run(['curl', '-sf', '--retry', '3', '-m', '40', '-o', f, f'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless/default/WGS84/3/{y}/{x}.jpg'], check=True)
    return x, y, np.asarray(Image.open(f).convert('RGB'))

W, H = 4096, 2048
eox = np.zeros((H, W, 3), np.float32)
with cf.ThreadPoolExecutor(6) as p:
    for x, y, a in p.map(get, [(x, y) for x in range(16) for y in range(8)]): eox[y*256:y*256+256, x*256:x*256+256] = a

load = lambda f: np.asarray(Image.open(f'{img}/{f}').convert('RGB').resize((W, H)), np.float32)
ss = lambda x, a, b: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))
relief, ground = load('relief.jpg'), load('land_colour.jpg')
# the same mix as the globe's own shader: see homeMat in site/models.js
land = (1-ss((relief[..., 2]-relief[..., 0])/255, .14, .21))[..., None]
globe = relief*(1-land)+ground*land
sea = ((eox[..., 0] < 50) & (eox[..., 2]-eox[..., 0] > 18) & (eox[..., 2]-eox[..., 1] > 8)).astype(np.float32)

half = lambda a: (a[::2, ::2]+a[1::2, ::2]+a[::2, 1::2]+a[1::2, 1::2])/4
def blur(a, s):
    r = int(s*3+1); k = np.exp(-.5*(np.arange(-r, r+1)/s)**2); k /= k.sum()
    b = np.concatenate([a[:, -r:], a, a[:, :r]], 1); a = sum(k[i]*b[:, i:i+a.shape[1]] for i in range(2*r+1))
    b = np.concatenate([a[:1]]*r+[a]+[a[-1:]]*r); return sum(k[i]*b[i:i+a.shape[0]] for i in range(2*r+1))
def mean(a, w, S):
    """the average of a where w is 1, over the smallest neighbourhood that has any"""
    out = got = 0
    for s in S:
        n = blur(half(w[..., None]), s); v = blur(half(a*w[..., None]), s)/np.maximum(n, 1e-6)
        t = np.clip(n/.15, 0, 1)*(1-got); out = out+v*t; got = got+t
    return np.where(got > 1e-3, out/np.maximum(got, 1e-3), 0), got

S = (1.2, 4, 14, 45)
dry = (1-sea)*(land[..., 0] > .5)
(have, got), (want, _) = mean(eox, dry, S[:2]), mean(globe, dry, S[:2])
a, b = np.clip(have, 4, 254)/255, np.clip(want, 4, 254)/255
# below 128: tones down, the brighter the more, so that a town in a washed-out desert keeps its own colour. Above: raise to the power 1-(value-128)/254, which lifts the dark parts and keeps white white
down, up = 128*np.clip(1-(1-b/a)/a, 0, 1), 128+254*(1-np.clip(np.log(b)/np.log(a), .5, 1))
tone = np.where(b < a, down, up)*got+170*(1-got)  # far from land, lift all colours alike
water = mean(globe, sea*(land[..., 0] < .5), S)[0]
near = blur(half(np.maximum(sea, 1-land[..., 0])[..., None]), 1.1)
near = np.repeat(near*255, 3, 2)
out = np.concatenate([tone, water, near]).clip(0, 255).round().astype(np.uint8)
f = f'{img}/photo_tone.webp'; Image.fromarray(out).save(f, quality=82, method=6)
print(out.shape, os.path.getsize(f)//1024, 'KB')
