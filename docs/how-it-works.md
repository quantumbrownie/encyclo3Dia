# How it works

For the format of a page file, see [CONTRIBUTING.md](../CONTRIBUTING.md). Paths here are inside `site/`.

The site is plain JavaScript with no framework. `index.html` loads the scripts in order, and each adds to the ones before it:

- `models.js`: 3D shapes. Each is built 1 unit across and scaled to real size. Then `trips`, `globes`, `empires`, `life`, `body`, `cell`, `plant`, `buildings`, `skyline`, `sstars`, `fusion`, `constellations` and `areas` add their own subjects.
- `giant.js`: what sections can show on a giant planet.
- `moons.js`: what sections can show on a big moon.
- `paths.js`: seasons, and a moon's way round its planet.
- `rocky.js`: what sections can show on a small, solid world.
- `sections.js`: the parts of a page that change the view as you read.
- `ideas.js` and `lives.js`: pages about people, and the 3D scenes for their ideas.
- `electricity.js` and `computer.js`: the 3D scenes for those two subjects.
- `time.js` and `energy.js`: the 3D scenes for those two subjects. `time.js` has clock wheels that mesh with the right numbers of teeth, and places on the globe with their time now. `energy.js` has `bar`, which shares out a total under a scene, and the world's energy since 1800.
- `matter.js`, `protein.js` and `bond.js`: the 3D scenes for Matter, Protein and Chemical bond. `matter.js` has `MOL`, the tools they share, and `protein.js` has `PROT`. Both are described under "Molecules and proteins".
- `blackhole.js`, `gravity.js` and `relativity.js`: the 3D scenes for those three subjects, with no data files. `blackhole.js` has `hole`, which draws a black hole with the light bent round it anywhere in a scene, and lends `dark` (a plain black ball for diagrams), `world` (a ball with one of the map pictures on it) and `num` to the other two. `gravity.js` has `ground`, a round piece of uneven ground.
- `quantum.js`, `particles.js` and `decay.js`: the 3D scenes for quantum mechanics, particle physics and radioactive decay. `IDEA.sea` in `quantum.js` works out Schrödinger's equation on a flat grid as you watch, and `IDEA.sheet` draws it as a surface. `IDEA.slice` in `particles.js` makes round, layered machines cut open. `tools/data/nuclides/make.py` makes `data/nuclides.json`, with the half-life of every known nucleus, and `tools/data/quantum/island.py` makes the picture and heights of Helgoland.
- `mitosis.js` and `meiosis.js`: the 3D scenes for those two subjects, with no data files. `mitosis.js` starts with `SPLIT`, a cell that divides in 3D from any list of chromosomes. It lines them up one by one for mitosis, or in pairs for meiosis, and `SPLIT.SIZE` has the real length of each human chromosome.
- `number.js` and `history.js`: the 3D scenes for those two subjects, with no data files. `number.js` has `block`, a box ruled into small cubes, and `ink`, words that are never moved or left out. `history.js` has tools for drawing on the globe: `way` (a path that rises between two places), `patch` (a round piece of ground of a true size) and `year` (a large line of words at the foot of the globe).
- `atom.js` and `light.js`: the scenes for those two pages.
- `orbitals.js`: the shapes of electron clouds, for the element pages and the Atom page.
- `star.js`, `magnetism.js` and `sound.js`: the 3D scenes for those three subjects, with no data files. `star.js` also lends tools to any scene: `orb` (a glowing star of any temperature with a moving surface), `swarm` (thousands of points moved by a formula on the graphics card), `group` and `arrow`. `sound.js` adds its own sounds to those in `music.js`.
- `geometry.js` and `music.js`: the scenes for those two pages. `music.js` also makes the sounds.
- `sun.js` and `heart.js`: the 3D scenes for the pages about the Sun and the heart.
- `water.js` and `fire.js`: the 3D scenes for the pages about water and fire.
- `bigbang.js`, `cmb.js` and `galaxy.js`: the 3D scenes for the pages about the Big Bang, the cosmic microwave background and galaxies. `bigbang.js` also has `COSMOS`, tools that all three use.
- `calculus.js` and `statistics.js`: the 3D scenes for those two subjects. `calculus.js` lends `IDEA` drawing tools that suit diagrams: `land` (a round piece of ground from a formula, coloured by height or steepness), `ribbon` (a strip bent to a formula), `bars` (blocks that change height and colour), `wire` (a line in 3D drawn part of the way), `ink` (words that are never moved or left out) and `every` (what is showing at a moment). `statistics.js` has `crowd`, up to a thousand small standing figures.
- `ocean.js` and `flora.js`: the 3D scenes for the pages about the ocean and plants. (`plant.js` is the plant cell.)
- `animals.js`: living animals.
- `country.js`: countries that stand out from the globe.
- `engine.js`: positions, camera flights and drawing. Knows nothing about particular subjects.
- `streets.js`: city maps.
- `app.js`: search, the article panel and buttons.
- `look.js` and `look.css`: the layout. They load first, and decide where everything sits.

Data files:

- `data/entries.json`: all of `pages/`, put together by `tools/build.mjs`.
- `data/countries.json`, `data/places.json`, `data/map/`: countries, towns and the close-up map of Earth.
- `data/stars.json`, `data/gaia.json`, `data/exoplanets.json`: bright stars, Gaia DR4 stars and the NASA exoplanet table. Systems become pages when searched for.

`config.js` holds the address of the project on GitHub, which the "About" box links to.

The welcome (`#hello`) and the "About" box are written in `site/index.html`. The welcome shows only on a visit without an address, until the reader goes somewhere; the build leaves it out of the other pages. `#unsure` is the line that says nobody has checked a page. It shows on every written page without `sources`.

When the site runs as an artifact on claude.ai, `self.claude` exists and readers can ask Claude to write a missing page. Anywhere else, that feature and two links to other claude.ai pages stay hidden.

## Layout

The name sits on the sky, with a line to the thing it names, and the rest of the article comes up when the reader scrolls or swipes on it. Scrolling up again from its top puts it away, and the "Scroll for more" line does the same when pressed. `app.js` fills the parts of the panel and knows nothing of the layout. `look.js` arranges them:

- `LOOK.free` tells the engine how much of the window is left for the 3D view, and `LOOK.place` is called whenever that changes.
- `#layers` holds the buttons for a page's layers, but stays hidden. The menu behind the button beside the map controls, at the bottom right, shows a switch for each. To put a new layer under a heading in that menu, add it to `GROUPS`; otherwise it goes under "Other".
- `look.css` lists the parts that are hidden until the article is opened. Anything a reader needs in order to use a page, such as a slider, should stay off that list.

On screens under 820 pixels wide, the 3D view comes first. The top is one row of icons, and search takes the whole row while it is in use. The short article is the name, three lines of text, and whatever is needed to use the page: a slider, one row of buttons that slides sideways, and the colour key of a map. The buttons for the view lie on the view itself, over a shade that ends at `--up`, the height of the article. `tests/phone.mjs` checks how much of the screen the 3D view gets. If a new part of the panel shows before the article is opened, look at it on a phone, because it takes that room from the view.

Blue marks what can be pressed. Yellow marks places and paths in the 3D view.

## three.js and the drawing engine

`site/vendor/three.min.js` is three.js r188 packed into one plain script that sets `THREE`, and `vendor/gltf-loader.js` is its loader for ready-made models. Both come from `tools/data/three/make.mjs`: change the version in `package.json`, run `npm install`, then the script. It draws with WebGL 2.

The pages were made with r128, which handled colour and light in an older way. Four rules in `models.js` and `engine.js` keep them looking the same:

- Colours are used as written. `THREE.ColorManagement` is off, the output is `LinearSRGBColorSpace`, and pictures keep `NoColorSpace`.
- A light's colour is multiplied by π. Do the same for any light you add.
- See-through things are sorted by where the object is, not by the middle of its shape.
- A picture that starts small and grows, such as a canvas filled in later, needs `texture.dispose()` before `needsUpdate`. A picture seen at a slant needs mipmaps, or its `anisotropy` does nothing.

When you add to one of three.js's own shaders, the picture's place on a surface is `vMapUv`.

### Comparing two versions for speed

`node tools/compare/make.mjs origin/main .` puts two versions of the site in `work/compare/` and serves them at `http://localhost:8010`. Press Start on the computer or phone to test. It draws 14 scenes with each version in turn, over 16 rounds, and gives milliseconds per frame and how many rounds each version won. "Copy results" copies the numbers. Press a scene to look at it in either version.

Test on real devices, plugged in and cool, with Low Power Mode off. A computer without a graphics chip, such as GitHub's, can show that a page works but not how fast it is.

### The WebGPU version

Add `?gpu` to the address to draw with WebGPU instead of WebGL. It's there to try and to compare. Nobody gets it without asking, and a browser without WebGPU gets the usual version. `?gpu=webgl` runs the same code on WebGL, to tell the two apart when something looks wrong. `?gpu=parts` sends every part of a frame by itself, as three.js does.

`site/gpu.js` makes the site's drawing code work with three.js's WebGPU renderer, so no scene is written twice:

- WebGPU doesn't read GLSL. `GPU.read` translates each program when it's first needed, with three.js's own translator. Materials with the same program share the result.
- WebGPU can't hand a picture to a function, so a GLSL function with a `sampler2D` parameter is copied for each picture it's called with (`spread`).
- Points can only be one pixel wide, so each point becomes a small square.
- Cutting planes work on a whole group, not on one material. A page's group is cut as a whole.
- `SECTION.coat` changes a standard material by swapping lines of GLSL. `GPU.coat` puts the same lines in a short program of their own.
- A picture that was drawn by the renderer has its top row first, so the black hole's later passes read it upside down (`post` in `engine.js`).
- three.js sends each `R.render` to the graphics chip as a job of its own, and a frame here has 2 to 11 of them. That made WebGPU slower than WebGL. `join` makes one job of the parts that draw on the same picture. It also keeps only the finished picture at the end of a frame, not the four dots behind each pixel or their depth. Saving those took about half a millisecond on an M1 Pro, a third of a usual frame.

A new program should work in both. If it doesn't, look in the browser's console for "THREE.TSL" or "WGSL", and write the GLSL more simply. `node tests/gpu.mjs` compares some pages in both. To compare the speed, run `node tools/compare/make.mjs . '.?gpu' WebGL WebGPU`.

## Flights

`fly(e)` in `engine.js` takes the view from page to page along a path that zooms out, crosses over and zooms in. `plan` goes along that path once beforehand and adds up how much the picture will zoom and turn. The flight then spends its time where the most happens, so the view never turns faster than about 180 degrees a second. That sum also sets how long the flight takes: 1.2 to 9 seconds, and most take under 2.

- On the way, `upTo` keeps each end turned as it is close by. Without it, long flights turned to the plane of the galaxy and back again.
- `carry(q)` starts a flight from the way the view is turned at that moment. `LEFT` does the same when a flight is stopped by hand.
- `node tests/flights.mjs` checks how fast the view turns, and where small things and subjects are set down.

### Where a page is

A page gets a place of its own only if the thing itself is there. Everything else is shown right where the reader was:

- Small things have `exhibit`. `setDown` places them all together, so that a cell stays in its body and a proton in its atom. Beside an animal, `beside` moves them to where the person on the animal's page stands. For an animal without a `person`, that is just past its end.
- A subject such as light or time opens with a `solo: 1` scene, or with its own model and `deep`. `LIVES.free` finds these. They still need `on`, which is where they are when they are the first page opened. Sections with an `at` go to that place.
- What is part of the body is in it: `CELL.within` lists it. The human cell is in the woman's cervix, where this line of cells came from, and moves with her when she changes sides beside an animal (`CELL.hers`). The other pages are in the man. The carbon atom is in the side of the DNA. When you zoom out from one of these, `BODY.scene` cuts away what lies in front of it.

## Loading

What the reader is looking at comes first, and nothing that arrives may stop the picture from moving. `site/loading.js` (`PIC`) looks after both.

- **Pictures.** Every `THREE.TextureLoader` goes through `PIC`. A picture is unpacked away from the page's own thread and handed over one per frame. This matters: a picture 4096 dots wide took 40 to 120 ms of standing still the plain way, and about 10 ms this way.
- **The dots are upside down, and gone after use.** An unpacked picture comes the way the graphics chip wants it, so code that draws `t.image` on a canvas has to turn it over when `t.flipY` is false, and has to do that in the loader's own callback. Set `loader.keep = true` if the page needs the picture later, as the ground colours do.
- **Order.** `MODEL(e)` in `engine.js` marks the pictures of everything but the open page as `low`. Those wait until the open page has all of its own, then arrive two at a time. The sky picture waits too.
- **Other files.** Wrap a download that the open page needs in `PIC.hold(...)`, so that the rest waits for it. For JSON, `PIC.json(address)` does it all. Holding only the `fetch` isn't enough: that is over when the first bytes arrive.
- **Lists.** The lists for search (places, countries, elements, exoplanets, Gaia's stars, outlines) start when the open page has its pictures, when the reader turns to the search box, or after 6 seconds. A page that is made from a list starts them at once.
- **During a flight.** `visit()` calls `prepare(e)`, which builds the model and has the graphics chip make its drawing programs while the view is still moving: one for fading in, one for standing still. `put()` leaves the model out until they are ready, 1.2 seconds at most. `LENS.warm()` does the same for black holes, and `CITY.ahead(e)` asks for the street map.
- **Before a flight.** Pointing at a link, or touching it, calls `SOON.open(e)` in `app.js`, which starts on what that page needs. `fetchFor(e)` puts a famous building before the city around it. `PIC.lift(G)` moves pictures up the line when their page opens.
- **Placeholders.** A material that gets a picture later starts with `BLANK`, one white dot. Without it, the drawing program would have to be made twice.
- **Big outlines.** `Path2D.closePath()` takes longer the more there is in the same path. Paris in one path took 3 seconds, so `CITY.open` makes it in pieces of 200 outlines and joins them with `addPath`.
- **Taken off the graphics chip.** `texture.dispose()` is safe: `PIC` fetches the picture again, from the browser's own store, the next time that `put()` draws something it belongs to. The same happens to every picture after a lost 3D view.
- **Code of single pages.** A script that only adds scenes (to `IDEAS` or with `SECTION.add`) isn't listed in `index.html`. `tools/code.mjs`, part of the build, finds such scripts, works out which pages show their scenes and which other scripts they borrow from, and writes that into the page's record as `js`. The page's own address has those scripts in it. From anywhere else, `visit()` waits for `CODE.get(e)`, and pointing at a link fetches them early. So a new scene file needs no list anywhere. Two things to know: code that every page loads can't use a name from such a script without checking for it first, and `visit()` returns a promise while it waits, so tests should `await` it. `tests/alone.mjs` opens each of these pages by itself, to catch a script that was missed.

### The close-up map

The outlines come from Natural Earth. `tools/data/space/cut.mjs` cuts them into squares of 10 by 10 degrees and writes `data/map/`: `world.json` is a light map of the whole Earth (outlines within about 2 km of the full ones, 0.5 MB compressed), and `18-13.json` has the full outlines of one square, counted from 180° west and from the South Pole. `WORLD` in `site/world.js` picks what to draw: the full squares when a dot of the drawing is less than 1.5 km wide, and the light map otherwise or until they arrive. A page close to the ground asks only for the squares around it, and the light map follows. The cuts between squares aren't coasts, so `WORLD.seam` keeps lines from being drawn along them.

### Files kept on the device

`site/sw.js` is a service worker: a script that the browser runs between the page and the network. It keeps the files a visitor has loaded, so the next visit downloads only the article's own page and `data/files.txt`.

- **Never an old version.** `data/files.txt` lists every file with a fingerprint of what is in it. `tools/files.mjs` makes it whenever GitHub builds the site. It is asked for at every visit, and a kept file is used only if its fingerprint is the one in the list. After a change, only the files that changed are downloaded.
- **Slow or no connection.** If the network says nothing for 4 seconds, the article and the list from the last visit are used. So the site also opens offline, with whatever was loaded before.
- **Room.** Above 250 MB, the pictures and 3D data that were kept first are dropped. Browsers may clear it all sooner: Safari does after 7 days without a visit.
- **Other servers** are left alone.
- **On your own computer** it is off, because files change all the time there. Add `?store` to the address to try it, after `node tools/files.mjs`.
- **If it ever has to go,** don't just delete `sw.js`. Publish one that calls `self.registration.unregister()`, so that browsers that have it let go of it.

## Graphics memory

Every page's model is kept in ordinary memory once it is made. `put` in `engine.js` notes when each was last drawn, and `tidy` takes the longest unseen off the graphics card when it holds too much: `tidy.room`, which is about 250 MB on small screens and 700 MB on others. three.js sends a shape or picture back by itself the next time it is drawn. This works as long as things are drawn with `put` and the shapes and pictures keep their data, so don't empty a geometry's arrays after it has been shown. Pictures that came through `PIC` are the exception: they're fetched again (see "Loading").

If the browser takes the graphics card away, the page says so after four seconds and offers to reload. If the card comes back first, the view is simply drawn again. `tests/memory.mjs` checks both.

## Addresses, search engines and shared links

Every written page has an address of its own, such as `/mars`. `tools/html.mjs`, which the build runs, makes `site/mars.html` from a copy of `site/index.html` with that page's title, description, preview picture and whole article written in. GitHub Pages shows it at `/mars`, and so does `tools/serve.mjs`. These files aren't stored in the repository.

- **One place for the site's address.** It is in the `canonical` line at the top of `site/index.html`, and the build takes it from there. If the site moves, change it there and in the `og:` lines below it.
- **Things that aren't written pages**, such as towns, most countries and exoplanets, are `#name` on the front page. They have no preview of their own. Old links to written pages, such as `/#mars`, still open them, and the address bar then shows the new address.
- **In the browser**, `PAGE` in `app.js` keeps the address bar, the tab's name and the address that phones share in step with the open page. Use `PAGE.of(e)` for a link to an entry.
- **The article comes before the 3D view.** It can be read while the rest loads, and `app.js` then draws the same article again with its buttons. If the browser has no 3D graphics, the article stays, opened in full, and its links lead to other articles. Search engines may see the site that way.
- **Changing `index.html`:** the build looks for certain parts of it to fill in, and stops with a message if one is gone.
- **For search engines**, the build lists all pages in `sitemap.xml`. Pages with `noindex` are left out. `404.html` is what a wrong address shows, and it sends an address with capitals or a stroke at the end to the right page.
- **Preview pictures** are in `site/img/preview/`, 1200 by 630. `node tools/previews.mjs` takes the missing ones with the site itself, and `node tools/previews.mjs mars` takes one again after its 3D view has changed. `--all` takes every one again, which is needed when the logo changes and takes about 15 minutes. A page without one shows the picture of the front page, so nothing breaks if you leave it out.

`tests/addresses.mjs` checks all of this.

## Scene settings

These go under `scene:` in a page file. Required: `size` (metres) and `model`. Optional: `view` (frame width as a multiple of size). In the code, a page is called an entry.

Give one kind of position:

| Field | Meaning |
|---|---|
| `on: [body, lat, lon]` | On the surface of any round body |
| `sky: [ra hours, dec degrees, light-years]` | Anything beyond the solar system |
| `el: [...]` | Orbital elements around the Sun |
| `orbit: [radius m, angle, inclination, eccentricity]` | Around its parent |
| `gal: [x, y, z]` | Parsecs from the Sun: towards the galactic centre, longitude 90, north |
| `exhibit: [x, y, z]` | Small things, in metres, set down wherever the reader is (Greenwich by default). x is to the right, y up and z towards the reader, measured from 0.85 m above the ground |
| `home: page` | Goes with `exhibit`: the page this is part of, such as `"air-sacs"` for the coronavirus. Zooming out shows it there, and that page gets a label for this one |

Use `model: "none"` for a pin with no shape, or `"body"` with `img` for a planet or moon.

Black holes: use `model: "hole"`, with `size` as the horizon diameter, and `disc: 1` if gas is falling in. `inc` is the disc's angle to our line of sight in degrees (0 is face-on), `pa` its direction on the sky, and `jet` draws a jet. `eht: {beam, gain, spin, knots}` swaps the disc for the radio glow seen by the Event Horizon Telescope: blur in horizon radii, exposure, direction of flow, and position angles of bright knots. Elliptical galaxies use `model: "ellip"`.

Nearby galaxies are telescope pictures laid on the galaxy's tilted disc, so the opening view, from Earth, matches the picture, and turning it shows the disc from other sides. `PHOTO` in `models.js` gives each one its picture, tilt, long axis and near side. `tools/data/galaxies/` makes the pictures: north up, east left, centred on the galaxy, on black. Seen from the side the picture is stretched, so fine detail is a guess there.

## Elements and orbitals

`data/elements.json` holds all 118 elements. Each subshell has its occupancy, 75 radial quantiles in ångströms, its energy in eV and its radial nodes, from a self-consistent local-density calculation without relativity. 

`ORB` in `orbitals.js` draws them in three ways, and the buttons on an element's page switch between them:

- Solid shapes, the first view: the surface that holds 90% of the electron, found by stepping along each line of sight through the real wave. Gold and blue mark its opposite signs.
- Cut open: the same shapes with a slice taken out, so the layers inside show.
- Cloud: dots scattered where the electron is likely to be, drawn by `D.atom` in `models.js`.

Other pages can use the same shapes: `ORB.shape` draws one orbital, `ORB.shells` a whole atom, and `ORB.wave` a surface of any formula. `atom.js` has an example of each. Don't name a uniform `k` or `f` in these shaders, because `alpha` in `engine.js` sets those itself.

## Exoplanet pictures

`data/art.json` maps a NASA planet name to `[image, credit, licence, source page]`. The pictures are in `img/art/`. Always keep the credit.

## Earth

`HOME` in `models.js` shades the globe from plain longitude/latitude images in `img/earth/`: relief, city lights, sea temperature, sea ice and 24 cloud frames three hours apart. They are the Butterfly Travel Map's own files. To refresh the clouds, replace `c00.webp` to `c23.webp`, `HOME.KP` and the dates in `app.js`. Night is worked out live. Clouds and night fade away as you zoom in, where the drawn map in `drawPatch` takes over.

`land_colour.jpg` gives the land its real colours: the middle value of a year of Sentinel-2 satellite pictures (2021), so clouds and passing snow mostly drop out. Every place is brightened by the same amount, so deserts and forests can be compared. Thin haze left over rainforest is estimated from how blue the leaves look, and taken off. The colours run on past the coasts, and the shader uses them only where `relief.jpg` isn't sea or lake blue. Antarctica keeps the relief colours, because the satellite pictures stop at 60° S. `drawPatch` tints the close-up map with the same picture, fading out near the ground. Pages that colour in the land themselves (wars, empires, ice age and migration) keep the plain dark relief: see `plain` in `engine.js`. `tools/data/land-colour/` makes the picture.

Satellites use `craft: [epoch ms, inclination, node, eccentricity, perigee, mean anomaly, revs per day, drag term]` in place of a position. Copy fresh numbers from a two-line element set every few weeks.

## Sections

`sections.js` draws the `## Title | show` parts of a page, and works for any page with `model: "body"`. Reading down to a section, or pressing its heading, turns on what it shows:

- `inside` cuts the world open. It needs `inside: [["Inner core", 1221, "#ffe9a6"], ...]` in the scene settings: each layer's name, outer radius in km and colour, from the centre out. Layers named after the section are lit up: "Mantle" lights "Lower mantle" and "Upper mantle".
- `flow` shows the same cut with hot rock rising and cold plates sinking, and `provinces` shows it with the low shear provinces. Both need these scene settings, where the side is "west" or "east" of the slice's middle:
  - `slice: [95, 80]`: the longitude at the middle of the slice, and how far it reaches to each side, in degrees. The globe turns to face it.
  - `plumes: [["west", -38, -27], ...]`: side, then the latitude at the core and at the surface.
  - `slabs: [["west", 38, 54, 1700], ...]`: side, latitude of the deep end, latitude at the surface, and depth in km.
  - `provinces: [["Under Africa", "small print", "west", -44, 10, 1500], ...]`: name, small print, side, south and north edges, and height above the core in km.

  Earth's plumes and plates are a simplified drawing, not a measured map. The provinces' places and heights are approximate, from the studies listed on the page. The page's small print says both.
- `gases` draws a pie chart, and marks 100 km above the ground in the view. It needs `gases: [["Nitrogen", 78.08], ...]`, adding up to 100. `GAS` in `sections.js` gives each gas the same colour on every page.
- `heights` colours the world by height. It needs `heights: {"img": "mars_h.webp", "knots": [[0, -8300], ..., [255, 21300]]}`: a grey picture of the whole world, and the height in metres that each grey stands for. `RAMP` in `sections.js` has the colours.
- `sea` fills the low ground with water. It needs `heights`, and `sea: -2540`, the level in metres. Where the picture is slightly see-through, the ground stays dry.
- `dust` covers the world in a storm. It needs `dust: "#c8955f"`, its colour.
- `moons` shows the moons going round, faster the nearer they are. They are the pages with this one as their `parent` and an `orbit`.
- `clear` thins haze or cloud away to show the ground. It needs `under: "titan_s.webp"`, a picture of the whole ground from -180 to 180 degrees. The glow of the air fades with it. It works on any world, with or without the settings for giant planets.
- `vents` is the same cut as `inside`, with warm water rising through the layer whose name has "Ocean" in it. It needs `vents: [["west", -72], ...]`, the side of the slice and the latitude, and `slice`.
- `around` turns the world slowly, so that pins on every side come past.
- `winds`, `cap`, `storm`, `scars`, `field`, `aurora`, `rings`, `jets` and `trail` are mostly for giant planets and their moons: see below.
- `magnetosphere` steps back to show the space Earth's magnetic field controls. It needs `field: "earth.json"`, made by `tools/data/earth/field.py`. `magnet.js` draws it. The Sun's side is where the Sun is now, seen from Earth, and the field lines are those for the nearest 5 degrees of the magnet's tilt. The edge of the field and the shock are worked out in `magnet.js`, and the solar wind's paths are only drawn to go round them. The same code would need other numbers and another field file for another planet.
- Any key of `LAYERS` in `app.js`, such as `ocean`, turns that layer on for as long as the section is being read.

Three more scene settings work with any section, even one with nothing after its title. They are listed by section title:

- `look: {"Ice caps": [68, -40, 1.15], ...}` turns the world to a latitude and longitude, and sets how wide the view is in world widths.
- `pins: {"Search for life": [["Jezero Crater", 18.38, 77.58]], ...}` marks places. A pin opens the page with the same name, or the page whose file name comes fourth. While a section has pins, other places on the world aren't marked.
- `say: {"The hexagon": "A real picture, in false colour."}` gives the section its own small print, in place of the usual line for its view. A section with `gases` can't have one.

### Giant planets and their moons

`giant.js` draws these. `pages/jupiter.md` and `pages/saturn.md` use most of them, `pages/enceladus.md` uses `jets` and `trail`, and `pages/neptune.md` uses `spot`. The usual small print is about Jupiter, so another planet needs `say` for most of them.

- `winds` moves the clouds along and adds streaks. It needs `winds: [[23.7, 148.5], ...]`: the latitude of each jet and its speed towards the east in m/s, with smooth changes in between. Storms that turn go in `whirls: [[latitude, longitude, half the width in degrees, half the height, days to turn once], ...]`; a minus sign turns one clockwise. `fast` is how much faster than life it all moves, 16,000 unless the page says otherwise; the small print has to match.
- `cap` lays a picture over the south pole. It needs `cap: {"img": "jupiter_s.webp", "reach": 10, "whirls": [[right, down, radius], ...]}`: the picture is centred on the pole, with longitude 0 at the top and 90 east on the right, and `reach` is the degrees of latitude from its middle to its edge. The whirls are places in it that turn, where 1 is the edge; leave them out if nothing does, and add -1 to one to turn it the other way. `"pole": "north"` puts the picture over the north pole, with longitude 0 at the bottom and 90 east on the right. `"plain": 1` is for an ordinary picture or map, where the usual one glows, for heat.
- `storm` starts a white storm that stretches until it goes all the way round. It needs `storm: [35, -60, 7.5]`: latitude, longitude where it starts, and half its width in degrees of latitude.
- `spot` makes a dark spot that forms, drifts and breaks up in about 20 seconds. It needs `oval: [-22, 20, 15, 7.6]`: latitude, longitude, and half its width and height in degrees.
- `scars` makes marks appear one by one. It needs `scars: [["G", -47.5, -26, 12500], ...]`: name, latitude, longitude and width in km.
- `field` draws magnetic field lines, and `aurora` the light around the poles. Both need `field: "jupiter.json"`, a file in `data/field/` made by `tools/data/jupiter/make.py`. The line through Io, and the spots where it comes down, follow Io. Another file can name its own moon in `moon`, with that moon's lines under its name, and give the lower and upper `colors` of the auroras.
- `rings` draws faint rings. It needs `faint: [["Main ring", 123000, 128940, 1, "#f0b080", 0], ...]`: name, inner and outer edge in km from the centre, brightness, colour, and where the name goes, in degrees from the right. A seventh number is the distance where the ring is brightest, if it fades both ways. An eighth, `[longitude, length]` in degrees, draws only an arc of a ring; use `null` for the seventh if it isn't needed, and the sixth is then how far down the name goes, in pixels.
- `jets` sprays plumes out of the ground, which also show when the world is cut open. It needs `jets: {"at": [[latitude, longitude], ...], "tall": 190, "color": "#cfe6ff"}`, with the height in km. `lean` is how far they can tilt. With `drift`, a plume rises and the wind then carries it that many km west. Such plumes are dark, the view moves in to where they rise, and they don't show when the world is cut open.
- `trail` steps back to show the ring that a moon makes around its planet. It needs `trail`, one ring in the same form as `faint`, with the seventh number.

Bright rings like Saturn's are part of the planet, in every view: `rings: ["rings.png", 74000, 141000]` is a picture of one row of colours, and the distance in km from the planet's centre at its left and right edge. How much light each ring stops is its transparency. A fourth number, for dark rings like those of Uranus, is how many times brighter they get while a section shows `rings`. The rings and the planet throw shadows on each other. On such a planet, a ring in `faint` with a brightness of 0 is only a name for part of the picture.

`flat: 0.065` makes any world that much shorter from pole to pole. `size` stays its average width.

Longitudes on Jupiter are System III, counted towards the east, so 26 west is -26. The clouds drift, so the Great Red Spot is where the picture has it, not where it is now. Jupiter's latitudes here are planetographic, as in most tables of its winds. The layers inside are rounded from models: the edge of the metallic hydrogen from the depth where the magnetic field starts (about 0.81 of the way out), and the edge of the core from models that put it at 50 to 60%. The auroras are drawn where field lines from 15 radii out come down in Juno's model, without the sheet of gas that stretches the real field, which is close to where they are seen.

Saturn's rings, hexagon and field, and the maps of its moons, are made by `tools/data/saturn/make.py`. Its winds are Read and others' (2009), in planetographic latitudes and System III, read from the file that comes with NASA's EPIC model. The edge of its blurry core is from the 2021 study on the page, and the top of the metallic hydrogen is a round number between published models.

Uranus and Neptune are made by `tools/data/ice-giants/make.py`. Their winds are the smooth curves in Soyuer and others (2022), so they show no narrow jets. Uranus's north pole is the one the International Astronomical Union uses, and the planet turns backwards round it: its winds have the opposite sign from tables that count the way it spins as east, and its moons have an inclination of nearly 180. Their layers are from one 2024 model, and nobody has measured them. Triton's map is grey where Voyager 2 saw nothing.

### Seasons, laps and worlds on their side

`paths.js` draws these.

- `seasons` moves the Sun round the world as seen from there, with the year underneath. It needs `el`, and `seasons: {"from": 1986, "years": 84, "still": 2030}`: the first year, how many to show, and the year for readers who have asked for less movement.
- `laps` steps back to a moon's planet and shows which way the moon goes round. It needs `laps: 1`, and a `look` wide enough for the orbit, counted in widths of the moon.

`roll: 82` draws a world leaning that many degrees to the right, for Uranus. It stands up again when it is cut open or seen from far off. A latitude past 90 in `look`, up to 110, looks at a pole from its far side, so that something near the pole stands up against the sky.

### Small, solid worlds

`rocky.js` draws these. `pages/moon.md` and `pages/mercury.md` use most of them.

- `heat` colours the ground by temperature while the Sun moves over it. It needs `heat: [127, -173]`: °C with the Sun straight overhead, and at night. It's worked out from the height of the Sun alone, so the same number twice gives a world as hot everywhere, like Venus. The colours mean the same on every page.
- `day` sends the Sun round once in 30 seconds. It needs `day: {"days": 29.53}`, the Earth days from one sunrise to the next. `"phases": 1` names the phase of the Moon, `"back": 1` makes the Sun rise in the west, and `"from"` is the longitude it starts over. `"stretch"` is how stretched the path round the Sun is, for Mercury's odd Sun, and `"year"` the days in a year.
- `umbra` moves the Moon through Earth's shadow. It needs `umbra: 1`. The size, speed and place of the shadow are set in `rocky.js` for our Moon.
- `tail` blows gas away from the Sun, which stands to the left. It needs `tail`, a colour, and a wide `look`.
- `crash` hides the world and plays a simulated crash. It needs `crash: "moon/crash.bin"`, a file in `data/` made by `tools/data/rocky/crash.py` and `pack.py`. The view is measured in widths of the page's own world, so the Moon's is about 16 wide.

`"scale": 0.45` inside `heights` squeezes the colours into a smaller range, for worlds flatter than Mars. A page about a place can set `bare: 1` to show its world's `under` map while you're there. Pages with real ground on a world with clouds do so by themselves.

Mercury's and the Moon's `clear` and `cap` maps come from `tools/data/rocky`. Never-sunlit ground on the Moon is worked out from the height map, looking 90 ways round from every point; it finds about 13,700 square km within 8 degrees of the south pole.

### Big moons

`moons.js` draws these. `pages/io.md` and `pages/europa.md` use most of them. A moon that always turns the same side to its planet needs `locked: 1`, which puts longitude 0 on that side.

- `lava` turns out the light, so that lava glows. It needs `hot: [[13, 51, 3], ...]`: latitude, longitude, and size if it isn't 1.
- `tide` stretches the moon towards its planet and lets it go, once each lap, with a small plan of the orbit. It needs `tide: 0.09`, how far it stretches in the drawing.
- `home` puts the planet in the sky behind the moon, at its real size and distance. `look` gives the height and width of the view. Its longitude isn't used, because the view turns by itself until the planet looks out from behind the moon.
- `race` steps back to the planet and runs its moons round together, counting. It needs `race: [["io", 4], ["europa", 2], ...]`: laps in the same time. The moons start from the angle in their `orbit`, so Io, Europa and Ganymede begin in the real pattern, where they never all line up.
- `echo` swings the planet's magnetic field to and fro, with the field that a salty ocean makes in answer.
- `beside` stands other worlds next to this one, to the same scale. It needs `beside: [["mercury", 1.2], ...]`: the page, and how far to the right in widths of this world.

`jets` can have `"arch": 1` for tall plumes that spread and fall back like a fountain. Each place is then `[latitude, longitude, height in km, distance in km where it lands]`.

Two settings are for one section each, by its title. `close: {title: ["loki.webp", 12, 51, 15]}` lays a sharper picture from `img/close/` over one place: its latitude and longitude, and the degrees from its middle to its edge. `zones: {title: [["Ridges end", 16.5, -56.5, 950], ...]}` draws dashed circles, with their distance from the middle in km.

A field file with `own` has that many lines first that come back down to the moon, in orange. The rest are blue.

The maps, the sharper pictures and Ganymede's field are made by `tools/data/galilean/make.py`, from maps by the USGS. Europa, Ganymede and Callisto are grey in those maps, and are tinted here. Where two spacecraft's pictures meet, one side is sharper than the other. Io's hot spots are from Lopes and others.

### Making a page like this

`pages/mars.md` is the one to copy, or `pages/jupiter.md` for a giant planet. `pages/heart.md` is an example for something that isn't a world. What it does:

1. Eight to eleven sections of two to five sentences, each about one idea, with its own view. Start with what can be seen from outside, and finish with what people are doing there now.
2. The view changes with every section, even if it only turns to a new place.
3. Places with their own page are named in the text, so they become links.
4. Say what isn't settled, and put a line of small print under anything imagined or simplified.
5. Every section has its own sources, in the same order as the sections.

Height maps of other worlds are in the same open store as the Mars one: see `tools/data/mars/globe.py`.

The slice is taken out with clipping planes, so a planet's own shader has to include three.js's clipping code, as `homeMat` and `rim` do.

### Scenes that one page draws for itself

The Sun and the heart need views that no other page would use. Each has its own file, `sun.js` and `heart.js`, loaded after `engine.js`, that calls `SECTION.add({name: view, ...})`. The page then uses `## Title | name`. What a view can have is listed above `VIEWS` in `sections.js`: the small print, the 3D part, the names over it, and where to look. `tools/check.mjs` finds the names by itself, as long as each view starts on its own line.

- `look` works as for a planet. `[null, null, width]` leaves the world as it stands on its own page, for views from far away. For the heart, the second number is degrees round from the front, towards the person's left.
- `aim` on a view looks at a spot on the surface, so the view can come close to it. The Sun's bubbling surface is seen from about 50,000 km up this way.
- The slow swing of the view and the size rings are left out while one of these scenes is on.
- Another star gets a plain face. Only the Sun has the detailed one, from the shader in `sun.js`.

The Sun's scenes are to scale unless the small print says otherwise. The spots, the flare and the wind are made up from typical numbers, and the corona is a real picture, `img/sun_corona.webp`. If the Sun gets a new picture, its disc should be 1/1.283 of the picture's width.

The heart's scenes all use the same anatomical model. Each says in `S` how solid each kind of part is, where to cut, how far it's squeezed, and where the electric wave has got to, and the scenes in view are blended. The numbers that every point needs, such as when the wave reaches it, are worked out once, in `dress`. Other organs would need their own version of that.

## People

`pages/einstein.md` is the one to copy. A page about a person follows their life: each section names a year, a place and an age, and the view flies to where it happened, or to something they thought of. `site/lives.js` does the moving, the path over the globe and the line of years. `site/ideas.js` has the 3D scenes. There is no 3D model of the person: a photo or painting does that better.

The scene settings are listed at the top of `lives.js`. Every section needs an entry in `stops`. The page itself moves from place to place, so its `on` and `size` are only the view it opens with.

A section can show an idea with `## Title | idea`:

| Idea | What it shows | Where |
| --- | --- | --- |
| `packets` | Red and violet light hitting a metal | small, just above the ground |
| `jostle` | A grain knocked about by molecules, really simulated | small, just above the ground |
| `clocks` | Two clocks made of light, one standing still and one passing | small, just above the ground |
| `mass` | The Sun giving off light | at the Sun |
| `bend` | Space dipping under the Sun, and starlight bending | at the Sun |
| `eclipse` | The Moon's shadow crossing the Atlantic on 29 May 1919 | on the globe |
| `ripples` | Two black holes spiralling together | in the sky |

To make another person's page:

1. Ten to fourteen short sections in order of time. Mix places with ideas, inventions or works, so the view keeps changing scale.
2. Give the whole life, including what they got wrong and how they treated people, with a source for each claim. Say what nobody knows.
3. Use the last section for what came of it after they died. The line of years runs on past their death for this.
4. Link it to pages that are already here, in the text and in `see`.
5. Pictures go in `site/img/people` and must be free to reuse. List each in `sources.json`.
6. A new idea is one more entry in `ideas.js`. Draw it to scale where you can, and put what isn't in its `note`, which appears as small print. Give it a `still` moment for readers who have asked for less movement.

People aren't listed under Earth or as nearest entries, because they aren't places. Search, links and the Random button find them.

## Shorter pages

Most subjects don't need a long page with sections. A shorter page has one good 3D model that shows what the thing is, and a few sentences that say why it matters. `pages/horse.md` is the one to copy.

1. One model, drawn to its real size, that a reader would recognise without the title. Give it one or two buttons if something is worth trying, such as making it walk or standing a person beside it.
2. Four to six sentences. Start with what makes the subject what it is, then how it fits into the wider story. Under 900 characters.
3. Three or four facts that can be compared with other pages: size, weight, date, number.
4. A source for every fact, two to four in all. Say what is argued over.
5. `data` says how the model was made, and what in it is simplified or only one example.
6. Put it where its story begins, if it has a place. The article should say so.

Choose the longer kind, with sections, when the subject has parts or stages that each deserve their own view, as a planet, an organ or a life does.

## Subjects that aren't a place

A page about something like electricity works the same way, with a scene for each section in place of a life. Add `stops: {}` to its scene settings, a place to stand (`on`), and `open: "scene"` for the view it opens with. Leave out `born`, `died` and `life`, and there is no line of years.

- `## Title | scene` shows a scene. It appears where the page is, unless `stops` gives that section its own `at` and `wide`. `when` and `place` there are shown above the heading.
- Each subject keeps its scenes in its own file, loaded after `ideas.js`, which says what a scene needs. `IDEA` has the helpers they share. All scenes share one list, so each needs a name no other page uses; the check tells you if it is taken.
- `solo: 2` on a scene is for something from about 100 m to 100 km wide, such as a hillside. It floats in the dark, with no ground behind it. `solo: 1` is for smaller things. If the Earth still shows below it, because the view looks down, add `high: 5e6` to put it further up, in metres.
- `elev` in `stops`, or in the scene settings for the opening view, tilts the view: 0 is level with the ground and 1.57 is straight down.
- A section without a scene can still go to a place, with `pins` to mark others. `at: "night"` goes to wherever on Earth it is about midnight.
- A subject with a small opening scene is shown right where the reader was (see “Where a page is”). Its `on` counts only when it is the first page opened.
- Keep the page's own `on` out of cities with a street map. The map has to load as the view leaves, which stalls the first flight.
- `"at": {"page": "sagittarius-a"}` in `stops` puts a section exactly where that page is, out in space. Scenes there can use what the site already draws at the spot: `sorbits` only moves the time for the measured stars round Sagittarius A*. A page in another galaxy keeps the usual wide view, so our own galaxy is seen from above.
- A scene that shows a real black hole takes `lens: 1`, so that its drawing programs are made during the flight. `hole: "m87-black-hole"` has the engine draw that page's own black hole behind the scene. Others call `drawLens` in `engine.js`, whose settings are listed above it. With `boost` it draws the real sky as seen from a ship near the speed of light.
- `elev` in a scene does the same for something small. `lift` in `stops` looks at a point above the ground, for something tall such as a storm cloud.
- On a phone the drawing area is wide and low. `fit` in `ideas.js` draws a scene at one size on a wide screen and another on a phone, `turned` turns it, and `under` writes a line or two below it. (`computer.js` has its own simpler `fit`.)
- “Learning from examples” on the computer page is a real network. `tools/data/digits/make.py` trains it, and `data/digits.json` holds its links and 16-shade digits to read.
- A diagram with no real size, such as a triangle, takes `bare: 1`. That leaves out the size rings and the width of the view. A scene with a true width that looks better without the rings takes `bare: 2`, which leaves out only the rings.
- A page that already has a model keeps it as its opening view, with no `open`. `pages/dna.md` opens at its place inside the cell, and `pages/evolution.md` with the tree of life and its slider. A scene with `model: 1` works on that model, as `dying` in `evolution.js` does.
- `pages/geometry.md`, `pages/music.md`, `pages/water.md` and `pages/fire.md` are finished examples.

Two things on the water and fire pages come from real data:

- `site/data/water/ice.bin` and `liquid.bin` are simulated molecules, made by `tools/data/water/molecules.py`.
- `site/img/earth/fires.png` holds the fires a satellite saw on the 15th of each month of 2026, made by `tools/data/fire/spots.py`. To bring it up to date, change the year there and in the `spots` scene in `fire.js`.

The Big Bang, cosmic microwave background and galaxy pages have parts worth using again. They are in `COSMOS`, at the top of `bigbang.js`:

- `dots` draws a simulation of how gravity gathered matter into a web, from `site/data/cosmos/web.bin`: 40,000 lumps of matter at six moments. `go` shows any moment between. `tools/data/cosmos/web.py` makes it in about a minute.
- `slice` draws 90,000 real galaxies, from `site/data/cosmos/desi.bin`, with us in the middle. They come from the DESI survey, by way of `tools/data/cosmos/desi.py`.
- `ball` and `oval` draw the real map of the oldest light, round a ball or spread flat. `rip`, `dip` and `gal` turn up the ripples, the lopsidedness from our own movement and the glow of the Milky Way. `tools/data/cosmos/sky.py` makes the maps.
- `age` gives the age of the universe when it was a given share of its present size, and `sizeAt` the other way round.
- `cards` draws many small galaxies, `arrow` an arrow between two places, and `ink` words that are never moved or left out.
- The two galaxies that crash in `collide`, in `galaxy.js`, are worked out as you watch.

Most scenes on the calculus and statistics pages work out what they show: the planet's steps, the falling balls, the coin tosses and the samples. Where there is chance, it starts from a fixed number (`dice` in `statistics.js`), so a scene plays out the same way each time. The words under a scene are worked out too, so they stay right if you change the numbers. The deaths on John Snow's map were measured from the map itself by `tools/data/snow/map.py`, which prints the list to paste into `DEATHS`.

The ocean and plant pages have parts worth using again:

- `tools/data/ocean/get.py` and `make.py` make the drained world, the flat map of one ocean, the Mariana Trench and the map of warming. `globe` in `ocean.js` draws Earth with its real sea floor and the water at any level, and `flat` unrolls it.
- `tank` in `ocean.js` cuts a block out of the sea, with moving waves on top.
- `pen`, `stem`, `leafGeo` and `ground` in `flora.js` draw stalks, leaves and cut-open soil. `pen` puts many still parts in one mesh. `stem` changes shape as it is drawn.
- A scene can switch on one of Earth's own layers by setting `o.e.layer`, and off again in `end`. `streams` does this for the currents.
- `site/img/earth/green.webp` holds how green the land was in each month of 2025, made by `tools/data/plant/green.py`.

Three things on the DNA and Evolution pages are worth knowing:

- `site/data/dna/` holds measured molecules, made by `tools/data/dna/make.py`. `dna.js` says what is in each file. `DNA.strands` draws DNA from a list of points, so it can move.
- `site/data/protein/` holds measured proteins, made by `tools/data/protein/make.py`. `protein.js` says what is in each file.
- Each letter of DNA keeps one colour everywhere: `DNA.C`.
- The moths, the beads and the bacteria in `evolution.js` really compute. Their chances start from fixed numbers, so they play out the same way each time. The moths' chances are stronger than in life, and the page says so.

### Words that point at parts

On the Space Shuttle page, some words name something in the 3D view. Pointing at one, or pressing it, fades everything else back. They are yellow with dots underneath, so that they don't look like links to other pages. `site/parts.js` does this, and any page with scenes can use it:

1. In the scene, list the parts: `parts: {tank: 0, foam: [2.1, 4.5]}`. The numbers are for a part that is only there for some of the time. The scene winds to those seconds, and `loop` says how long it takes to start again.
2. In its `draw`, before `put`, call `PARTS.light(o, group, {tank: [the objects it is made of], ...})`. For names in the view, `PARTS.tint` gives the colour, and `PARTS.jump` makes pressing the name do the same as pressing the word. In `shuttle.js`, `tag` does both.
3. In the page's scene settings, say which words: `points: {"Section title": {"left wing": "wing"}}`. Only the first place the words appear in that section is marked. `tools/check.mjs` finds words or parts that don't exist.

`apart` in `shuttle.js` is the view with everything pulled apart. It also moves in on what is picked out. `SHUTTLE.pieces` cuts the scan along flat planes, the first time a scene asks for it with `cut: 1`. `tests/parts.mjs` presses every such word on every page.

### Sounds

`SOUND` in `music.js` makes every note in code, so there are no recordings to license. A song is one entry in `SONGS`: a length, and notes as [start, frequency, length, kind, loudness]. A scene lists its buttons in `listen`, and asks `SOUND.at('song')` how many seconds in it is (-1 when it isn't playing), so that the picture can follow. Nothing plays until a button is pressed, and it stops when the reader moves on. A new kind of sound goes in `SOUND.KIND`: a list of overtones, or a function that fills the sound sample by sample, as the siren and the bat on the Sound page do. `tests/sound.mjs` checks this for the Music and Sound pages.

## Small moons

`model: "moonlet"` is for moons too light to be round. `axes` is the length towards the planet, the height and the width, in metres. `equator: 1` puts the orbit over the planet's equator, and hides it close to the planet. `shape` names a picture of measured heights over a ball of radius `ball`, made for Phobos by `tools/data/mars/globe.py`. Without one, the moon is a smooth shape with made-up craters, so say so in `data`.

## Patterns that move

`FLOWS` in `models.js` draws streamlines through a longitude/latitude field (red = eastward, green = northward, 128 = still, blue under 128 = land). An entry turns one on with `set: {jet: 1}`, and `set` can switch any other Earth layer on or off for that page. `note` is the small print. The same method would suit trade winds, monsoons or other currents.

`data/plates.json` holds plate edges (`lines`: type, then longitude/latitude pairs), earthquakes (longitude, latitude, magnitude, depth in km), volcanoes and plate labels. `GEO` in `models.js` draws them. An ocean-current page can give its own `box` ([south, north, west, east]) and `marks` for a detailed close-up.

## Earth long ago

An entry with `time` (millions of years ago) shows the time slider and swaps the globe for a picture from `data/past/<n>.json` (nine ages to a file, as base64 WebP), one every 5 million years from 0 to 400. `data/past.json` has today's coastlines split by plate (`coast`), each plate's rotation every 10 million years (`q`, as x, y, z, w) and labels. `PAST` in `models.js` draws them.

## Countries

Every country has a page made from `data/countries.json`: a name, a capital and an outline. A file in `pages/` with `model: "country"` takes that page's place, with an article and a 3D model of the land. It keeps the outline, the other names and the list of largest cities, and old links such as `#c-eg` still open it.

`country.js` draws `data/countries/<id>.json`; the format is at the top of the file. The country is cut out along its borders, lifted a little off the globe, and its heights are stretched. "Where people live" sinks the ground and raises one column for each hexagon of land, all to the same scale, so a column twice as tall means twice as many people. Columns can be compared within a country but not between countries: the tallest is always the same height, and big countries use bigger hexagons.

Scene settings: `nation` is the two-letter code in `countries.json`, and `tall` how many times the heights are stretched at first. A value that makes the highest mountains 5 to 10% as tall as the country is wide looks right: about 40 for Egypt, 100 for Brazil. `elev: 0.62` suits countries up to about 2,500 km across. Bigger ones need about 0.75, because the ground curves away.

To add one:

1. Add a line to `tools/data/countries/places.py`, with a box around the parts to show. Leave out far-off islands, or the country gets very small, and say so in `data`.
2. In a working folder outside the project, run `get.py` and then `make.py <id>`. The first download is about 200 MB, and each country adds 10 MB to a few GB of satellite colours. `make.py` prints the middle and the width for `on` and `size`.
3. Copy `pages/egypt.md`. Say what shapes the land and where people live, because that is what the model shows. Give the capital, the population and the highest point, each with a source.

Canada needs a coarser zoom level in `get.py`, or a credit for its own height data. For a country with disputed borders, look at the outline first, and say in the article what is disputed and by whom.

`tests/countries.mjs` checks that each one rises, shows its people and is found once in the search.

## Living animals

People judge an animal by whether it looks real, and look at its head and face first. So use a ready-made model by a skilled artist, or a scan of a real animal. `model: "animal"` shows one of three things:

| Scene setting | What it shows |
|---|---|
| `glb: [length in metres, turn]` | A ready-made model, `data/animals/<id>.glb`. The page sets it to that length and puts its feet on the ground. It must face along x after the turn, in radians. `moves: [["Trotting", "Trot"], ...]` makes a button for each movement that came with the model, and the first one plays at the start |
| `cut: length in metres` | A flat outline of the animal, `data/animals/<id>.json`, cut out at life size with a person beside it. For an animal without a good model that is free to share. `board` changes its colour, for pale ground. The file is `[[along, up, along, up, ...], holes...]`, with 4000 for the whole length, the head at the high end and the ground at 0 |
| `soon: [length, height, width]` | A placeholder for an animal without a good model yet: a frame of its true size, with the words "3D model still to come" |

To add a ready-made model, check that its licence allows reuse, also commercially, and that its maker really made it: many uploads are copied from games. Then make it smaller:

```
npx @gltf-transform/cli optimize big.glb site/data/animals/<id>.glb --compress meshopt --texture-compress webp --texture-size 2048 --simplify-ratio 0.2 --simplify-error 0.0005
```

Aim for 1 to 3 MB. `tools/check.mjs` refuses more than 5 MB. Credit the maker in `sources.json` and in the page's `data`. The two files in `vendor/` that read models are only fetched when such a page opens.

Other scene settings: `ground: 1` is for a scan that brings its own piece of ground, so no shadow is drawn. `person: [forwards, sideways, up]` is where a person of 1.7 m (`data/animals/person.glb`) stands when asked for, in metres from the middle of the animal, and `wide` is how much wider the view gets then. `yaw` turns the animal.

Before you add an animal:

- Look at it from the side, from the front and close to the face, next to photos of the real animal, and watch each movement. If it doesn't look good, use `soon`.
- Set its length from published measurements, and check that its height is right too.
- A model can stand diagonally in its file. Then its measured length is wrong, so turn it until it faces along x.
- Say in the page's `data` whether it is a scan, an artist's model, or made with AI. Read the maker's own description to find out.

`tests/animals.mjs` checks that each model loads, has the right length, stands on the ground and moves.

## Dinosaurs

`data/dinos.json`: `dots` are Paleobiology Database body fossils identified to genus (no birds, age span up to 25 million years) as `[plate, lon, lat, oldest, youngest, group]`, with group 0 theropods, 1 sauropodomorphs, 2 ornithischians. `plate` indexes `q` in `data/past.json`, so rebuild both together. `genera` lists the sites of each animal that has its own entry. 

Every dinosaur's page has `dino: 1`, which puts it on the timeline and gives it the "See the world it lived in" button, and is drawn as a living animal, see above. 11 have a ready-made model and 13 an outline. The outlines are from PhyloPic, where each drawing has its own licence: don't use the ones marked NC or SA. A model or an outline is measured in a straight line, so when a neck is held high or a tail is bent, `glb` and `cut` are shorter than the animal's length on the page.

`D.dino` in `models.js` builds an animal by hand. No dinosaur uses it any more, but `D.beast` draws three other extinct animals with it: the woolly mammoth, megalodon and Diprotodon.

## Artemis II

`data/artemis.json` comes from JPL Horizons (spacecraft -1024): hours after launch, position in km and velocity in km/s from Earth's centre, already turned to this scene's axes, thinned to 132 points and joined with Hermite curves (within about 5 km of the original). `MISSION` in `models.js` moves Orion, and while the page is open it also turns Earth and places the Moon and Sun for the chosen moment. `sync` puts them back on leaving.

## Space Shuttle
`site/shuttle.js` holds the page's model (`D.shuttle`, the shuttle on its pad) and its scenes. The orbiter is the Smithsonian's scan of the real Discovery, `data/shuttle/discovery.glb`. It is in metres, with x to the nose, y up and z to the right wing.

- `tools/data/shuttle/make.py` cuts the scan into parts and says how to download it and make the file again.
- `SHUTTLE.orbiter(G, root)` puts one in a scene. The file loads once, the first time it is needed, and the rest of the scene doesn't wait for it. The answer has `wheels(true)` and `doors(0 to 1)`, which work straight away.
- `SHUTTLE.stack(G, root)` adds the tank and the two boosters, each in a group of its own. With `cut: 1`, the orbiter comes in pieces such as `part.wingL` and `part.engines`. `tankCut` and `boosterCut` are the tank and a booster in pieces. `engines`, `boost` and `fire` make flames, `bay` is the inside of the cargo bay and `port` is the docking ring.
- The tank, the boosters, the pad and the station's place are worked out from NASA's measurements. A place X inches back in NASA's drawings is at `(976.5 - X) * .0254` for the orbiter and `(1174.5 - X) * .0254` for the boosters.
- The page stands on pad 39B, because the Saturn V is on 39A.

## World War II

`data/ww2.json`: `rle` is a 1800 by 900 grid (0.2 degrees, from 90 N, 180 W) of 1939 territories, run-length coded against `ids`. `base` gives each territory's whole-country changes as `[days after 1 September 1939, side]`; sides are N neutral, A Allied, X Axis, S Soviet Union before June 1941, V Vichy France. `phases` are advances: `[territories, new side, only from this side, [lat, lon, day, ...]]`, with day -1 for places not reached. `WAR` in `models.js` blends those dates across the grid when the page opens. Entries with `battle: [first day, last day]` appear on the map while they happen.

## Trips and sliders

An entry with `ctl` uses the shared slider: `CTL[name]` in `trips.js` gives the range, the text for a moment, the Play speed and the view buttons. `CTL.trip` follows a spacecraft or comet from `data/<file>.json` (`craft`, `bodies` and `moons`: days since `epoch`, km and km/s, in this scene's axes). Earth stays at the centre of the scene; `TRIP.place` moves the Sun and planets around it and `TRIP.sync` puts them back. Entries with `mission` and `flight` are Earth-Moon flights drawn by `MISSION`. Apollo 11's path is integrated from NASA's recorded translunar injection state, not tracked.

World War I (`data/ww1.json`) works the same way, counted in days after 28 June 1914.

`globes.js` holds the ice age and human migration pages. `img/earth/ice_thick.png` and `ground_shift.png` are 6 by 6 sheets of frames, newest first, one every 2,500 years: ice thickness in metres is 4500 times the square of the value, and ground movement relative to the sea is (value x 255 - 110) x 3 m. `depth.png` is height + 170 m. `SITES`, `EARLY` and `ROUTES` hold the migration dates in thousands of years ago.

## Molecules and proteins

`MOL`, at the top of `matter.js`, has what any page about atoms may need:

- `balls` and `sticks` draw many atoms and bonds at once, each with its own colour and size, and can be moved every frame. `model` draws a ball-and-stick molecule from a list of atoms and bonds. `C` has one colour for each element, used on all three pages.
- `fluid` is a small, real simulation of argon atoms that pull and push on each other. Set its `T` to warm or cool it.

`PROT`, at the top of `protein.js`, draws proteins:

- `PROT.ribbon(G, chain, k)` draws a chain as a ribbon, with coils, flat arrows and loops. `set` moves it, so a protein can change shape: `grip` and `breathing` blend two measured shapes, and `folding` plays a simulation.
- To add a protein, give `ribbon()` in `make.py` its Protein Data Bank entry and chain. It saves the path, the way each unit faces, and which parts are coil or sheet, in about 0.05 KB for each unit.
- `PROT.skin(name)` gives the surface of a large one, to draw many times. `surface()` in `make.py` makes it.

`folding()` in `make.py` needs OpenMM. In its model each unit only pulls on those it touches in the finished shape. It folds in about half a minute of computing. Real proteins don't have that help, and the page says so.

## How pages connect

`tools/subjects.mjs` works all of this out in the build, so there is no list to keep up when a page is added.

- **Subject.** `SUBJECTS` lists them, in the order of the Browse box. `subjectOf` tells a page's subject from its settings. If it can't, `check.mjs` asks for a `subject:` line in the page's file, which also overrides the guess. A page with `stops` that isn't about a person counts as `ideas`.
- **Related.** Each page ends with up to 8 related pages: first those in its own `see: ["water", "ocean"]`, a setting any page can have, then pages that name it or that it names, and pages with the same subject. Within a subject, the nearest in time, place or size come first. The last button opens Browse at that subject.
- **Nearest entries** are only shown for places, and only list places.
- **Links in the text.** The first time a page's text has the name of another page, it becomes a link. Names need their capital letter. For everyday words, give the page they lead to a line such as `words: plants`.
- **The trail above the name** shows where a place is, and the subject of anything else: The human body, Human, above Heart.
- **Browse** is `site/browse.js` and `data/subjects.json`. `#browse-body` at the end of an address opens it at that subject. It works without 3D.

`tests/links.mjs` checks this on every page.

## Small extras an entry can have

`lift` aims the view above the ground by that share of the entry's size. `tip` turns the model without turning the camera. `deep: [r, g, b]` gives an underwater background and hides the map. `beast` builds a prehistoric animal from the same generator as the dinosaurs. A `CTL` entry whose `range()` is null has view buttons but no slider. After building, `merge` flattens meshes that share a material, so move whole models with `tip` and `o`, not their parts.

## City street maps

`streets.js` draws OpenStreetMap detail (ODbL; the credit in `sources.json` must stay) over the plain close-up map. `data/streets/index.json` lists each city as `[file, name, lat, lon, centres]`. `<file>.json` holds three nested squares, 160, 52 and 16 km across, plus names (`n`) and the building-level centres (`c`). Each square is `{y, x, h, q}` (middle, half-width in degrees of latitude, unit in metres) and packed outlines by kind: `w` water, `g` green, `u` homes, `k` other built-up land, `e` paved, `s` sand, `b` buildings, `H` `t` `m` `n` `p` roads from motorway to path, `r` rail, `a` runways, `~` rivers. The packing is described at the top of `streets.js`.

## Photos of the whole Earth

Below about 900 km across, the close-up map shows satellite photos from EOX's free map service, Sentinel-2 cloudless 2016 (CC BY 4.0, about 10 m to a dot). They are the only thing the site loads from elsewhere. `photos.js` fetches them as tiles, small squares of the usual web map. `drawPatch` asks `PHOTOS.plan` which tiles a patch of map needs. Until a tile comes, part of a coarser one stands in. At most six are fetched at once, the coarsest and the middle first, and what the view no longer needs is dropped. Later years from EOX are not for commercial use, and the 2017 set has no Australia.

`PHOTOS.match` brings each tile to the colours of the globe. `img/earth/photo_tone.webp` says how: it is three maps of the world on top of each other, for the change to red, green and blue on land, the colour of the sea, and where there is sea. `tools/data/earth-photos/make.py` works it out by comparing a small version of the photos with `land_colour.jpg` and `relief.jpg`, so run it again after changing either of those. Water is found by its colour near coasts, and everything dark counts as water about 3 km or more from land on the drawn map. A tile waits for the full outlines of its squares before it is coloured, because the light map leaves out small islands. After 8 seconds it makes do with the light map.

`CITY.see` decides how much of the photos shows. The reader's choice on the Map / Photo switch comes first and is remembered. Without one, photos show everywhere except on pages that colour in the land, and close to the streets of a mapped city, where the drawn map with its buildings takes over. Places with real 3D ground keep their own picture. North of about 74° and south of 58° the drawn map stays.

The service comes with no promise. After six failures in a row, or one if no photo has come yet, the drawn map comes back. Every two minutes the service is tried again, and the drawn map stays until a photo really comes. Meanwhile the site's own city photos (below) stand in where there are any. The tests never call the service: they start the browser with a rule that blocks it, and `tests/photos.mjs` answers in its place. EOX's credit has to stay on screen with the photos.

## Satellite photos

`tools/data/satellite/photo.py` picks clear Sentinel-2 days, evens out their colours and blends them; `pack.py` saves the result and `sheet.py` makes a sheet for checking. Water is evened out separately, and well away from land it is smoothed over a few km, so open sea shows colour but not real waves. Where the satellite takes no pictures of the open sea, the nearest water's colour fills the gap. `FIX` in `photo.py` lists places that need other months or more days. Each place has two WebP pictures in `img/photos/`, centred on its position in `data/streets/index.json`, covering the same distance each way, with straight latitude and longitude edges: `<file>-a` is 0.9 degrees tall (about 100 km, 1280 pixels) and `<file>-b` 0.185 degrees (about 20 km, 2048 pixels). `data/photos.json` maps each file name to its first and last year, for the credit on screen, which must stay. `CITY.drawPhotos` in `streets.js` draws them over the map, with soft edges and thin roads on top. `CITY.bar` shows the Map / Photo switch where there is a photo. These show only when the photos of the whole Earth can't be reached.

## Empires and trade routes

`empires.js` draws the Roman Empire, Silk Road and ocean trade pages. An entry with `realm` names a layer in `REALM`. `img/earth/rome.png` (640 by 400 squares of 0.1 degrees from 58 N, 12 W) and `silk.png` (648 by 288 squares of 0.25 degrees from 60 N, 12 W) are tall stacks of layers, one for each time a square changed hands: red holds the owner x 16 plus the high bits of (year + 600), green the low bits. An owner of 0 means outside the empires shown. `data/rome-roads.json` holds main and then secondary roads, as differences in hundredths of a degree, longitude first. `SILK` and `SHIP` list routes as `[from, to, kind, points, width]`. `cities`, `rivals` and `fights` are the labels, with their years.

## Evolution of life

`life.js` draws the dome from `data/life.json`; the row format is described at the top of `life.js`. Relationships come from the Open Tree of Life, with complex cells moved inside the Archaea. Dates are rounded from published estimates, or spaced evenly between dated branch points.

## Random button

`random` in `app.js` goes through every page in `data/entries.json` in a shuffled order before any page comes up again.

## Human anatomy

`body.js` draws `data/body/*.json`, simplified and recoloured from BodyParts3D, © The Database Center for Life Science, CC BY 4.0 (the credit in `sources.json` must stay). The file format is described at the top of `body.js`. `skin`, `muscle`, `blood`, `heartin`, `organ`, `lung`, `nerve` and `bone` share one frame and make up the Human page. The rest are single organs. The lung outlines and the spinal cord aren't in the source: the first is estimated from the airways and vessels, the second drawn to fit the spine.

The woman beside him is `f-skin`, `f-muscle` and so on, in the same frame and to the same scale. `pair` on the Human page is how far she stands to his left in metres (to his right beside an animal, which would otherwise be where she is). `f-own` holds the parts that only show among the organs: the milk glands and vagina. Her body is the Human Reference Atlas's united female, CC BY 4.0, a real woman of 1.66 m. The atlas has no skull, ribs, collarbones, shoulder blades, arms, feet, stomach or gullet, only a few muscles, and no vessels in the arms and legs. Those are the man's, reshaped by `tools/data/body/woman/`: bones both bodies have, her finger tips, eyes, teeth, brain, lungs and skin say where each point of his goes, long bones move whole, and the belly wall is let out round her organs. Nothing of his is left outside her skin. Her organs have no pages of their own: the organ pages stay with the man. Names that only she has always show, and the rest show once the view is close to her.

## Inside the cell
`cell.js` draws every page marked `micro:1`. `within` names the page it sits inside, `layers` lists packs in `data/cell/` (same format as `data/body/`), and `exhibit` is its real offset in metres. `CELL.scene` fades a sharper copy in as you close in, then fades its surroundings out. `ctl:'cell'` gives buttons that pick out one part; `ctl:'open'` gives a slice slider (`cut:[from,range,start]`, `cuty:1` slices from the top).
Real data: the cell and its parts (HeLa cell jrc_hela-2, OpenOrganelle, Janelia, CC BY 4.0); molecules (Protein Data Bank 6QZP, 1KX5, 8H9S, 7R5J, 1A3N, CC0); neuron (Tamas lab, NeuroMorpho.Org). Drawn in: the folds inside the mitochondrion, the air sacs, pores as simple rings, ribosomes as balls, all colours. Facts in the text are not yet checked against sources.

`plant.js` draws the plant cell. It has no data files: `MADE['plant/<layer>']` builds each layer in code, in micrometres, and `BODY.need` uses it in place of a download. `PLANT.plan` puts every part in place the same way each time, and `PLANT.PARTS` holds the buttons and what they say. The size (a capsule about 60 by 47 µm), about 100 chloroplasts and their volume (93 µm³) come from the sources on the page. The vacuole fills about 73% of the model, against 79% measured in spinach. The wall is drawn 1 µm thick (really about 0.15 µm), with about 220 mitochondria; positions, colours and the shapes of the small parts are illustrative.

## Famous buildings
`buildings.js` draws entries with `model:'build'` from `data/buildings/<id>.json` (format described at the top of the file). `blocks` names the file with the plain buildings around it (see below). `turn` picks the side you first see it from (degrees; 0 looks north, 90 looks west). Each entry's position must match the model's own origin.
Models: 3dmr.eu, user ysimonx, CC0. Ground is flat, so hills are missing. The Millau Viaduct stands on its deepest valley point. Six small street maps were added for landmarks outside the covered cities.

## Plain buildings
`skyline.js` draws the plain buildings, which rise out of the map as the view gets closer than about 10 km across. There are two kinds:

- **Around landmarks**, 5 km out: `data/skyline/<group>.json`. Landmarks within 9 km of each other share a file, named after the first of them in the alphabet, and each page names it: `blocks: "big-ben"`. Within 800 m every building is kept, with towers built up from their parts. Further out, low buildings are joined with neighbours of about the same height, and the smallest are left out. The outermost ones shrink towards the edge.
- **In the middle of each mapped city**: `z` in `data/streets/<city>.json` holds a height in metres for each outline in `b`.

Pieces about 1 km across are built one at a time, nearest first. Only one group is shown at once.

Plain buildings, landmarks and other models standing on the ground share one depth buffer, so whatever is nearer hides what is behind it. `BLD.f` says that one of them has already been drawn in this frame: the first clears the depth of the map, and the rest must not.

`clear: [near, far]` in a scene leaves out the plain buildings of a mapped city around a model that brings its own surroundings: all of them within `near` metres, and those over 40 m within `far` metres. Saturn V and Starship use it, because the real pads have towers today that would stand beside, or in front of, the ones in the models.

To make them again (needs numpy, scipy, pandas, shapely, pyarrow, rasterio and requests), from `tools/data/skyline/`: `index.py` once, then `far.py [group]` and `middles.py [city]`. Run `middles.py` after making a street map again. For a new landmark, add `blocks` to its page first; if it joins a group, its name may change the group's.

Heights come from, in this order: OpenStreetMap and the other maps in Overture Maps; the number of floors times 3.2 m; Google's height map, which covers Africa, South and South-East Asia and Latin America; and a guess from similar buildings within 300 m. Where OpenStreetMap heights exist to compare with, Google's were off by 5 m on average in São Paulo and Rio, and 10 m in Singapore, mostly by making tall towers too low.

## Stars around Sagittarius A*
`sstars.js` draws every page with `ss` (`'all'`, or the star to follow) from `data/sstars.json`; the row format is at the top of the file. Orbits are fixed ellipses at 8,277 parsecs around 4.297 million Suns, so the slow turning that relativity adds (about 0.2 degrees a lap for S2, 2 degrees for S301) isn't drawn. `tools/data/s-stars/make.py` reads the published tables. Left out as disputed or unbound: S62, S4711, S4714, S4716, S111.

## Nuclear fusion
`fusion.js` draws the page with `fuse`: the Sun cut open, and one reaction at its centre at true scale. `FUSE.nucleons` gives the place of each proton and neutron for a slider position from 0 to 3. Moving the slider flies down to the reaction, and the view buttons change the page's own `L`, so "Reset" returns to the view last chosen. While the page is open the ordinary Sun is hidden. The zones end at 25% and 70% of the way to the surface. Colours, paths and timing are illustrative. The specks between the two scales are only there to show movement, but the crowd of nuclei near 10 pm has the real average spacing for 150 g/cm³.

## Constellations
`constellations.js` draws `data/constellations.json`; the row format is at the top of `tools/data/constellations/make.py`. An entry with `con` is one constellation (its three-letter code) or the whole sky (`"all"`). `sky` is the middle of the figure at half the distance of its farthest star, and `wide` its half-width in degrees. All 88 have a page: those without a file in `pages/` are written from the star data by `FIG.entry`.
From Earth the camera sits exactly at the Sun, and `FIG.lensAt` changes the lens (`DIST` in `engine.js`) so that wide figures fit. Turning moves the camera out round the middle of the figure and back to the normal lens. Seven stars have no reliable distance: they are drawn level with the middle star of their figure and ringed.

## Outlines
`areas.js` draws the edge of the chosen place from `data/areas/`; the format is at the top of the file. `tools/data/outlines/make.py` builds it: states, regions, ranges, seas and lakes from Natural Earth (public domain); cities, boroughs and suburbs from Overture Maps (ODbL), chosen by name and by a believable number of people per km². Inside the mapped cities, water is cut away so shores show. Where no city boundary fits, the built-up area is drawn and labelled as such. Suburbs are listed only around the mapped cities. Natural Earth's edges for deserts and ranges are approximate, and its state borders follow who controls the land; Crimea and Sevastopol are described as disputed.

## Real 3D ground
`land.js` draws entries with `model:'land'` from `data/land/<id>.json` (format described at the top of the file). `tall` stretches the heights at first and `ctl:'relief'` gives the slider for it; far out, heights go back to true. `spots` are the view buttons. `light:1` with `ctl:'sunlight'` lights the bare shape from a Sun at any height, with real shadows, coming from the compass direction `sunfrom`. `sun1976` is its height in the Viking picture; the direction, 286 degrees, was worked out from the date, the latitude and that height.
`tools/data/mars/get.py` cuts the pieces it needs out of the USGS files, and `make.py` packs them. Another place on Mars needs a box in each. The Face has no height data at its north-west edge, so `make.py` fills it in.
`tools/data/earth-ground/` does the same for places on Earth, listed in `places.py`. Another place needs only a new entry there: `get.py` has heights about 10 m apart for the United States and about 30 m apart for everywhere else. Look at a few days' pictures before choosing them, because clouds gather on mountains even when a picture's cloud figure is low. `ctl:'ground'` gives the view buttons without the slider for heights, for places that are tall enough as they are. `sunfrom` is set to the Sun's direction in the satellite pictures, so the drawn shading and the shadows in the picture agree. While such a page is open, the map around it keeps the colours of the globe (`drawPatch`), and `make.py` matches the edges to them.
