# Cruise Town

A small 3D town to drive around in, opened from the Quest Race screen. The child drives any car they own, anywhere,
and helps the crew on the way: park, count parts, spell a word, then open the night race.

Asked for by Joe, 2026-12-31: the places of the first street-racing film (the parts store, the crew's house with the garage in
the backyard and the picnic table, the race), no rework of the Roblox work, thorough research, and above all more engaging.

## What was reused from the Roblox project

| Roblox work | State when checked (2026-12-31) | Used here |
|---|---|---|
| House, garage, backyard, parts store and cafe research briefs | Complete: sizes, colours, layouts | Yes, as the measurements for every building |
| 3D models of those places | None found in the asset, knowledge or pipeline repositories; the build log says "not started" | Nothing to copy, so built in code |
| Car models (Charger, Skyline, RX-7, Eclipse, NSX and more) | Finished, already in this app | Yes, the same files (`img/race3d/`) |

The large archives in the asset repository and files on Joe's own computers were not opened.

## The places

| Place | From the research | Job there | Skill |
|---|---|---|---|
| Corner Café | 11.8 x 22.5 m, two corner towers, window band, umbrellas | Park on the right letter, number or word (twice) | weakest ready of letters.names, letters.lowercase, letters.sounds, numbers.numerals, words.sight |
| The Racer's Edge | 40.7 x 30.4 m store, checkered mural, orange roof letters, car nose-down on the roof | Drive over the right number of bottles, park on the green mat | numbers.count, numbers.add, numbers.make10 |
| Crew House | 10 x 15 m white house, long driveway, 10 m wood garage behind, long table, grill, string lights | Drive into a word's letters in order, then the garage opens on the black muscle car and the barbecue cheers | words.spell (skipped until letter sounds are ready) |
| Night Strip | Warehouse street, start arch, neon | Drive through the arch: a real Quest Race starts with the same car | the race's own quest |
| Desert Strip | Over the railway crossing: hangars, ramps, cones | Free play | none |

The day moves with the story: day, golden hour at the barbecue, night for the race. Ten gold lug nuts are hidden around town.

## Decisions

- No clock, no lives, no crash damage. A stuck car backs itself out; after the barbecue the car is turned to face the street.
- Stars only for a first-try right answer. Driving around, ramps, cones and lug nuts pay none.
- A wrong answer says what it was and why, and the child tries again with less to choose from.
- The train closes its gates and waits for a car on the track: stop, look and listen.
- Names: no film titles, logos or character names. The store name was approved by Joe for Roblox. No street address of a real house.
- The people at the table are invented.
- Needs WebGL. Without it the button does not show and Quest Race works as before.
- A slow device lowers the picture sharpness, then shadows, by itself.

## Requirements and tests (`tests/cruise.mjs`, in `npm test`)

| ID | Requirement |
|---|---|
| CRUISE-01 | Opens from the Quest Race screen; no clock or lives |
| CRUISE-02 | Hold to go, slide to steer, let go to stop; the arrows lead from every place to every other place |
| CRUISE-03 | Cafe parking: first answer recorded once, star only first try, the car must leave a spot before the next answer |
| CRUISE-04 | Parts store: too many and too few are explained; exactly enough finishes |
| CRUISE-05 | One spelled word is one answer; the garage opens; a child not ready to spell goes straight to the barbecue |
| CRUISE-06 | Night, then the strip starts a Quest Race and the trip is saved |
| CRUISE-07 | Lug nuts are reachable and kept; ramps and cones work; no stars paid |
| CRUISE-08 | The train is safe; slow devices draw less |
| CRUISE-09 | Home stops it; progress merges between devices; no button without WebGL |
| CRUISE-10 | Every line said in the town has a recording in the app's own voice (`LGCruise.lines()` lists them for `scripts/voice/`) |

Not covered by tests: frame rate on a real phone or Fire tablet, and whether a child enjoys it.

## Files and data

`js/cruise.js` (map, driving, jobs, HUD), `js/cruise3d.js` (drawing), `css/racer.css`, `#cRace` in `index.html`.
Saved: `state.cruise {trips, jobs, found[], last}`, `settings.cruiseTipSeen`.
