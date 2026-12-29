# Notes for Claude

encyclo3Dia is a 3D encyclopedia in plain JavaScript and three.js r188, with no framework. Read `docs/how-it-works.md` for the feature you're changing, and `docs/next-steps.md` for what's planned. Don't read all the code: `site/models.js` and the data files are large.

- Articles are in `pages/*.md`. `node tools/build.mjs` turns them into `site/data/entries.json`. The format is in `CONTRIBUTING.md`.
- Before committing, run `node tools/check.mjs`. After changing code, also run `npm test`, which opens every page. All of it takes about 25 minutes, so run the tests for what you changed, such as `node tests/scroll.mjs`, and let GitHub run the rest side by side on the pull request. A new test goes in a group in `tests/run.mjs`. Set `CHROME=/path/to/chrome` to use an installed browser.
- Look at 3D changes in a screenshot, at phone size (390 by 780) and desktop size. Without WebGL the page can't start.
- Only use data and pictures that anyone may reuse, including commercially. List every new file in `sources.json`, then run the build so `SOURCES.md` updates.
- Write articles in plain words: two or three sentences, metric units, and "about" for rounded numbers. Give a source for each fact.
- The name is written encyclo3Dia. The logo is short for it: e to the power of 3D, where the e is a globe with a moon. `tools/logo.py` draws it and the icons.
- Pushing to `main` publishes the website through GitHub Actions.
