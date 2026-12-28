"""Packs a simulated crash for the page. Usage: python3 pack.py crash.npz site/data/moon/crash.bin
The file is a line of JSON, then the place of every blob at each moment (three whole numbers, in steps of q km), then how hot each one is (one byte)."""
import json, sys
import numpy as np

d = np.load(sys.argv[1]); X, U, T, mat, ni, m = d['x'], d['u'], d['t'] / 3600, d['mat'], int(d['ni']), d['m']
n = X.shape[1]; earth = np.arange(n) < n - ni
# rock deep inside the Earth from start to end is never seen, so it's left out
centre = np.stack([np.median(x[earth], axis=0) for x in X])
deep = (np.linalg.norm(X - centre[:, None], axis=2) < .62 * float(d['Ra'])).all(0)
print('left out', deep.sum(), 'of', n)
X, U, mat, m, earth = X[:, ~deep], U[:, ~deep], mat[~deep], m[~deep], earth[~deep]
every, n = int(deep.sum() + earth.sum()), X.shape[1]
# Earth's rock, Earth's iron, Theia's iron, Theia's rock, so that the iron is in one stretch
order = np.lexsort((np.arange(n), np.select([earth & (mat == 0), earth & (mat == 1), ~earth & (mat == 1)], [0, 1, 2], 3)))
a = int((earth & (mat == 0)).sum()); b = a + int((mat == 1).sum())
# the crash happens over the equator; north is y on the page
mid = centre
gap = np.array([np.linalg.norm(np.median(x[~earth], axis=0) - c) for x, c in zip(X, mid)])
X = X[:, order][:, :, [0, 2, 1]] * [1, 1, -1]; mid = mid[:, [0, 2, 1]] * [1, 1, -1]; U = U[:, order]
r = np.linalg.norm(X - mid[:, None], axis=2); R = float(d['Ra']) / 1e3
touch = next(i for i, g in enumerate(gap) if g < float(d['Ra']) * 1.52)  # their edges meet
hit = float(T[touch])
q = 5
P = np.clip(np.rint(X / 1e3 / q), -32767, 32767).astype('<i2')
# heat: glowing from about 2,500 K, white hot at 12,000 K, with about 1,000 J per kg and K for rock
temp = U / 1000.
H = np.clip((temp - 1500) / 12000, 0, 1) ** .6 * 255
head = {'n': n, 't': [round(float(t), 3) for t in T], 'q': q, 'hit': round(hit, 3), 'iron': [a, b, 0, 0],
        'r': round(.62 * (4 / 3 * np.pi * float(d['Ra']) ** 3 / every) ** (1 / 3) / 1e3), 'R': round(R),
        'mid': np.rint(mid / 1e3 / q).astype(int).tolist()}
with open(sys.argv[2], 'wb') as f:
    f.write(json.dumps(head, separators=(',', ':')).encode() + b'\n' + P.tobytes() + H.astype(np.uint8).tobytes())
last = r[-1] / 1e3
print(n, 'blobs,', len(T), 'moments, touch at', hit, 'h; beyond 2 radii at the end:', int((last > 2 * R).sum()), 'temperatures', np.percentile(temp[-1], [5, 50, 95, 99]).round())
