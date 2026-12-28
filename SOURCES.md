# Sources and licences

<!-- Made from sources.json by tools/build.mjs. Edit that file instead. -->

The code is under the [MIT licence](LICENSE), and the words in `pages/` are under [CC BY-SA 4.0](LICENSE-TEXT.md). The data, pictures and models below came from other people and keep their own licences. Paths are inside `site/`.

If you reuse something from this list, follow its licence and credit its makers. ODbL and CC BY-SA also ask you to share your changes under the same licence.

## Planets and moons

- **[Mars, Moon and Venus maps](https://www.solarsystemscope.com/textures/).** Solar System Scope, from NASA data. Licence: CC BY 4.0. Changed here: colours, contrast and size. Files: `img/mars.jpg`, `img/moon.jpg`, `img/venus.jpg`.
- **[Pictures of Mercury](https://asc-pds-services.s3.us-west-2.amazonaws.com/?list-type=2&prefix=mosaic/Mercury_MESSENGER_MDIS).** NASA/Johns Hopkins University Applied Physics Laboratory/Carnegie Institution of Washington, MESSENGER. Map by the USGS Astrogeology Science Center. Licence: Public domain. Changed here: made smaller, two maps joined into one, gaps filled, the north pole cut out. Files: `img/mercury.jpg`, `img/mercury_c.webp`, `img/mercury_p.webp`.
- **[Heights of Mercury](https://asc-pds-services.s3.us-west-2.amazonaws.com/?list-type=2&prefix=mosaic/Mercury_Messenger_USGS_DEM).** NASA, MESSENGER. Map by the USGS Astrogeology Science Center (Becker and others, 2016). Licence: Public domain. Changed here: made smaller, turned into grey values and a shading map. Files: `img/mercury_h.webp`, `img/mercury_n.jpg`.
- **[Mercury’s magnetic field](https://ntrs.nasa.gov/citations/20120009897).** Worked out here from the position that Anderson and others (2012) found. Licence: Made for this project. Files: `data/field/mercury.json`.
- **[Radar map and heights of Venus](https://asc-pds-services.s3.us-west-2.amazonaws.com/?list-type=2&prefix=mosaic/Venus_Magellan).** NASA/JPL, Magellan. Map by the USGS Astrogeology Science Center. Licence: Public domain. Changed here: made smaller, gaps filled, Maat Mons cut out and coloured. Files: `img/venus_s.webp`, `img/venus_h.webp`, `data/land/maat-mons.json`.
- **[Heights of the Moon](https://asc-pds-services.s3.us-west-2.amazonaws.com/?list-type=2&prefix=mosaic/Lunar_LRO_LOLA_Global_LDEM_118m).** NASA, Lunar Reconnaissance Orbiter LOLA. Map by the USGS Astrogeology Science Center. Licence: Public domain. Changed here: made smaller and turned into grey values. The ground that never sees the Sun was worked out here. Files: `img/moon_h.webp`, `img/moon_p.webp`.
- **[Ground of the crater Tycho](https://asc-pds-services.s3.us-west-2.amazonaws.com/?list-type=2&prefix=mosaic/Lunar_LRO_LROC-WAC_Mosaic_global_100m_June2013).** NASA/GSFC/Arizona State University, Lunar Reconnaissance Orbiter LOLA and LROC. Map by the USGS Astrogeology Science Center. Licence: Public domain. Changed here: cut out, with the colours of the Moon map. Files: `data/land/tycho.json`.
- **[The crash that made the Moon](https://doi.org/10.1038/35089010).** Simulated here, following Canup and Asphaug (2001). Licence: Made for this project. Files: `data/moon/crash.bin`.
- **[Shape of the ground on the Moon](https://pds-geosciences.wustl.edu/missions/lro/lola.htm).** NASA, LRO LOLA elevation model. Licence: Public domain. Changed here: turned into a shading map. Files: `img/moon_n.jpg`.
- **[Shape of the ground on Mars](https://pds-geosciences.wustl.edu/missions/mgs/mola.html).** NASA, MGS MOLA elevation model. Licence: Public domain. Changed here: turned into a shading map. Files: `img/mars_n.jpg`.
- **[Ground of Olympus Mons and Valles Marineris](https://astrogeology.usgs.gov/search/map/mars_mgs_mola_dem_463m).** Heights: NASA, Mars Global Surveyor MOLA. Detail: NASA, Viking orbiters. Both maps by the USGS Astrogeology Science Center. Overall colour: Solar System Scope, from NASA data. Licence: Public domain (heights and detail), CC BY 4.0 (colour). Changed here: cut out, made smaller, and Viking detail laid over the colours of the globe. Files: `data/land/olympus-mons.json`, `data/land/valles-marineris.json`.
- **[Ground of the Face of Mars](https://stac.astrogeology.usgs.gov/docs/).** Heights: USGS Astrogeology Science Center, from NASA/JPL/MSSS Context Camera pictures. Photo: NASA/JPL-Caltech/University of Arizona, HiRISE PSP_003234_2210. Licence: CC0 1.0. Changed here: two height models joined, a gap at the north-west edge filled in, photo tinted and moved to fit. Files: `data/land/face-of-mars.json`.
- **[Heights of the whole of Mars](https://astrogeology.usgs.gov/search/map/mars_mgs_mola_dem_463m).** NASA, Mars Global Surveyor MOLA. Map by the USGS Astrogeology Science Center. Licence: Public domain. Changed here: made smaller and turned into grey values. Files: `img/mars_h.webp`.
- **[Shape of Phobos](https://astrogeology.usgs.gov/search/map/phobos_mars_express_hrsc_dem_global_100m).** German Aerospace Center (Willner and others, 2010), from ESA Mars Express and NASA Viking pictures. Published by the USGS Astrogeology Science Center. Licence: Public domain. Changed here: smoothed slightly and made smaller. Files: `img/phobos_h.png`.
- **[Surface of Phobos](https://astrogeology.usgs.gov/search/map/phobos_viking_global_mosaic_5m).** NASA Viking orbiters. Mosaic by Phil Stooke, University of Western Ontario, published by the USGS Astrogeology Science Center. Licence: Public domain. Changed here: made smaller. Files: `img/phobos.jpg`.
- **[Ceres and Europa maps](https://github.com/Stellarium/stellarium/tree/master/textures).** Oleg Pluton (Helleformer), via Stellarium. Licence: CC BY 4.0. Changed here: size and brightness. Files: `img/ceres.jpg`, `img/europa.jpg`.
- **[Pluto map](https://github.com/Stellarium/stellarium/tree/master/textures).** Kexitt, processed by Oleg Pluton, via Stellarium. Licence: CC BY 4.0. Changed here: size and brightness. Files: `img/pluto.jpg`.
- **[Callisto map](https://github.com/Stellarium/stellarium/tree/master/textures).** John van Vliet, modified by RVS, via Stellarium. Licence: CC BY-SA. Changed here: size and brightness. Files: `img/callisto.jpg`.
- **[Jupiter map](https://github.com/CelestiaProject/CelestiaContent).** © 2018 Askaniy Anpilogov, with NASA/JPL-Caltech/SSI/SwRI/MSSS/ASI/INAF/JIRAM/Björn Jónsson, via Celestia. Licence: CC BY 3.0. Changed here: size and brightness. Files: `img/jupiter.jpg`.
- **[Earth's magnetic field in space](https://github.com/tsssss/geopack).** T89 model by Nikolai Tsyganenko, as written in Python by Sheng Tian (geopack). Licence: MIT. Changed here: field lines traced from the model. Files: `data/field/earth.json`.
- **[Jupiter's magnetic field](https://github.com/mattkjames7/libinternalfield).** JRM33 model from NASA's Juno (Connerney and others, 2022), as listed in libinternalfield by Matt James. Licence: MIT. Changed here: field lines traced from the model. Files: `data/field/jupiter.json`.
- **[The Sun's corona in ultraviolet light, 10 September 2025](https://images.nasa.gov/details/PIA26681).** NASA/SDO, PIA26681. Licence: Free to reuse with credit (NASA/JPL image policy). Changed here: cropped, made smaller, and the caption taken off. Files: `img/sun_corona.webp`.
- **[Heat from Jupiter's south pole](https://photojournal.jpl.nasa.gov/catalog/PIA23556).** NASA/JPL-Caltech/SwRI/ASI/INAF/JIRAM, PIA23556. Licence: Free to reuse with credit (NASA/JPL image policy). Changed here: centred on the pole and made smaller. Files: `img/jupiter_s.webp`.
- **[Saturn map](https://github.com/CelestiaProject/CelestiaContent).** © 2019 Askaniy Anpilogov, with NASA/JPL-Caltech/Björn Jónsson, via Celestia. Licence: CC BY 3.0. Changed here: size and brightness. Files: `img/saturn.jpg`.
- **[Ganymede map](https://github.com/CelestiaProject/CelestiaContent).** © 2019 Askaniy Anpilogov, with NASA/JPL-Caltech/ASI/USGS, Björn Jónsson and SwRI/MSSS/Brian Swift, via Celestia. Licence: CC BY 3.0. Changed here: size and brightness. Files: `img/ganymede.jpg`.
- **[Io map](https://github.com/CelestiaProject/CelestiaContent).** ItzImcool (2024–2025) and AstroChara (2026), with NASA/JPL-Caltech/ASI/USGS, Gerald Eichstädt, Jason Perry and John Rogers, via Celestia. Licence: CC BY 4.0. Changed here: size and brightness. Files: `img/io.jpg`.
- **[Titan map](https://github.com/CelestiaProject/CelestiaContent).** Gordan Ugarković, Kevin M. Gill, ShadowDragon777 and AstroChara, via Celestia. Licence: CC BY 4.0. Changed here: size and brightness. Files: `img/titan.jpg`.
- **[Saturn’s rings](https://photojournal.jpl.nasa.gov/catalog/PIA11142).** NASA/JPL/Space Science Institute, PIA11142. Licence: Free to reuse with credit (NASA/JPL image policy). Changed here: averaged into one row of colours. How much light each ring stops is estimated. Files: `img/rings.png`.
- **[Saturn’s hexagon](https://photojournal.jpl.nasa.gov/catalog/PIA17652).** NASA/JPL-Caltech/SSI/Hampton University, PIA17652. Licence: Free to reuse with credit (NASA/JPL image policy). Changed here: centred on the pole and made smaller. Files: `img/saturn_n.webp`.
- **[Saturn’s magnetic field](https://github.com/mattkjames7/libinternalfield).** Cassini 11 model from NASA’s Cassini (Dougherty and others, 2018), as listed in libinternalfield by Matt James. Licence: MIT. Changed here: field lines traced from the model. Files: `data/field/saturn.json`.
- **[Titan’s ground in infrared](https://photojournal.jpl.nasa.gov/catalog/PIA22770).** NASA/JPL-Caltech/Univ. Arizona, PIA22770, with seas from PIA17655. Licence: Free to reuse with credit (NASA/JPL image policy). Changed here: tinted, turned, and seas added. Files: `img/titan_s.webp`.
- **[Titan’s northern seas](https://photojournal.jpl.nasa.gov/catalog/PIA17655).** NASA/JPL-Caltech/ASI/USGS, PIA17655. Licence: Free to reuse with credit (NASA/JPL image policy). Changed here: centred on the pole and tinted. Files: `img/titan_n.webp`.
- **[Maps of Enceladus, Mimas, Tethys, Dione, Rhea and Iapetus](https://photojournal.jpl.nasa.gov/catalog/PIA18435).** NASA/JPL-Caltech/Space Science Institute/Lunar and Planetary Institute, PIA18434 to PIA18439. Licence: Free to reuse with credit (NASA/JPL image policy). Changed here: size and brightness, with the boosted colours toned down. Files: `img/enceladus.jpg`, `img/enceladus_s.webp`, `img/mimas.jpg`, `img/tethys.jpg`, `img/dione.jpg`, `img/rhea.jpg`, `img/iapetus.jpg`.
- **[Uranus map](https://github.com/Stellarium/stellarium/tree/master/textures).** Oleg Pluton (Helleformer), via Stellarium. Licence: CC BY 4.0. Changed here: size and brightness, bands made softer, and a pale northern cap added, as seen by the Webb and Hubble telescopes. Files: `img/uranus.jpg`.
- **[Neptune maps](https://www.solarsystemscope.com/textures/).** Solar System Scope, from NASA data. Licence: CC BY 4.0. Changed here: colours, contrast and size, and the Great Dark Spot of 1989 taken out. Files: `img/neptune.jpg`, `img/neptune_1989.webp`.
- **[The rings of Uranus](https://pds-rings.seti.org/uranus/uranus_rings_table.html).** encyclo3Dia, from the table of rings by the Ring-Moon Systems Node. Licence: Made for this project. Changed here: drawn from the distance and darkness of each ring, with thin rings drawn wider. Files: `img/uranus_rings.png`.
- **[Uranus’s magnetic field](https://github.com/mattkjames7/libinternalfield).** AH5 model from Voyager 2 and auroras (Herbert, 2009), as listed in libinternalfield by Matt James. Licence: MIT. Changed here: field lines traced from the model. Files: `data/field/uranus.json`.
- **[Neptune’s magnetic field](https://github.com/mattkjames7/libinternalfield).** NMOH model from Voyager 2 (Holme and Bloxham, 1996), as listed in libinternalfield by Matt James. Licence: MIT. Changed here: field lines traced from the model. Files: `data/field/neptune.json`.
- **[Triton map](https://photojournal.jpl.nasa.gov/catalog/PIA18668).** NASA/JPL-Caltech/Lunar and Planetary Institute, PIA18668. Licence: Free to reuse with credit (NASA/JPL image policy). Changed here: size, with the boosted colours toned down and the unseen part made plain grey. Files: `img/triton.jpg`.
- **[Umbriel and Titania maps](https://github.com/Stellarium/stellarium/tree/master/textures).** Kexitt, processed by Oleg Pluton, via Stellarium. Licence: CC BY 4.0. Changed here: size and brightness. Files: `img/umbriel.jpg`, `img/titania.jpg`.
- **[Miranda, Ariel, Oberon and Nereid maps](https://github.com/Stellarium/stellarium/tree/master/textures).** Snowfall, processed by Oleg Pluton, via Stellarium. Licence: CC BY 4.0. Changed here: size and brightness. Files: `img/miranda.jpg`, `img/ariel.jpg`, `img/oberon.jpg`, `img/nereid.jpg`.
- **[Proteus map](https://github.com/Stellarium/stellarium/tree/master/textures).** Oleg Pluton (Helleformer), via Stellarium. Licence: CC BY 4.0. Changed here: size and brightness. Files: `img/proteus.jpg`.

## Earth

- **[Satellite colours](https://visibleearth.nasa.gov/collection/1484/blue-marble).** NASA Blue Marble. Licence: Public domain. Files: `img/earth.jpg`.
- **[Ground of the Grand Canyon](https://www.usgs.gov/3d-elevation-program).** Heights: U.S. Geological Survey, 3D Elevation Program. Colour: contains modified Copernicus Sentinel data 2026. Colour at the edges: © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium. Licence: Public domain (heights), Copernicus Sentinel data terms (colour), CC BY 4.0 (colour at the edges). Changed here: cut out and made smaller, middle value of three clear days in June and July 2026, haze taken off, edges matched to the globe. Files: `data/land/grand-canyon.json`.
- **[Colours of the land, 2021](https://registry.opendata.aws/esa-worldcover-vito-composites/).** © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium. Licence: CC BY 4.0. Changed here: size and brightness, and coasts filled outwards. Files: `img/earth/land_colour.jpg`.
- **[Relief and sea depth](https://www.ncei.noaa.gov/products/etopo-global-relief-model).** NOAA ETOPO1, with Natural Earth ice and lakes. Styled after Ehmel & Müller’s Butterfly World Map, for the Butterfly Travel Map. Licence: Public domain. Files: `img/earth/relief.jpg`, `img/earth_bump.jpg`, `img/earth/land.png`.
- **[City lights](https://earthdata.nasa.gov/gibs).** NASA Black Marble (VIIRS), via NASA GIBS. Licence: Public domain. Files: `img/earth/lights.jpg`.
- **[Clouds, 16 to 19 December 2026](https://registry.opendata.aws/noaa-gmgsi/).** NOAA GMGSI infrared mosaics. Licence: Public domain. Files: `img/earth/c*.webp`.
- **[Sea temperature and sea ice, 19 December 2026](https://www.ncei.noaa.gov/products/optimum-interpolation-sst).** NOAA OISST. Licence: Public domain. Files: `img/earth/sst.png`, `img/earth/ice.png`.
- **[Jet streams and surface winds](https://registry.opendata.aws/noaa-gfs-bdp-pds/).** NOAA GFS wind analyses, 2026. Licence: Public domain. Files: `img/earth/jet.png`, `img/earth/wind_*.png`.
- **[Ocean currents, 19 December 2026](https://registry.opendata.aws/noaa-rtofs/).** Worked out from NOAA RTOFS sea-surface height. Licence: Public domain. Files: `img/earth/currents.png`.
- **[Plate motion](https://doi.org/10.1029/2011GC003751).** Worked out here from the NNR-MORVEL56 rotation poles (Argus and others, 2011). Licence: Made for this project. Files: `img/earth/drift.png`.
- **[Aurora strength (a number in the code)](https://kp.gfz.de/).** Kp index, GFZ Potsdam. Licence: CC BY 4.0.
- **[Plate edges](https://github.com/fraxen/tectonicplates).** Bird (2003), PB2002, digitised by Hugo Ahlenius. Licence: ODC-BY 1.0. Files: `data/plates.json`.
- **[Earthquakes of magnitude 6.3 and up, 1976 to 26 December 2026](https://earthquake.usgs.gov/earthquakes/search/).** USGS. Licence: Public domain. Files: `data/plates.json`.
- **[Volcano positions](https://volcano.si.edu/gvp_termsofuse.cfm).** Global Volcanism Program, Volcanoes of the World, Smithsonian Institution. Licence: Smithsonian terms of use. **Note:** The Smithsonian’s general terms invite personal, educational and non-commercial use. Only positions are used here. Ask them before using this part commercially. Files: `data/plates.json`.
- **[Ancient Earth: maps, coastlines and plate positions](https://zenodo.org/records/5460860).** PALEOMAP PaleoDEMs (Scotese and Wright, 2018) and plate model (Scotese, 2016). Licence: CC BY 4.0. Changed here: recoloured. Files: `data/past.json`, `data/past/*.json`.
- **[Ice sheets, ground movement and sea level](https://doi.org/10.1038/s41467-021-21469-w).** PaleoMIST 1.0, Gowan and others, 2021. Licence: CC BY 4.0. Changed here: packed into pictures. Files: `img/earth/ice_thick.png`, `img/earth/ground_shift.png`.
- **[Sea floor for the ice age page](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).** Terrain Tiles on AWS, from ETOPO1 and other public data. Licence: Public domain, with credit. Files: `img/earth/depth.png`.
- **[Fires on the 15th of each month of 2026](https://registry.opendata.aws/noaa-jpss/).** NOAA, VIIRS active fires from the NOAA-20 satellite. Licence: Public domain. Changed here: counted on a map of quarter degrees, with gas flares, volcanoes and other steady heat left out. Files: `img/earth/fires.png`.

## Places

- **[Close-up map: coastlines, borders, rivers, lakes and urban areas](https://www.naturalearthdata.com/).** Natural Earth. Licence: Public domain. Files: `data/map.json`.
- **[Towns and populations](https://www.geonames.org/).** GeoNames. Licence: CC BY 4.0. Changed here: shortened. Files: `data/places.json`.
- **[Country facts](https://github.com/mledoze/countries).** mledoze/countries. Licence: ODbL 1.0. Changed here: shortened, joined with Natural Earth outlines. Files: `data/countries.json`.
- **[City street maps](https://www.openstreetmap.org/copyright).** © OpenStreetMap contributors, through Protomaps. Licence: ODbL 1.0. Changed here: simplified. Files: `data/streets/*.json`.
- **[Satellite photos of cities](https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice).** Contains modified Copernicus Sentinel data 2023 to 2026 (Sentinel-2, European Space Agency), from Element 84's open copy on Amazon Web Services. Licence: Free to reuse with this credit (Copernicus Sentinel data terms). Changed here: several clear days blended, colours evened out and brightened, open sea smoothed and its gaps filled, cropped. Files: `img/photos/*.webp`, `data/photos.json`.
- **[Outlines of states, regions, seas and lakes](https://www.naturalearthdata.com/).** Natural Earth. Licence: Public domain. Files: `data/areas/*.json`.
- **[Outlines of cities, boroughs and suburbs](https://docs.overturemaps.org/attribution/).** © OpenStreetMap contributors, Overture Maps Foundation. Licence: ODbL 1.0. Changed here: simplified. Files: `data/areas/*.json`.

## Buildings

- **[Models of famous buildings](https://3dmr.eu/).** ysimonx, from the 3D Model Repository. The Eiffel Tower and Statue of Liberty were made for this project. Licence: CC0 1.0. Changed here: smaller textures. Files: `data/buildings/*.json`.
- **[Plain buildings around them, and in the middle of mapped cities](https://docs.overturemaps.org/attribution/).** © OpenStreetMap contributors, Overture Maps Foundation, with buildings from Microsoft and others. Licence: ODbL 1.0. Changed here: simplified, small ones joined together, some heights estimated. Files: `data/skyline/*.json`, `data/streets/*.json`.
- **[Heights of many of them in Africa, Asia and Latin America](https://sites.research.google/gr/open-buildings/temporal/).** Google Open Buildings 2.5D Temporal, which uses Copernicus Sentinel-2 data. Licence: CC BY 4.0. Changed here: averaged over each building. Files: `data/skyline/*.json`, `data/streets/*.json`.

## Space

- **[Milky Way map](https://www.esa.int/ESA_Multimedia/Images/2025/01/The_best_Milky_Way_map_by_Gaia).** ESA/Gaia/DPAC, Stefan Payne-Wardenaar. Licence: CC BY-SA 3.0 IGO. Changed here: brightened, sharpened, Sagittarius dwarf removed. Files: `img/galaxy.jpg`.
- **[Andromeda Galaxy](https://noirlab.edu/public/images/noao-m31fsqblock/).** KPNO/NOIRLab/NSF/AURA/Adam Block. Licence: CC BY 4.0. Changed here: turned, cropped, foreground stars, sky glow and the companion galaxy M32 removed, middle drawn separately. Files: `img/m31.jpg`.
- **[Triangulum Galaxy](https://noirlab.edu/public/images/noao-m33_opt/).** T.A. Rector (NRAO/AUI/NSF and NOIRLab/NSF/AURA) and M. Hanna (NOIRLab/NSF/AURA). Licence: CC BY 4.0. Changed here: turned, cropped, foreground stars and sky glow removed, green cast corrected. Files: `img/m33.jpg`.
- **[Large and Small Magellanic Clouds](https://noirlab.edu/public/images/noirlab2030a/).** CTIO/NOIRLab/NSF/AURA/SMASH/D. Nidever (Montana State University). Image processing: Travis Rector (University of Alaska Anchorage), Mahdi Zamani and Davide de Martin. Licence: CC BY 4.0. Changed here: turned, cropped, sky glow and a star cluster in front removed. The small cloud is noirlab2030b. Files: `img/lmc.jpg`, `img/smc.jpg`.
- **[Colours of the M87 galaxy](https://noirlab.edu/public/images/noao-m87block/).** Measured here from a picture by KPNO/NOIRLab/NSF/AURA/Adam Block. Licence: CC BY 4.0.
- **[Sky background](https://www.cosmos.esa.int/web/gaia).** ESA/Gaia/DPAC, Sandro Moreira and André Moitinho, Gaia DR4. Licence: CC BY-SA 3.0 IGO. Changed here: contrast raised. Files: `img/gaiasky.jpg`.
- **[Hot stars, Cepheids and black holes](https://www.cosmos.esa.int/web/gaia-users/license).** ESA/Gaia/DPAC, Gaia DR4. Cepheid distances worked out here from their periods. Licence: CC BY-SA 3.0 IGO. Files: `data/gaia.json`.
- **[Bright stars](https://www.astronexus.com/hyg).** HYG database, David Nash. Licence: CC BY-SA 4.0. Changed here: shortened. Files: `data/stars.json`.
- **[Constellation figures](https://github.com/Stellarium/stellarium/tree/master/skycultures/modern).** Lines from Stellarium’s modern sky culture, by the Stellarium team. Star positions and distances from the HYG database, David Nash. Licence: CC BY-SA 4.0. Changed here: joined together and shortened. Files: `data/constellations.json`.
- **[Exoplanets, 26 December 2026](https://exoplanetarchive.ipac.caltech.edu/).** NASA Exoplanet Archive. Licence: Free to use with credit. Files: `data/exoplanets.json`.
- **[Artist’s impressions of exoplanets and black holes](https://commons.wikimedia.org/).** NASA, ESA, ESO and others. Each picture’s maker, licence and page are listed in data/art.json and shown under it. Licence: Public domain, CC BY 4.0 or free to use with credit. Changed here: smaller. Files: `img/art/*`, `data/art.json`.
- **[Stars around Sagittarius A*](https://doi.org/10.3847/1538-4357/aa5c41).** Orbits published by Gillessen and others 2017 (ApJ 837, 30), GRAVITY Collaboration 2022 (A&A 657, L12) and Abd El Dayem and others 2026 (arXiv 2607.12664, first of two possible orientations). Licence: Published measurements, credited. Files: `data/sstars.json`.
- **[Paths of Voyager, Halley’s Comet, Webb and Artemis II, and planet positions](https://ssd.jpl.nasa.gov/horizons/).** JPL Horizons. Licence: Public domain. Files: `data/voyager-1.json`, `data/voyager-2.json`, `data/halley.json`, `data/webb.json`, `data/artemis.json`.
- **Path of Apollo 11.** Worked out here from NASA’s recorded departure from Earth orbit. It is not tracking data. Licence: Made for this project. Files: `data/apollo.json`.
- **[Space station and Hubble orbits (numbers in their page files)](https://celestrak.org/).** CelesTrak, 27 December 2026. Licence: Free to use with credit.
- **Electron clouds.** Calculated for this project (local density approximation, non-relativistic). Licence: Made for this project. Files: `data/elements.json`.
- **Moving molecules of water and ice.** Simulated for this project with OpenMM and the TIP4P/2005 model of water. The ice crystal was laid out with GenIce. Licence: Made for this project. Files: `data/water/liquid.bin`, `data/water/ice.bin`.

## Life

- **[Human anatomy](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/desc.html).** BodyParts3D, © The Database Center for Life Science. Licence: CC BY 4.0. Changed here: simplified and recoloured; the lung outlines and spinal cord were added. Files: `data/body/*.json`.
- **[The cell and its parts](https://openorganelle.janelia.org/).** HeLa cell jrc_hela-2, OpenOrganelle, Janelia Research Campus (Heinrich and others 2021, Xu and others 2021). Licence: CC BY 4.0. Changed here: simplified and recoloured; ribosomes, pores and inner folds drawn in. Files: `data/cell/*.json`.
- **[Molecules](https://www.rcsb.org/).** Protein Data Bank entries 6QZP, 1KX5, 8H9S, 7R5J and 1A3N. Licence: CC0 1.0. Changed here: simplified and recoloured. Files: `data/cell/*.json`.
- **[Neuron](https://neuromorpho.org/).** Tamás lab, through NeuroMorpho.Org. Licence: CC BY 4.0. Changed here: turned into a surface. Files: `data/cell/neuron.json`.
- **Living animals.** Drawn for this project from the usual proportions of each animal. Licence: Made for this project. Files: `data/animals/*.json`.
- **[Tree of life](https://tree.opentreeoflife.org/about/licenses).** Open Tree of Life, synthesis 16.1. Dates are rounded from published estimates. Licence: CC0 1.0. Files: `data/life.json`.
- **[Dinosaur finds](https://paleobiodb.org/).** Paleobiology Database, moved back in time with the PALEOMAP plate model. Licence: CC BY 4.0. Files: `data/dinos.json`.
- **[DNA and the proteins that work on it](https://www.rcsb.org/).** Protein Data Bank entries 1BNA, 5F9R, 5FLM, 6TNY, 6XTX and 7AHL. Licence: CC0 1.0. Changed here: simplified and recoloured; stretches of DNA and RNA that weren't seen were drawn in. Files: `data/dna/polymerase.json`, `data/dna/scissors.json`, `data/dna/pore.json`, `data/dna/helicase.json`, `data/dna/copier.json`, `data/dna/dna.json`.
- **[Bands on human chromosomes](https://genome.ucsc.edu/).** UCSC Genome Browser, University of California, Santa Cruz (hg38, cytoBandIdeo). Licence: Free for any use. Files: `data/dna/dna.json`.
- **[Cytochrome c in ten living things](https://www.uniprot.org/).** UniProt Consortium. Licence: CC BY 4.0. Changed here: lined up, without the first unit. Files: `data/dna/dna.json`.

## History

- **[Handwritten digits, and a small network trained to read them](https://archive.ics.uci.edu/dataset/80/optical+recognition+of+handwritten+digits).** Digits by E. Alpaydin and C. Kaynak, UC Irvine Machine Learning Repository. Changed: a small network was trained on them for this site. Licence: CC BY 4.0. Files: `data/digits.json`.
- **[Roman Empire to AD 200](https://github.com/AWMC/geodata).** Ancient World Mapping Center, by way of siriusbontea/roman-empire. Later borders were drawn for this project. Licence: ODbL 1.0. Changed here: packed into a picture, dates added. Files: `img/earth/rome.png`.
- **[Roman roads](https://itiner-e.org/).** Itiner-e, de Soto, Pažout, Brughmans, Vahlstrup and others 2025. Licence: CC BY 4.0. Changed here: simplified. Files: `data/rome-roads.json`.
- **[Borders on the Silk Road page](https://doi.org/10.1038/s41597-025-04516-9).** Cliopatria, Bennett and others 2025, Scientific Data 12, 247. Licence: CC BY 4.0. Changed here: chosen dates, packed into a picture. Files: `img/earth/silk.png`.
- **World war maps.** Made for this project from dated captures and liberations, on province outlines from Natural Earth. Licence: Made for this project. Files: `data/ww1.json`, `data/ww2.json`.
- **[Portrait of Albert Einstein, 1921](https://commons.wikimedia.org/wiki/File:Einstein_1921_by_F_Schmutzer_-_restoration.jpg).** Ferdinand Schmutzer, restored by Adam Cuerden, from Wikimedia Commons. Licence: Public domain. Changed here: made smaller. **Note:** The picture is free to use. Using a famous person’s likeness in advertising can need separate permission. Files: `img/people/einstein-1921.jpg`.
- **[Albert Einstein at the patent office in Bern, about 1904](https://commons.wikimedia.org/wiki/File:Einstein_patentoffice_full.jpg).** Lucien Chavan, Historical Museum of Berne, from Wikimedia Commons. Licence: Public domain. Changed here: made smaller. **Note:** The picture is free to use. Using a famous person’s likeness in advertising can need separate permission. Files: `img/people/einstein-patent-office.jpg`.

## Software

- **Logo and icon.** Drawn for this project, with letters from the Archivo typeface. Licence: Made for this project. Files: `img/logo.svg`, `img/icon.svg`, `img/icon-180.png`.
- **[three.js r128](https://threejs.org/).** three.js authors. Licence: MIT. Files: `vendor/three.min.js`, `vendor/three-LICENSE.txt`.
- **[Archivo typeface](https://github.com/Omnibus-Type/Archivo).** The Archivo Project Authors. Licence: SIL Open Font License 1.1. Files: `vendor/archivo*`.
## Good to know

- The Orion, dinosaur, spacecraft, Eiffel Tower and Statue of Liberty models were made for this project and are simplified. Dinosaur colours are guesses.
- The plant cell was drawn for this project from published measurements. It isn’t a scan.
- Planets are placed for today’s date. Moons other than ours are not.
- Orbits round other stars have real sizes and shapes, but their tilt and where each planet sits on them are not known here.
- Nebulae and other galaxies are illustrations. The warp of the Milky Way is approximate.
- Clouds are thin near the poles, and low cloud is mostly missing.
- Satellites slowly drift from their true places as their orbital numbers age.
- Some town populations are several years old.
