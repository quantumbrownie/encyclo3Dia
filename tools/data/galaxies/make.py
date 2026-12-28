"""Telescope pictures of galaxies, made ready to lie on their discs. Makes site/img/m31.jpg, m33.jpg, lmc.jpg and smc.jpg.

Download these from https://storage.noirlab.edu/media/archives/images/large/<name>.jpg into one folder and pass it as the first argument:
noao-m31fsqblock, noao-m33_opt, noirlab2030a, noirlab2030b, noao-m87block. A second argument names one galaxy to make.

Each picture is turned so north is up, centred on the galaxy, cleared of stars in our own galaxy and of the sky glow, and faded out at the edge.
The round middle of Andromeda is taken out and printed as a list of colours, because the site draws it as a ball (see PHOTO in models.js).
M87 is a ball all through, so only its colours are printed."""
import sys, os
import numpy as np, cv2

src = sys.argv[1]
only = sys.argv[2:]
out = os.path.join(os.path.dirname(__file__), '../../../site/img')

# scale: minutes of arc across the picture. north: degrees clockwise from up. mid: the galaxy's centre, as a share of width and height.
# w: minutes of arc across the result. pa, inc, rad: the shape of the disc on the sky, and where it fades out, in minutes of arc.
G = {
 'm31': dict(f='noao-m31fsqblock', scale=162.24, north=120.3, mid=(.5, .45), w=166, px=2048, pa=38, inc=74, rad=(76, 95), star=(9, 16), sky=(.02, 1.25)),
 'm33': dict(f='noao-m33_opt', scale=57.40, north=.2, mid=(.49, .51), w=60, px=1536, pa=22.5, inc=53, rad=(29, 40), star=(9, 26), sky=(.06, 1.3), soft=.15),
 'lmc': dict(f='noirlab2030a', scale=561, north=16.9, mid=(.5, .35), w=620, px=1536, pa=0, inc=0, rad=(170, 290), star=None, sky=(.1, 1.25), soft=.2),
 'smc': dict(f='noirlab2030b', scale=318.69, north=-30.1, mid=(.53, .5), w=320, px=1280, pa=45, inc=45, rad=(120, 175), star=None, sky=(.1, 1.2)),
}
# Things that aren't part of the disc, to paint out: minutes of arc east and north of the centre, and radius. M32 beside Andromeda; bright stars in
# front of Triangulum; the star cluster NGC 362 and one star near the Small Cloud.
SPOTS = {
 'm31': [(-.5, -24.6, 4.2)],
 'm33': [(-x * .075 + 30, -y * .075 + 30, q * .075) for x, y, q in [(128, 307, 27), (185, 310, 19), (262, 250, 17), (155, 37, 13), (405, 39, 12), (479, 171, 18), (439, 617, 21), (555, 720, 15), (682, 720, 12), (152, 390, 14), (299, 155, 10), (413, 203, 11)]],
 'smc': [(50.8, 125.6, 9), (-15.2, -118.6, 6)],
}

for name, g in G.items():
    if only and name not in only: continue
    a = cv2.imread(f"{src}/{g['f']}.jpg")
    h, w = a.shape[:2]
    k = (g['w'] / g['px']) / (g['scale'] / w)  # source pixels per result pixel
    if k > 1.5:
        a = cv2.resize(a, None, fx=1.3 / k, fy=1.3 / k, interpolation=cv2.INTER_AREA); h, w = a.shape[:2]
        k = (g['w'] / g['px']) / (g['scale'] / w)
    mid = [g['mid'][0] * w, g['mid'][1] * h]
    if name in ('m31', 'm33'):  # the brightest smooth point is the nucleus
        s = cv2.GaussianBlur(a, (0, 0), 6 / k).sum(2, dtype=np.float32)
        x0, y0, r = int(mid[0]), int(mid[1]), int(w * .05)
        _, _, _, p = cv2.minMaxLoc(s[y0 - r:y0 + r, x0 - r:x0 + r]); mid = [x0 - r + p[0], y0 - r + p[1]]
    print(name, 'centre', mid[0] / w, mid[1] / h)
    t = np.radians(g['north']); c = g['px'] / 2; C, S = np.cos(t) * k, np.sin(t) * k
    M = np.float32([[C, -S, mid[0] - C * c + S * c], [S, C, mid[1] - S * c - C * c]])
    a = cv2.warpAffine(a, M, (g['px'],) * 2, flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
    inside = cv2.warpAffine(np.full((h, w), 255, np.uint8), M, (g['px'],) * 2, flags=cv2.INTER_NEAREST | cv2.WARP_INVERSE_MAP)
    ap = g['w'] / g['px']
    y, x = np.mgrid[:g['px'], :g['px']].astype(np.float32); x = (c - x) * ap; y = (c - y) * ap  # east, north
    p = np.radians(g['pa']); u = y * np.cos(p) + x * np.sin(p); v = (x * np.cos(p) - y * np.sin(p)) / np.cos(np.radians(g['inc']))
    R = np.hypot(u, v)
    spot = np.zeros(R.shape, np.uint8)
    for e, n, q in SPOTS.get(name, []): spot[np.hypot(x - e, y - n) < q] = 1
    if spot.any():
        z = g['px'] // 4; lo = cv2.inpaint(cv2.resize(cv2.medianBlur(a, 15), (z, z), interpolation=cv2.INTER_AREA), cv2.dilate(cv2.resize(spot, (z, z), interpolation=cv2.INTER_NEAREST), np.ones((3, 3), np.uint8)), 9, cv2.INPAINT_TELEA)
        m = cv2.GaussianBlur(cv2.dilate(spot, np.ones((5, 5), np.uint8)).astype(np.float32), (0, 0), 3)[..., None]
        a = (a * (1 - m) + cv2.resize(lo, (g['px'],) * 2, interpolation=cv2.INTER_CUBIC) * m).astype(np.uint8)
    if g['star']:  # stars are small, bright and not pink like glowing gas
        n, th = g['star']
        for size, th in ((n, th), (31, th * 1.6)):
            med = cv2.medianBlur(a, size)
            d = a.astype(np.int16) - med
            lum = d.mean(2)
            m = ((lum > th) & (R > 1.5)).astype(np.uint8)
            nl, lab = cv2.connectedComponents(m); total = lambda q: np.bincount(lab.ravel(), q.ravel(), nl)
            red, green, blue = (total(d[..., j].astype(np.float64)) for j in (2, 1, 0))
            pink = (red - green > .28 * np.maximum(red, 1)) & (blue > green * .85); pink[0] = True
            if name == 'm31': pink[1:] = False  # its glowing gas is too faint and small to matter here
            m = (~pink[lab]).astype(np.uint8)
            m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (size // 4 * 2 + 3,) * 2))
            big = cv2.medianBlur(a, min(size * 2 + 1, 61))
            m = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1)[..., None]
            a = (a * (1 - m) + big * m).astype(np.uint8)
    f = a.astype(np.float32) / 255
    edge = (R > g['rad'][1] * .97) & (inside > 0)
    if edge.sum() < 5000: edge = (R > np.percentile(R[inside > 0], 97)) & (inside > 0)
    sky = np.median(f[edge], 0); print('  sky', sky)
    f = np.clip(f - sky - g['sky'][0] * .3, 0, 1) * g['sky'][1]
    fade = 1 - np.clip((R - g['rad'][0]) / (g['rad'][1] - g['rad'][0]), 0, 1); fade = fade * fade * (3 - 2 * fade)
    soft = cv2.erode((inside > 0).astype(np.uint8), np.ones((3, 3))).astype(np.float32); soft[0] = soft[-1] = 0; soft[:, 0] = soft[:, -1] = 0
    soft = np.clip(cv2.distanceTransform((soft > 0).astype(np.uint8), cv2.DIST_L2, 5) / (g['px'] * g.get('soft', .06)), 0, 1)
    f *= (fade * soft * soft * (3 - 2 * soft))[..., None]
    f = np.clip(f, 0, 1)
    if name == 'm33':  # this picture has a green cast in its faint parts: give the broad light the usual warm middle and blue edge
        b = cv2.GaussianBlur(f, (0, 0), 1.2 / ap); l = b.mean(2, keepdims=True); t = np.clip(R / 18, 0, 1)[..., None]
        want = np.float32([.88, 1.0, 1.1]) * (1 - t) + np.float32([1.16, .97, .87]) * t
        f = np.clip(f + l * want - b, 0, 1) * np.clip(l / .05, 0, 1) ** .5
    if name == 'm31':  # the ball: at each distance, light that is there in every direction
        rb, n = 14., 20; r = np.hypot(x, y); b = cv2.GaussianBlur(f, (0, 0), .5 / ap); l = b.mean(2)
        q = np.linspace(0, rb, n + 1); ring = [np.abs(r - k) < max(.3, k * .04) for k in q]
        lum = np.minimum.accumulate([np.percentile(l[m], 12) for m in ring]); hue = np.array([b[m].mean(0) / l[m].mean() for m in ring])
        disc = np.median(l[(np.abs(u) > rb) & (np.abs(u) < rb * 1.3) & (np.abs(v) < rb * .5)])  # leave the disc a little brighter here than just outside
        lum = np.clip(lum - disc * 1.3, 0, 1)
        prof = np.clip(lum[:, None] * hue, 0, 1)
        f *= np.clip(1 - np.interp(r, q, lum, right=0) / np.maximum(l, .02), 0, 1)[..., None]
        print('  bulge radius', rb, 'arcmin:', ','.join("'#%02x%02x%02x'" % tuple(int(round(k * 255)) for k in p[::-1]) for p in prof))
    cv2.imwrite(f'{out}/{name}.jpg', np.round(f * 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 86])

if not only or 'm87' in only:  # 12.4 minutes of arc across, and the site draws it 8.1 across
    a = cv2.imread(f'{src}/noao-m87block.jpg').astype(np.float32) / 255; h, w = a.shape[:2]
    _, _, _, p = cv2.minMaxLoc(cv2.GaussianBlur(a, (0, 0), 6).sum(2)); y, x = np.mgrid[:h, :w]; r = np.hypot(x - p[0], y - p[1]) * 12.4 / w
    print('m87 centre', p[0] / w, p[1] / h); q = np.linspace(0, 4.5, 25); prof = np.array([np.median(a[np.abs(r - k) < max(.03, k * .03)], 0) for k in q])
    prof = np.clip(prof - prof[-1], 0, 1) / (1 - prof[-1].mean())
    print('  radius 4.5 arcmin:', ','.join("'#%02x%02x%02x'" % tuple(int(round(k * 255)) for k in p[::-1]) for p in np.clip(prof, 0, 1)))
