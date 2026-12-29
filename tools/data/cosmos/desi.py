"""A thin slice of DESI's map of the real galaxies around us. Writes site/data/cosmos/desi.bin.
Get BGS_BRIGHT_NGC_clustering.dat.fits and BGS_BRIGHT_SGC_clustering.dat.fits (460 MB) from
https://desidata.s3.amazonaws.com/dr1/survey/catalogs/dr1/LSS/iron/LSScats/v1.5/ into one folder and pass it as the argument. Needs numpy, astropy and fitsio.

Each galaxy is three whole numbers of 16 bits: its place in units of 100,000 light-years, where 0 is us. x points to right ascension 0, z (north) is up,
and the slice is 3 degrees thick, from 1.5 degrees south to 1.5 north of the sky's equator. Distances are where the galaxies are now."""
import os, sys
import numpy as np
import fitsio
from astropy.cosmology import FlatLambdaCDM

src = sys.argv[1]
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../site/data/cosmos/desi.bin')
r = np.concatenate([fitsio.read(os.path.join(src, f), columns=['RA', 'DEC', 'Z']) for f in sorted(os.listdir(src)) if f.startswith('BGS_BRIGHT') and f.endswith('.fits')])
z = np.linspace(0, 0.6, 3000); d = FlatLambdaCDM(67.4, 0.315).comoving_distance(z).value * 32.6156   # in 100,000 light-years
D = np.interp(r['Z'], z, d); s = (np.abs(r['DEC']) < 1.5) & (D < 30000); r, D = r[s], D[s]
a, b = np.radians(r['RA']), np.radians(r['DEC'])
p = np.stack([D * np.cos(b) * np.cos(a), D * np.cos(b) * np.sin(a), D * np.sin(b)], 1)
print(len(p), 'galaxies')
keep = np.random.default_rng(3).permutation(len(p))[:90000]
np.round(p[keep]).astype('<i2').tofile(out)
