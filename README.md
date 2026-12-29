# encyclo3Dia

<picture><source media="(prefers-color-scheme: dark)" srcset="site/img/logo.svg"><img src="docs/logo-light.svg" alt="encyclo3Dia" width="220"></picture>

A 3D encyclopedia of everything, and you fly through it. Type a planet, a city, a dinosaur or an atom, and the view travels there at true scale and opens a short article.

It covers everything from a proton to the observable universe: countries and towns, famous buildings, the human body, the inside of a cell, spacecraft, thousands of exoplanets, black holes, ancient Earth, the Roman Empire and both world wars.

## Run it

You need [Node.js](https://nodejs.org) 20 or later. There is nothing else to install.

```
npm start
```

Then open http://localhost:8000.

## Change a page

Every written page is one small text file in [`pages/`](pages). Open one on GitHub, press the pencil, make your change and send it as a suggestion. [CONTRIBUTING.md](CONTRIBUTING.md) shows the format.

**Most needed: sources.** Most pages don't list where their facts come from yet, and many were first written by an AI (Claude) and have not been checked. `npm run missing` lists them.

## What's where

| Folder | What it holds |
|---|---|
| `pages/` | The articles, one file each |
| `site/` | The website: code, data and pictures |
| `sources.json` | Where every data file and picture came from, and its licence |
| `docs/` | How the code and data files work |
| `tools/` | Scripts that build, check and test the site |
| `tools/data/` | Scripts that made the data files, kept for reference |

`site/data/entries.json`, `site/data/credits.json`, `site/config.js`, `site/sitemap.xml` and a web page for every article, such as `site/mars.html`, are made by the build, so they aren't stored here.

## Put it online

1. In the repository's settings, open Pages and choose "GitHub Actions" as the source.
2. Push to `main`. The site is checked, built and published by itself.

The site is only published while the repository is public.

## Licences

- **Code:** [MIT](LICENSE)
- **Words in `pages/`:** [CC BY-SA 4.0](LICENSE-TEXT.md), like Wikipedia
- **Data, pictures and models:** each keeps its maker's licence, listed in [SOURCES.md](SOURCES.md)

Built with [Claude](https://claude.ai).
