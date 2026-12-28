# Next steps

## 1. Satellite photos in the claude.ai copy

All 184 places in `site/data/streets/index.json` have a satellite photo on the website, with a Map / Photo switch. See "Satellite photos" in `how-it-works.md`.

The claude.ai copy doesn't have them: they are 368 files, and it holds at most 512 in all. `tools/artifact.mjs` leaves them out, which hides the switch there. To add them, join several places in a file (each file at most 32 MB), and teach `CITY.shot` in `streets.js` to read them.

## 2. Sources and fact-checking

302 of the 385 pages list no sources, and most of their text hasn't been checked. `npm run missing` lists them. The first 20 are done: the two world war pages, eight of their main events, and ten other popular subjects. Next, the other 64 world war pages, whose death tolls and dates need particular care. Reliable sources often disagree on these, so give the range.

## 3. Small things

- Volcano positions come from the Smithsonian, whose general terms are non-commercial. Look for an openly licensed list.
