# Notes for Claude

encyclo3Dia is a 3D encyclopedia in plain JavaScript and three.js r128, with no framework. Read `docs/how-it-works.md` for the feature you're changing, and `docs/next-steps.md` for what's planned. Don't read all the code: `site/models.js` and the data files are large.

- Articles are in `pages/*.md`. `node tools/build.mjs` turns them into `site/data/entries.json`. The format is in `CONTRIBUTING.md`.
- Before committing, run `node tools/check.mjs`. After changing code, also run `npm test`, which opens every page in about 4 minutes. Set `CHROME=/path/to/chrome` to use an installed browser.
- Look at 3D changes in a screenshot, at phone size (390 by 780) and desktop size. Without WebGL the page can't start.
- Only use data and pictures that anyone may reuse, including commercially. List every new file in `sources.json`, then run the build so `SOURCES.md` updates.
- Write articles in plain words: two or three sentences, metric units, and "about" for rounded numbers. Give a source for each fact.
- The name is written encyclo3Dia. The all-capitals form is only for the logo.
- Pushing to `main` publishes the website through GitHub Actions.

## The copy on claude.ai

A public artifact copies the website: https://claude.ai/artifact/79iJ1EZhD9rYzjfZnhiAyT

- Keep it up to date: after a change to the site merges, publish it there too.
- Run `node tools/artifact.mjs`, then publish only the files of `work/artifact/` that changed, and remove the ones that are gone. It builds without the project address.
- An artifact holds at most 512 files. The script joins the scripts before `engine.js` into one to make room; new data and pictures may need the same.
- It can't load anything from other websites.
- `self.claude` exists there, and turns on "Ask Claude" for missing pages.
