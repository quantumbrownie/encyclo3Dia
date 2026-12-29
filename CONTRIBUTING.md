# Helping out

You don't need to know how to code to fix a page.

## Fix or improve a page

1. Open its file in [`pages/`](pages).
2. Press the pencil, make your change, and choose "Propose changes".
3. An automatic check looks for mistakes. Then a person reads your change and adds it.

## What a page looks like

```
---
name: Flatiron Building
kind: Early skyscraper, New York
parent: earth
also: flatiron, fuller building
facts:
  Finished: 1902
  Height: About 87 m to the roof
sources:
  - Title of the source | https://example.org/page
scene:
  size: 94
  on: ["earth",40.741002,-73.989653]
  model: "build"
---
A wedge-shaped tower on a triangular block, named after the clothes irons of its day.
```

| Field | What it's for |
|---|---|
| `name`, `kind` | The title, and the short line under it |
| `parent` | The page this one sits inside, by file name without `.md` |
| `subject` | Only needed if `node tools/check.mjs` asks for it: where the page goes under "Browse", such as `ideas` or `history` |
| `also` | Other names people might search for, with commas between |
| `words` | Everyday words that should link here from other pages, such as `plants`. Names link by themselves. Leave out words with other meanings |
| `facts` | Two to four short facts |
| `sources` | Where the facts come from: a title, a bar, then the address |
| `data` | Where the 3D scene's data comes from, if it's worth saying on the page |
| `note` | Small print, such as what is estimated |
| `scene` | Size in metres, position and 3D model. [docs/how-it-works.md](docs/how-it-works.md) lists every setting |

The article goes after the second line of dashes. `scene` values are JSON, so words there need double quotes.

## Add a section

A longer page can have sections after its first few sentences. Each starts with `## Title`:

```
## Mantle | inside

Two or three sentences about the mantle.
```

The part after the bar is optional. It changes the 3D view while someone is reading that section. [docs/how-it-works.md](docs/how-it-works.md#sections) lists the choices. A page about a person works a little differently: see [People](docs/how-it-works.md#people).

## Add a page

Copy a similar page, and name the new file after its subject: `lake-baikal.md`. Lowercase letters, digits and dashes only. A place on Earth needs `parent: earth`, a `size`, `on: ["earth", latitude, longitude]` and `model: "none"`.

The page's address is its file name: `lake-baikal.md` becomes `/lake-baikal`. When someone shares it, the link shows a picture. `node tools/previews.mjs lake-baikal` takes one, after `npm install`. Until then, a general picture is used.

## House style

- Two or three plain sentences, for a curious reader who knows nothing about the subject.
- Metric units. Say "about" when a number is rounded.
- Give a source for every fact you add or change. Write it in your own words.
- If experts or countries disagree, say so.
- Text copied from Wikipedia has to be credited, with a link in `sources`.

## Check your change

```
npm start         # see it at http://localhost:8000
npm run check     # looks for mistakes
npm test          # opens every page in a real browser (run npm install first)
```

## Add data or a picture

Only use things whose licence lets anyone reuse them, including commercially. List each new file in `sources.json`, or the check will fail. Licences with "NC" (non-commercial) or "ND" (no changes), and pictures with no stated licence, can't be used.

By contributing, you agree to share code under the MIT licence and words under CC BY-SA 4.0.
