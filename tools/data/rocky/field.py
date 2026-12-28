"""Mercury's magnetic field: a plain bar magnet along the axis it turns on, 479 km north of the middle (Anderson and others, 2012).
Writes site/data/field/mercury.json: lines in thousandths of the planet's radius, with y to the north.
    python3 field.py path/to/site"""
import json, sys
import numpy as np

UP, lines = 479 / 2440, []
for k, far in enumerate([1.25, 1.7, 2.4, 3.4, 5]):  # how far out each set of lines goes, in planet radii
    for i in range(16):
        lon = np.radians(i * 22.5 + 11.25 * (k % 2))
        at = lambda t: (far * np.sin(t) ** 2 * np.sin(t), far * np.sin(t) ** 2 * np.cos(t) + UP)
        t = np.linspace(.02, np.pi - .02, 400)
        t = t[np.hypot(*at(t)) >= 1]  # only the part outside the planet
        out, y = at(np.linspace(t[0], t[-1], 40))
        lines.append(np.rint(np.c_[out * np.cos(lon), y, -out * np.sin(lon)] * 1000).astype(int).ravel().tolist())
json.dump({'lines': lines}, open(sys.argv[1] + '/data/field/mercury.json', 'w'), separators=(',', ':'))
