# Scripts that made the data files

These are the scripts that turned downloaded data into the files in `site/data` and `site/img`. You don't need them to run or edit the encyclopedia. They're here so anyone can see how the data was made, and rebuild it.

They are working notes, not a finished tool. They were written one at a time, expect their downloads in the folder they run from, and have not been re-run since they were moved here. Paths starting with `work/` mean "wherever you keep the downloads". `sources.json` says where each download came from.

| Folder | Makes |
|---|---|
| `space` | Milky Way and sky pictures, `gaia.json`, `exoplanets.json`, `stars.json`, places and countries |
| `galaxies` | Pictures of Andromeda, Triangulum and the Magellanic Clouds |
| `snow` | John Snow's cholera map of 1854 and the deaths on it, for the Statistics page |
| `cosmos` | The oldest light, 90,000 real galaxies, the growing web of matter, and pictures for the Big Bang, cosmic microwave background and Galaxy pages |
| `planets` | Planet and moon maps and shading maps |
| `jupiter`, `saturn` | Magnetic field lines, polar pictures, Saturn’s rings and maps of its moons |
| `ice-giants` | Uranus and Neptune: maps, rings and magnetic field lines, and maps of Triton and seven other moons |
| `mars` | Ground of Olympus Mons, Valles Marineris and the Face of Mars |
| `rocky` | Maps of Mercury, Venus and the Moon, their poles, the ground of Tycho and Maat Mons, Mercury’s magnetic field, and the crash that made the Moon |
| `earth-ground` | 3D ground of the Grand Canyon |
| `atoms` | `elements.json`, from a density calculation for each element |
| `earth` | Jet streams, winds, plates, earthquakes, volcanoes, ice age, magnetic field in space |
| `water` | Moving molecules of liquid water and ice |
| `fire` | A year of fires seen by satellite |
| `ancient-earth` | `past.json` and `past/` |
| `land-colour` | Colours of the land on the globe |
| `streets` | City street maps |
| `outlines` | Outlines of places |
| `countries` | Countries in 3D: heights, colours and where people live |
| `buildings` | Famous buildings |
| `skyline` | Plain buildings around them and in city middles, with their heights |
| `constellations` | `constellations.json` |
| `s-stars` | Stars around Sagittarius A* |
| `three` | `vendor/three.min.js` and `vendor/gltf-loader.js`, packed from three.js. This one is run again for each update |
| `digits` | `digits.json`, a small network trained to read handwritten digits |
| `trips` | Spacecraft and comet paths |
| `satellite` | Sentinel-2 photos of the mapped cities |
| `rome`, `silk-road`, `world-wars` | History maps |
| `tree-of-life`, `body`, `cell` | Life. `body/woman` fits the missing parts of the woman to her body |
| `dna` | Molecules, chromosome bands and one protein in ten living things, for the DNA and Evolution pages |

The satellite scripts also need mgrs and requests. Most need Python 3 with numpy, scipy, Pillow, OpenCV and shapely. A few also use rasterio, netCDF4, scikit-image, h5py or pyarrow. `water` uses OpenMM and GenIce.
