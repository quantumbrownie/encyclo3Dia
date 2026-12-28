"""Reads parts of the large, uncompressed map files that the US Geological Survey keeps open on Amazon. Asking for just the
bytes that are needed, many at a time, is far quicker here than going through GDAL. Needs numpy."""
import struct, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np

MAPS = 'https://asc-pds-services.s3.us-west-2.amazonaws.com/mosaic/'


def ask(file, start, n):
    for wait in (1, 2, 4, 8, 0):
        try:
            b = urllib.request.urlopen(urllib.request.Request(MAPS + file, headers={'Range': f'bytes={start}-{start + n - 1}'}), timeout=60).read()
            if len(b) == n:
                return b
        except OSError:
            if not wait:
                raise
        time.sleep(wait)
    raise OSError(file)


class Map:
    """a map with one row in each strip. size is (height, width)"""
    def __init__(self, file):
        self.file, head = file, ask(file, 0, 16)
        e = '<' if head[:2] == b'II' else '>'
        big = struct.unpack(e + 'H', head[2:4])[0] == 43
        w, entry, word = ('Q', 20, 8) if big else ('I', 12, 4)
        at = struct.unpack(e + w, head[8:16] if big else head[4:8])[0]
        b = ask(file, at, 4096)
        n, o = (struct.unpack(e + 'Q', b[:8])[0], 8) if big else (struct.unpack(e + 'H', b[:2])[0], 2)
        tag = {}
        for i in range(n):
            t = b[o + i * entry:o + (i + 1) * entry]
            k, kind = struct.unpack(e + 'HH', t[:4])
            count, v = struct.unpack(e + w, t[4:4 + word])[0], struct.unpack(e + w, t[-word:])[0]
            if kind == 3:  # short numbers, one for each colour. Only the first matters here
                v = struct.unpack(e + 'H', t[-word:][:2] if count * 2 <= word else ask(file, v, 2))[0]
            tag[k] = kind, v
        val = lambda k, other=0: tag[k][1] if k in tag else other
        self.size = val(257), val(256)
        self.dtype = np.dtype(e + {1: 'u', 2: 'i', 3: 'f'}[val(339, 1)] + str(val(258) // 8))
        assert val(259) == 1 and val(278) == 1, 'not the plain layout this expects'
        self.bands, self.apart = val(277, 1), val(284, 1) == 2  # colours in the same row, or one whole map after another
        kind, where = tag[273]
        a, b = struct.unpack(e + {16: 'Q', 4: 'I'}[kind] * 2, ask(file, where, 16 if kind == 16 else 8))
        self.start, self.gap = a, b - a

    def box(self, west=-180, south=-90, east=180, north=90, middle=0, step=1):
        """the part between these degrees, averaging step x step points into one. middle is the longitude in the middle of the map"""
        H, W = self.size
        x0, x1 = [round((lo - middle + 180) / 360 * W) for lo in (west, east)]
        y0, y1 = [round((90 - la) / 180 * H) for la in (north, south)]
        w, h = (x1 - x0) // step, (y1 - y0) // step
        each, maps = (1, self.bands) if self.apart else (self.bands, 1)
        z = self.dtype.itemsize * each
        def job(k):
            b, j = k
            first = self.start + (b * H + y0 + j * step) * self.gap + x0 * z
            whole = w * step == W  # then the rows follow one another
            v = [ask(self.file, first, W * step * z)] if whole else [ask(self.file, first + i * self.gap, w * step * z) for i in range(step)]
            return np.frombuffer(b''.join(v), self.dtype).reshape(step, w, step, each).astype(np.float32).mean((0, 2))
        with ThreadPoolExecutor(12 if w * step == W else 48) as X:
            a = np.stack(list(X.map(job, [(b, j) for b in range(maps) for j in range(h)])))
        return a.reshape(maps, h, w, each).transpose(1, 2, 0, 3).reshape(h, w, -1).squeeze()
