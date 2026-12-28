"""Makes site/data/field/earth.json, the field lines on the page about Earth. Needs numpy, scipy and geopack (pip install geopack).
    python3 field.py path/to/site
The field is a dipole plus the T89 model of what the solar wind and the currents in space add to it (Tsyganenko, 1989), at an
ordinary, fairly quiet time (Kp about 2). Lines that would leave through the magnetopause (Shue and others, 1998, for a solar
wind pressing with 2 nanopascals) are left out.
"tilts" has the lines for each tilt of the magnetic axis towards the Sun, in degrees. Every point is x, y, z in hundredths of
Earth's radius: x points at the Sun, and z is as near to the magnetic north as it can be. For a tilt away from the Sun, turn z over.
"open" is how many lines, at the end of each list, run off down the tail instead of coming back.
"""
import importlib.util, json, sys
from multiprocessing import Pool
import numpy as np

# only the model itself: the package looks for other files on the web when it is loaded whole
s = importlib.util.find_spec('geopack').submodule_search_locations[0]
spec = importlib.util.spec_from_file_location('t89', s + '/t89.py'); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
KP, END, TILTS = 3, -60, range(0, 40, 5)
EQUATOR = 29600  # strength of the dipole at the equator, in nanotesla
NOSE = (10.22 + 1.29 * np.tanh(.184 * 8.14)) * 2 ** (-1 / 6.6)
FLARE = .58 * (1 + .024 * np.log(2))


def way(p, ps):
    r2 = p @ p; a = np.array([np.sin(ps), 0, np.cos(ps)])
    b = -EQUATOR * (3 * (a @ p) * p / r2 - a) / r2 ** 1.5 + np.array(m.t89(KP, ps, *p))
    return b / np.linalg.norm(b)


def trace(p, ps, k):
    """From the ground until the line comes down, reaches END, or leaves through the magnetopause."""
    out = [p]
    for _ in range(3000):
        r = np.linalg.norm(p); h = k * np.clip(.06 * r, .03, .4)
        a = way(p, ps); b = way(p + a * h / 2, ps); c = way(p + b * h / 2, ps); d = way(p + c * h, ps)
        q = p + (a + 2 * b + 2 * c + d) * h / 6; n = np.linalg.norm(q)
        if n < 1: return out + [p + (q - p) * (r - 1) / (r - n)], 'closed'
        if n > NOSE * (2 / max(1e-6, 1 + q[0] / n)) ** FLARE * 1.02: return out, 'lost'
        out.append(q); p = q
        if q[0] < END: return out, 'open'
    return out, 'lost'


def pack(L, n):
    """Points placed closer together near Earth and where the line bends."""
    L = np.array(L); go = np.diff(L, axis=0); size = np.linalg.norm(go, axis=1); u = go / np.maximum(size, 1e-9)[:, None]
    bend = np.arccos(np.clip(np.r_[1, (u[1:] * u[:-1]).sum(1)], -1, 1))
    step = .3 * size / np.sqrt(np.linalg.norm(L[1:], axis=1)) + bend + 1e-9
    d = np.r_[0, np.cumsum(step)]
    return np.rint(np.stack([np.interp(np.linspace(0, d[-1], n), d, L[:, k]) for k in range(3)], 1) * 100).astype(int).ravel().tolist()


def one(tilt):
    ps = np.radians(tilt); turn = np.array([[np.cos(ps), 0, np.sin(ps)], [0, 1, 0], [-np.sin(ps), 0, np.cos(ps)]])
    shut, off = [], []
    for hour in range(0, 24, 3):
        for la in (60, 66, 70, 73, 76, 80, 85):
            if (la > 80 or la < 70) and hour % 6: continue
            for up in (1, -1):
                f, l = np.radians(hour * 15 + 180), np.radians(la) * up
                # the field points down in the north, so lines are followed against it there
                L, end = trace(turn @ [np.cos(l) * np.cos(f), np.cos(l) * np.sin(f), np.sin(l)], ps, -up)
                if end == 'closed' and up > 0: shut.append(pack(L, 36))
                if end == 'open': off.append(pack(L, 36))
    return {'lines': shut + off, 'open': len(off)}


if __name__ == '__main__':
    with Pool() as p: R = p.map(one, TILTS)
    for t, r in zip(TILTS, R): print(t, len(r['lines']), 'lines,', r['open'], 'open')
    json.dump({'step': 5, 'tilts': R}, open(sys.argv[1] + '/data/field/earth.json', 'w'), separators=(',', ':'))
