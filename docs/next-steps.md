# Next steps

## 1. Sources and fact-checking

218 of the 422 pages list no sources, and most of their text hasn’t been checked. `npm run missing` lists them. All the world war pages are done, and ten other popular subjects. Reliable sources often disagree on death tolls and dates, so give the range.

## 2. More pages with sections

Mercury, Venus, the Moon, Mars, Jupiter and its four big moons, Saturn, Titan, Enceladus, Uranus, Neptune and Triton have them: see "Making a page like this" in `how-it-works.md`. Pluto could be next, with the views made for the other small worlds. The Sun and the heart are done, with scenes of their own: see "Scenes that one page draws for itself" there. Other organs, such as the brain and the lungs, could follow the heart. For something inside a cell, DNA is the pattern: see "Subjects that aren't a place".

## 3. More people

Einstein is the pattern: see "People" in `how-it-works.md`. Cleopatra, Lincoln and Shakespeare were suggested next. They need scenes of their own, such as a play on its stage, and the older two need care over what is known and what is legend. Once there are several, give them a list of their own.

## 4. The 1,000 vital articles

Wikipedia keeps a list of about 1,000 subjects every encyclopedia should cover. [vital-articles.md](vital-articles.md) says which have a page here, which kind each missing one should get, and the order: living animals, countries, people and history first. Run `node tools/vital.mjs` after adding pages. A new page counts by itself if its file is named after the subject.

- Next animals: chicken, pig and sheep, then the big groups (bird, fish, insect, animal).
- Next countries: the pattern is in `how-it-works.md`, "Countries". Six are done, one for each continent people live in. India, China, Russia and others with disputed borders need care over what the outline shows. The biggest could later get sections on their history.
- Shorter pages about people need one too: Einstein's is the full kind.

## 5. Small things

- Volcano positions come from the Smithsonian, whose general terms are non-commercial. Look for an openly licensed list.
