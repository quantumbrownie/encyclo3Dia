# Next steps

## 1. Satellite photos in the claude.ai copy

All 184 places in `site/data/streets/index.json` have a satellite photo on the website, with a Map / Photo switch. See "Satellite photos" in `how-it-works.md`.

The claude.ai copy doesn't have them: they are 368 files, and it holds at most 512 in all. `tools/artifact.mjs` leaves them out, which hides the switch there. To add them, join several places in a file (each file at most 32 MB), and teach `CITY.shot` in `streets.js` to read them.

## 2. Sources and fact-checking

237 of the 387 pages list no sources, and most of their text hasn’t been checked. `npm run missing` lists them. All the world war pages are done, and ten other popular subjects. Reliable sources often disagree on death tolls and dates, so give the range.

## 3. More pages with sections

Mars is the pattern: see "Making a page like this" in `how-it-works.md`. Good ones to do next are Jupiter, the Sun, the human heart and DNA. Bodies and cells have no `look` or `pins` yet, so the last two need new code.

## 4. Small things

- Volcano positions come from the Smithsonian, whose general terms are non-commercial. Look for an openly licensed list.
