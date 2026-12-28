"""Places on Earth with real 3D ground. box: west, south, east, north. size: grid of heights. picture: size of the colour picture. step: heights are rounded to this many metres.
squares: USGS files, named after their north-west corner. zones and days: Sentinel-2 map squares, and clear days with the satellite that passed."""
PLACES = {
    'grand-canyon': {
        'box': [-112.5, 35.93, -111.68, 36.4], 'size': (1280, 906), 'picture': (2560, 1812), 'step': 2,
        'squares': ['n37w113', 'n37w112', 'n36w113', 'n36w112'],
        'zones': ['12SVF', '12SUF', '12SVE', '12SUE'],
        'days': ['S2C 20260610', 'S2A 20260702', 'S2C 20260710'],
    },
}
