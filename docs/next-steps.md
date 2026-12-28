# Next steps

## 1. Satellite photos of the mapped cities

Goal: a "Map / Photo" switch when you're close to one of the 184 places in `site/data/streets/index.json`. Photos are from Sentinel-2 (European Space Agency), which shows details of about 10 m.

**Done:** `tools/data/satellite/photo.py` finds clear scenes, blends them and saves two pictures for each place in `work/satellite/` (not stored in the project):

- `<place>-a.png`: 0.9 degrees of latitude tall, about 100 km, 1280 pixels.
- `<place>-b.png`: 0.185 degrees tall, about 20 km, 2048 pixels.

Both are centred on the place's coordinates in the index, cover the same distance east to west, and have straight latitude and longitude edges, like the squares in `streets.js`. The `.npy` files hold the colours before brightening, and `<place>.json` lists the dates used.

Tested on Sydney, London, Singapore and Hobart, which look good. The wide pictures have faint seams over open sea. One place takes 25 to 45 seconds. For the full set, run about four at once with different names (needs rasterio, OpenCV, numpy and requests):

    python3 tools/data/satellite/photo.py sydney london

**To do:**

1. Run every place. Check them with `sheet.py`, and redo cloudy ones by hand with other dates.
2. Save as WebP. At quality 60 a place takes about 0.9 MB, so all of them add roughly 170 MB, about doubling the site.
3. Draw them in `drawPatch` in `engine.js`, in place of the map's fills when Photo is on. Keep the labels, and probably thin main roads. Fade the outer edge as `CITY.draw` does.
4. Add the switch, and remember the choice. Load a photo only when it's needed.
5. Fit them into the claude.ai copy (`tools/artifact.mjs`), which has room for 13 more files. One way: bundle several places in a file, and bundle the 82 pictures in `site/img/art`, to free up space.
6. Credit them in `sources.json` and on screen: "Contains modified Copernicus Sentinel data 2023 to 2026". Licence terms: https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice

## 2. Sources and fact-checking

302 of the 387 pages list no sources, and most of their text hasn't been checked. `npm run missing` lists them. The first 20 are done: the two world war pages, eight of their main events, and ten other popular subjects. Next, the other 64 world war pages, whose death tolls and dates need particular care. Reliable sources often disagree on these, so give the range.

## 3. More pages with sections

Mars is the pattern: see "Making a page like this" in `how-it-works.md`. Good ones to do next are Jupiter, the Sun, the human heart and DNA. Bodies and cells have no `look` or `pins` yet, so the last two need new code.

## 4. Small things

- Volcano positions come from the Smithsonian, whose general terms are non-commercial. Look for an openly licensed list.
