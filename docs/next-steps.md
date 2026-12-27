# Next steps

## 1. Satellite photos of the mapped cities

Goal: a "Map / Photo" switch when you're close to one of the 184 places in `site/data/streets/index.json`. Photos are from Sentinel-2 (European Space Agency), which shows details of about 10 m.

**Done:** the 40 biggest cities, by UN population, are in `site/img/photos/` and work on the site. `data/photos.json` lists them with the years used, and the switch appears only near those. See "Satellite photos" in `how-it-works.md`.

**To do:**

1. Run the other 144 places, about four at once (`python3 tools/data/satellite/photo.py sydney hobart`), then `pack.py`. Check them with `sheet.py`. For dusty or cloudy ones, add a line to `FIX` in `photo.py`. All 184 should add about 190 MB.
2. Fit them into the claude.ai copy, which has room for 10 more files. One way: bundle several places in a file, and bundle the 82 pictures in `site/img/art`, to free up space.
3. Small flaws left: a few strips of cloud over the hills west of Bogotá, faint steps in open water near Lima, Buenos Aires and Karachi, and a brightness step across the land at Karachi.

## 2. Sources and fact-checking

324 of the 369 pages list no sources, and most text hasn't been checked. `npm run missing` lists them. Start with about 20 of the most visited pages to see how long it takes. The world war death tolls and dates need particular care.

## 3. Small things

- Without 3D graphics, the page says "could not load its entries". It should say that the browser can't show 3D (the error comes from `WebGLRenderer` in `engine.js`).
- Volcano positions come from the Smithsonian, whose general terms are non-commercial. Look for an openly licensed list.
