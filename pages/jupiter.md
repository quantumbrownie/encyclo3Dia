---
name: Jupiter
kind: Planet
parent: solar-system
also: gas giant
facts:
  Across: About 139,820 km on average
  Day: About 9.9 hours
  Year: About 11.9 Earth years
  Moons: 115 recognised as of 2026
data: Wind speeds from spacecraft and Hubble, averaged by the British Astronomical Association. Magnetic field from NASA's Juno (the JRM33 model). Heat picture of the south pole from Juno's JIRAM camera.
sources:
  - Jupiter facts, NASA | https://science.nasa.gov/jupiter/jupiter-facts/
  - Jupiter fact sheet, NASA | https://nssdc.gsfc.nasa.gov/planetary/factsheet/jupiterfact.html
  - Size and shape measured by Juno, NASA, 2026 | https://science.nasa.gov/blogs/science-news/2026/02/04/nasas-juno-mission-redefines-size-shape-of-jupiter
  - Speeds of the jet streams, British Astronomical Association | https://britastro.org/jupiter/reference/jup_jets/Jetstreams-list-for-website.pdf
  - Belts, zones and clouds, The Planetary Society | https://www.planetary.org/articles/0708-jupiters-clouds-a-primer
  - Colours of the clouds, Southwest Research Institute | https://www.missionjuno.swri.edu/jupiter/atmosphere/
  - Jet streams go deep, NASA Jet Propulsion Laboratory, 2018 | https://www.jpl.nasa.gov/news/nasa-juno-finds-jupiters-jet-streams-are-unearthly/
  - Age and size of the Great Red Spot, American Geophysical Union, 2024 | https://news.agu.org/press-release/jupiters-great-red-spot-reborn-1800s/
  - First 3D view of the atmosphere, NASA Jet Propulsion Laboratory, 2021 | https://www.jpl.nasa.gov/news/nasas-juno-science-results-offer-first-3d-view-of-jupiter-atmosphere/
  - Clusters of cyclones at the poles, Adriani and others, 2018 | https://www.nature.com/articles/nature25491
  - Layers inside Jupiter, NASA Jet Propulsion Laboratory | https://www.jpl.nasa.gov/images/pia25062-jupiter-interior-graphic/
  - A dilute core, Militzer and others, 2022 | https://www.arxiv.org/pdf/2202.10041
  - Doubts about a giant impact, Durham University, 2025 | https://dur.ac.uk/departments/academic/physics/news/scientists-challenge-theory-behind-jupiters-mysterious-interior/
  - Magnetic field measured by Juno, Connerney and others, 2022 | https://ui.adsabs.harvard.edu/abs/2022JGRE..12707055C
  - Magnetosphere, Southwest Research Institute | https://www.missionjuno.swri.edu/jupiter/magnetosphere/
  - How strong a magnet Jupiter is, NASA | https://pwg.gsfc.nasa.gov/Education/wio.html
  - Webb looks at the auroras, NASA, 2025 | https://science.nasa.gov/missions/webb/nasas-webb-reveals-new-details-mysteries-in-jupiters-aurora
  - Moons that leave footprints in the aurora, NASA | https://science.nasa.gov/resource/auroral-footprints
  - Ring fact sheet, NASA | https://nssdc.gsfc.nasa.gov/planetary/factsheet/jupringfact.html
  - Rings made by small moons, NASA Jet Propulsion Laboratory, 1998 | https://www.jpl.nasa.gov/news/galileo-finds-jupiters-rings-formed-by-dust-blasted-off-small-moons/
  - Jupiter's moons, NASA Jet Propulsion Laboratory | https://www.jpl.nasa.gov/edu/pdfs/ss_jupitermoons.pdf
  - First sightings and first visitors, NASA | https://science.nasa.gov/mission/europa-clipper/europa-exploration-history
  - Comet Shoemaker-Levy 9, NASA | https://science.nasa.gov/science-research/planetary-science/the-lasting-impacts-comet-shoemaker-levy-9/
  - Where each piece hit, New Mexico State University | https://pds-atmospheres.nmsu.edu/data_and_services/atmospheres_data/shoemaker/shoemaker_levy9.html
  - Sizes of the marks, British Astronomical Association | https://britastro.org/jupiter/Jupiter_impact_SL9.pdf
  - Galileo's probe, NASA | https://science.nasa.gov/mission/galileo-jupiter-atmospheric-probe
  - Juno, Wikipedia, December 2026 | https://en.wikipedia.org/wiki/Juno_(spacecraft)
  - Europa Clipper, NASA, December 2026 | https://science.nasa.gov/mission/europa-clipper/
  - Juice, Wikipedia, December 2026 | https://en.wikipedia.org/wiki/Jupiter_Icy_Moons_Explorer
scene:
  size: 139820000
  model: "body"
  img: "jupiter"
  el: [5.2029,0.0484,1.304,34.396,14.728,100.474,0.083086]
  pole: [268.06,64.5]
  color: "#e8c49a"
  flat: 0.065
  winds: [[68.4,31.1],[63.8,19.6],[55.8,20.6],[47.4,21.3],[42.7,22.3],[39.3,-17.8],[35.1,37.3],[31.1,-26.8],[23.7,148.5],[17,-21.5],[7.2,108.7],[-0.4,75.9],[-7.2,139.7],[-19.5,-58.6],[-26.5,49],[-32.3,-16.4],[-36.3,38.2],[-43.1,42.7],[-52.7,41.1],[-61,25.3],[-66.9,29.4]]
  whirls: [[-22,-53.2,9.5,6.2,5]]
  gases: [["Hydrogen",89.8],["Helium",10.2]]
  cap: {"img":"jupiter_s.webp","reach":10,"whirls":[[-0.134,0.493,0.3],[0.523,0.279,0.28],[-0.58,-0.028,0.3],[0.067,-0.11,0.3],[-0.261,-0.583,0.3],[0.526,-0.438,0.28]]}
  inside: [["Blurry core",38000,"#f2b968"],["Metallic hydrogen",56500,"#8f8fb8"],["Outer layers",69911,"#d9b48c"]]
  slice: [20,55]
  field: "jupiter.json"
  faint: [["Halo",89400,123000,0.5,"#b98a6a",180],["Main ring",123000,128940,1,"#f0b080",0],["Gossamer rings",128940,221900,0.12,"#c79a80",-55]]
  scars: [["A",-47.2,176,6000],["C",-47.3,138,6000],["D",-47.4,-33,2500],["E",-47.4,-153,7000],["G",-47.5,-26,12500],["H",-47.6,-99,7000],["K",-47.7,82,11500],["L",-47.8,12,11500],["Q1",-47.8,-63,5000],["R",-47.9,-42,5000],["S",-48.1,-33,5500],["W",-48,77,5000]]
  look: {"Bands of wind":[4,-100,1.45],"The Great Red Spot":[-18,-53,0.55],"What it’s made of":[10,60,1.6],"Storms at the poles":[-86,-60,0.38],"A giant magnet":[12,-50,7],"Auroras":[62,175,0.95],"Faint rings":[14,-20,3.6],"Four big moons":[24,-54,30],"A comet crash":[-34,-30,1.3],"Spacecraft":[8,-4,1.5]}
  pins: {"The Great Red Spot":[["Great Red Spot",-22,-53.2]],"A comet crash":[["Fragment G",-47.5,-26],["Fragment H",-47.6,-99],["Fragment K",-47.7,82],["Fragment L",-47.8,12],["Fragment E",-47.4,-153]],"Spacecraft":[["Galileo’s probe, 1995",6.5,-4.4]]}
---
The largest planet, with more than twice the mass of all the others put together. It spins once in less than 10 hours, so fast that it bulges at the equator and is about 9,300 km shorter from pole to pole.

## Bands of wind | winds

Jupiter’s stripes are clouds stretched out by jet streams that blow in opposite directions, some at more than 500 km/h. The pale stripes, called zones, are topped with high white clouds of ammonia ice. In the darker belts those clouds are thin, so deeper, browner ones show through. The winds reach about 3,000 km down.

## The Great Red Spot | winds

A storm wider than Earth, turning anticlockwise between two jet streams. It is about 14,000 km wide and has shrunk a lot: in 1879 it was 39,000 km. People have watched it since at least 1831. Winds at its edge reach about 450 km/h, and it goes down roughly 350 to 500 km. Nobody is sure what gives it its colour.

## What it’s made of | gases

Jupiter is mostly hydrogen and helium, like the Sun, with small amounts of methane, ammonia and water. There is no ground to stand on. The gas just gets thicker, hotter and more squeezed on the way down, until it becomes a liquid.

## Storms at the poles | cap

The stripes give way to storms near the poles. At the south pole, five cyclones stood in a ring around a sixth when Juno arrived, each about 5,600 to 7,000 km wide. The north pole has eight around one. They nearly touch but don’t merge, and they have stayed in about the same places for years.

## Inside Jupiter | inside

Deep down, the pressure is so great that hydrogen conducts electricity like a metal. Drops of helium may rain down through the top of that layer. The core isn’t a solid ball. It seems to be rock and ice mixed with hydrogen, fading out at about half of the way to the surface. How it got that way isn’t settled: a giant crash was one idea, but simulations in 2025 argued against it.

## A giant magnet | field

Currents in the metallic hydrogen make the strongest magnetic field of any planet. As a magnet, Jupiter is about 20,000 times as powerful as Earth. The space it controls stretches away from the Sun as a tail about 1 billion km long, reaching the orbit of Saturn. Radiation trapped close to the planet can damage spacecraft.

## Auroras | aurora

Jupiter’s auroras are hundreds of times brighter than Earth’s. Electrons race down the magnetic field and make the air glow in rings around both poles. Much of the material comes from volcanoes on Io, which is linked to Jupiter by an electric current. Where that current arrives, it leaves a glowing footprint.

## Faint rings | rings

Voyager 1 found Jupiter’s rings in 1979. They are dark dust, too thin to see easily unless the Sun is behind them. The dust is knocked off four small moons when meteoroids hit them. The main ring is about 6,000 km wide, with a thick halo inside it and two even fainter rings outside.

## Four big moons | moons

Galileo Galilei saw four moons beside Jupiter in 1610, which helped show that Earth isn’t the centre of everything. Io, Europa and Ganymede keep time: Io goes round four times and Europa twice for each lap of Ganymede. Callisto is farther out, and takes about 17 days. The other known moons are much smaller.

## A comet crash | scars

In July 1994, about 21 pieces of a broken comet, Shoemaker-Levy 9, hit Jupiter over six days. The largest marks were more than 10,000 km wide, close to the size of Earth. The dark clouds could be seen for months before the winds spread them out.

## Spacecraft | around

Pioneer 10 was the first visitor, in 1973, and Voyager 1 and Voyager 2 flew past in 1979. In 1995 the Galileo spacecraft dropped a probe into the clouds, which sent back data for 58 minutes. Juno has been in orbit since 2016. Two more are on their way to study the icy moons: Europa Clipper, due in 2030, and Europe’s Juice, due in 2031.
