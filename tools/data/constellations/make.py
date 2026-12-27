"""Makes site/data/constellations.json. Run: python3 make.py index.json hygdata_v41.csv out.json

index.json is Stellarium's "modern" sky culture (CC BY-SA 4.0):
  https://github.com/Stellarium/stellarium/blob/master/skycultures/modern/index.json
hygdata_v41.csv is the HYG star database (CC BY-SA 4.0):
  https://github.com/astronexus/HYG-Database

Each row: [code, name, English name, [ra hours, dec degrees, half-width in degrees],
  stars as [ra hours, dec degrees, light-years (0 if not known), magnitude, colour index, name], lines as lists of star numbers]."""
import csv, json, math, sys

LY = 3.26156
# Stellarium's English names, put more plainly
ENGLISH = {'Boo': 'Herdsman', 'Com': 'Berenice’s Hair', 'Cap': 'Sea Goat', 'Eri': 'River', 'Mic': 'Microscope', 'Pyx': 'Ship’s Compass', 'Ind': 'Indian',
           'Nor': 'Carpenter’s Square', 'Pic': 'Painter’s Easel', 'Cas': 'Cassiopeia', 'CrA': 'Southern Crown', 'Vel': 'Sails'}
by = {}
for q in csv.DictReader(open(sys.argv[2])):
    if q['hip']: by.setdefault(int(q['hip']), q)
vec = lambda ra, dec: (math.cos(math.radians(dec)) * math.cos(ra * math.pi / 12), math.cos(math.radians(dec)) * math.sin(ra * math.pi / 12), math.sin(math.radians(dec)))
out = []
for c in json.load(open(sys.argv[1]))['constellations']:
    code, ids, lines = c['id'].split()[-1], [], []
    for l in c['lines']:
        for h in l:
            if h not in ids: ids.append(h)
        lines.append([ids.index(h) for h in l])
    stars = []
    for h in ids:
        q = by[h]; d = float(q['dist'])
        stars.append([round(float(q['ra']), 4), round(float(q['dec']), 3), round(d * LY, 1) if d < 1e5 else 0, round(float(q['mag']), 2), round(float(q['ci'] or .6), 2), q['proper']])
    V = [vec(s[0], s[1]) for s in stars]
    # the middle of the smallest circle round the figure, near enough: step towards the farthest star
    m = [sum(v[i] for v in V) / len(V) for i in range(3)]
    for k in range(1, 4000):
        n = math.sqrt(sum(x * x for x in m)); m = [x / n for x in m]
        f = min(V, key=lambda v: sum(a * b for a, b in zip(v, m)))
        m = [a + (b - a) / (k + 1) for a, b in zip(m, f)]
    n = math.sqrt(sum(x * x for x in m)); m = [x / n for x in m]
    wide = math.degrees(math.acos(min(1, min(sum(a * b for a, b in zip(v, m)) for v in V))))
    mid = [round(math.atan2(m[1], m[0]) * 12 / math.pi % 24, 3), round(math.degrees(math.asin(m[2])), 2), round(wide, 1)]
    out.append([code, c['common_name']['native'], ENGLISH.get(code, c['common_name']['english'].replace("'", '’')), mid, stars, lines])
out.sort(key=lambda r: r[1])
open(sys.argv[3], 'w').write('[\n' + ',\n'.join(json.dumps(r, separators=(',', ':'), ensure_ascii=False) for r in out) + '\n]\n')
for r in out:
    d = [s[2] for s in r[4] if s[2]]
    print(r[0], r[1], '|', r[2], r[3], 'far', max(d), 'brightest', min(r[4], key=lambda s: s[3])[5])
