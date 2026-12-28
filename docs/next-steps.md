# Next steps

## 1. Satellite photos in the claude.ai copy

All 184 places in `site/data/streets/index.json` have a satellite photo on the website, with a Map / Photo switch. See "Satellite photos" in `how-it-works.md`.

The claude.ai copy doesn't have them: they are 368 files, and it holds at most 512 in all. `tools/artifact.mjs` leaves them out, which hides the switch there. To add them, join several places in a file (each file at most 32 MB), and teach `CITY.shot` in `streets.js` to read them.

## 2. Sources and fact-checking

324 of the 369 pages list no sources, and most text hasn't been checked. `npm run missing` lists them. Start with about 20 of the most visited pages to see how long it takes. The world war death tolls and dates need particular care.

## 3. Small things

- Volcano positions come from the Smithsonian, whose general terms are non-commercial. Look for an openly licensed list.
