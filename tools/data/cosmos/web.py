"""The cosmic web, really simulated: matter pulled together by gravity in a box of expanding space 100 Mpc/h (about 480 million light-years) across.
Writes site/data/cosmos/web.bin: 40,000 of the 884,736 particles at six moments. Run: python3 tools/data/cosmos/web.py   (needs numpy and scipy, about a minute)

Each moment is 40,000 whole numbers of 32 bits: x, y and z in 10 bits each, as parts of the box, then 2 bits for how crowded the place is.
The box grows with space, so positions are shares of its width and not metres. Starting ripples follow the spectrum of Bardeen and others (1986)
with the amounts of matter and dark energy that Planck found. Gravity is worked out on a grid (particle-mesh), so nothing finer than about 0.5 Mpc/h is right."""
import os
import numpy as np
import scipy.fft as fft

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '../../../site/data/cosmos')
N, M, BOX = 96, 192, 100.0          # particles and grid cells along an edge, width in Mpc/h
OM, OL, H, NS, S8 = 0.315, 0.685, 0.674, 0.965, 0.811
SHOW = [0.03, 0.09, 0.17, 0.3, 0.55, 1.0]  # sizes of the universe to keep, today = 1
KEEP = 40000
W = os.cpu_count()

E = lambda a: np.sqrt(OM / a**3 + OL)
def growth(a):  # how much ripples have grown, today = 1
    f = lambda a: 2.5 * OM * E(a) * np.trapezoid(1 / (np.linspace(1e-4, a, 2000) * E(np.linspace(1e-4, a, 2000)))**3, np.linspace(1e-4, a, 2000))
    return f(a) / f(1.0)
def spectrum(k):
    q = np.maximum(k, 1e-6) / (OM * H * np.exp(-0.049 * (1 + np.sqrt(2 * H) / OM)))
    t = np.log(1 + 2.34 * q) / (2.34 * q) * (1 + 3.89 * q + (16.1 * q)**2 + (5.46 * q)**3 + (6.71 * q)**4)**-0.25
    return k**NS * t * t
k = np.logspace(-4, 2, 4000); x = 8 * k; w = 3 * (np.sin(x) - x * np.cos(x)) / x**3
AMP = S8**2 / np.trapezoid(spectrum(k) * w * w * k * k / (2 * np.pi**2), k)

def waves(n):
    f = 2 * np.pi * np.fft.fftfreq(n, BOX / n).astype('f4'); r = 2 * np.pi * np.fft.rfftfreq(n, BOX / n).astype('f4')
    return f[:, None, None], f[None, :, None], r[None, None, :]

rng = np.random.default_rng(11)
kx, ky, kz = waves(N); k2 = kx**2 + ky**2 + kz**2; k2[0, 0, 0] = 1
d = fft.rfftn(rng.standard_normal((N, N, N)).astype('f4'), workers=W) * np.sqrt(AMP * spectrum(np.sqrt(k2)) * N**3 / BOX**3); d[0, 0, 0] = 0
move = [fft.irfftn(1j * q / k2 * d, (N, N, N), workers=W).ravel() for q in (kx, ky, kz)]
grid = np.indices((N, N, N)).reshape(3, -1) * BOX / N
a = 0.02; g = growth(a); rate = OM / a**3 / E(a)**2
pos = np.stack([(grid[i] + g * move[i]) % BOX for i in range(3)]).astype('f4')
vel = np.stack([g * rate**0.55 * a * a * E(a) * move[i] for i in range(3)]).astype('f4')   # a^2 dx/dt, in units of the Hubble time

kx, ky, kz = waves(M); k2 = kx**2 + ky**2 + kz**2; k2[0, 0, 0] = 1
def corners(p):
    u = p * M / BOX; i = np.floor(u).astype('i4'); f = u - i
    for c in range(8):
        b = [(c >> j) & 1 for j in range(3)]; s = [(i[j] + b[j]) % M for j in range(3)]
        yield (s[0] * M + s[1]) * M + s[2], np.prod([f[j] if b[j] else 1 - f[j] for j in range(3)], axis=0)
def crowd(p):
    r = np.zeros(M**3)
    for i, w in corners(p): r += np.bincount(i, w, M**3)
    return r.reshape(M, M, M).astype('f4') * (M / N)**3 - 1
def pull(p, a):
    r = fft.rfftn(crowd(p), workers=W) * (-1.5 * OM / a) / k2; r[0, 0, 0] = 0; out = np.zeros_like(p); C = list(corners(p))
    for j, q in enumerate((kx, ky, kz)):
        f = fft.irfftn(-1j * q * r, (M, M, M), workers=W).ravel()
        for i, w in C: out[j] += f[i] * w
    return out

pick = rng.choice(N**3, KEEP, replace=False); saved = []
def keep(p):
    r = fft.irfftn(fft.rfftn(crowd(p), workers=W) * np.exp(-k2 * 0.35), (M, M, M), workers=W).ravel(); i = np.floor(p[:, pick] * M / BOX).astype('i4') % M
    c = r[(i[0] * M + i[1]) * M + i[2]]; q = np.floor(p[:, pick] / BOX * 1024).astype('u4') % 1024
    saved.append(q[0] | q[1] << 10 | q[2] << 20 | np.digitize(c, [1.5, 6, 25]).astype('u4') << 30); print(f'size {a:.2f}: densest {r.max():.0f} times the average')
steps = np.unique(np.concatenate([np.geomspace(a, 1, 44), SHOW])); steps = steps[steps >= a]
for a0, a1 in zip(steps[:-1], steps[1:]):
    m = np.sqrt(a0 * a1)
    pos = (pos + vel * (m - a0) / (((a0 + m) / 2)**3 * E((a0 + m) / 2))) % BOX
    vel += pull(pos, m) * (a1 - a0) / (m * E(m))
    pos = (pos + vel * (a1 - m) / (((a1 + m) / 2)**3 * E((a1 + m) / 2))) % BOX
    a = a1
    if any(abs(a - s) < 1e-9 for s in SHOW): keep(pos)
os.makedirs(OUT, exist_ok=True)
np.concatenate(saved).astype('<u4').tofile(os.path.join(OUT, 'web.bin'))
