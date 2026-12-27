# Next steps

## 1. Satellite photos of the mapped cities

Goal: a "Map / Photo" switch when you're close to one of the 184 places in `site/data/streets/index.json`. Photos are from Sentinel-2 (European Space Agency), which shows details of about 10 m.

**Done:** the 40 biggest cities, by UN population, are in `site/img/photos/` and work on the site. `data/photos.json` lists them with the years used, and the switch appears only near those. See "Satellite photos" in `how-it-works.md`.

**To do:**

1. Run the other 144 places, about four at once (`python3 tools/data/satellite/photo.py sydney hobart`), then `pack.py`. Check them with `sheet.py`. For dusty or cloudy ones, add a line to `FIX` in `photo.py`. All 184 should add about 190 MB.
   **Paused on 27 December 2026.** 26 more places are saved in `site/img/photos/` but not yet checked for cloud, gaps and seams, so they are not in `data/photos.json` and don't show on the site. After checking one, add its entry from here: `{"abu-dhabi":[2024,2026],"accra":[2024,2026],"addis-ababa":[2024,2026],"adelaide":[2024,2026],"agra":[2024,2026],"alexandria":[2024,2026],"algiers":[2024,2026],"amsterdam":[2024,2026],"ankara":[2024,2026],"athens":[2024,2026],"atlanta":[2024,2026],"auckland":[2024,2026],"auschwitz":[2024,2026],"baghdad":[2024,2026],"barcelona":[2024,2026],"beirut":[2024,2026],"belgrade":[2024,2026],"berlin":[2024,2026],"boston":[2024,2026],"brasilia":[2024,2026],"brisbane":[2023,2026],"brussels":[2024,2026],"bucharest":[2024,2026],"busan":[2024,2026],"cambridge":[2024,2026],"sydney":[2024,2026]}`. Abu Dhabi, Alexandria and Boston have empty areas in the wide picture that need a look. The other 118 places are not downloaded.
2. Fit them into the claude.ai copy, which has room for 10 more files. One way: bundle several places in a file, and bundle the 82 pictures in `site/img/art`, to free up space.
3. Small flaws left: a few strips of cloud over the hills west of Bogotá, faint steps in open water near Lima, Buenos Aires and Karachi, and a brightness step across the land at Karachi.

## 2. Sources and fact-checking

324 of the 369 pages list no sources, and most text hasn't been checked. `npm run missing` lists them. Start with about 20 of the most visited pages to see how long it takes. The world war death tolls and dates need particular care.

## 3. Small things

- Without 3D graphics, the page says "could not load its entries". It should say that the browser can't show 3D (the error comes from `WebGLRenderer` in `engine.js`).
- Volcano positions come from the Smithsonian, whose general terms are non-commercial. Look for an openly licensed list.
