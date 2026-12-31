# Quest Race

Joe, 2026-12-13: "Add a way for him to race the cars he owns. Add a game that is educational like driving and
collecting certain words or letters, like a quest. Build this into a game, must be built nice." Earlier the same day
he called the learning "click click click" and asked for game-like play with muscle memory, objectives parents can
check, and prizes that are not too easy to win.

## What it is

A behind-the-car road racer (home > **Quest Race**). The child:

1. **Picks a car they own**: their own tuned ride (paint, neon) first, then every street prize car they have won.
   Locked prize cars are never offered; they show up as rivals instead, so there is something to chase.
2. **Picks a quest** (up to three, chosen from the skills the child is ready for, ones in progress first):

| Quest | Skill (parent dashboard) | Standard | At each checkpoint |
| --- | --- | --- | --- |
| Letter Hunt (Neon City) | `letters.names` | RF.K.1d | Hears a letter name, drives into that capital |
| Little Letters (Neon City) | `letters.lowercase` | RF.K.1d | Sees a capital, drives into its lowercase |
| Sound Hunt (Fuji Pass) | `letters.sounds` | RF.K.3a | Sees and hears a picture word, drives into its first letter |
| Spell It (Coast Highway) | `words.spell` (new) | L.K.2d, RF.K.2d, RF.K.3a | Builds a short word sound by sound: first, middle, last |
| Word Hunt (Coast Highway) | `words.sight` | RF.K.3c | Hears a sight word, drives into it |
| Number Run (Fuji Pass) | `numbers.numerals` | K.CC.3 | Hears a number, drives into the numeral |

3. **Races**: three lanes, three floating signs at each checkpoint. Steering is a finger slide anywhere on the screen
   (arrow keys on a keyboard). Near a sign the car settles into the nearest lane so a 5-year-old's wobble never picks
   the wrong one by accident.

Items come from the same spaced-repetition picker as practice (`M.pickItem`), and each answer is recorded with
`M.record` on the quest's skill, so the parent dashboard, the Trophy Room and level-ups pick it up with no new wiring.
`words.spell` is a new skill: one item = one word, counted right only when every letter was right on the first try.
On the normal play screen it is a missing-letter question (picture + `c _ t`).

## Decisions (made from the research below, not asked)

- **Racing time pressure vs the "no timers" rule.** There is no clock, no countdown during the race and no way to
  fail. The car eases off as a checkpoint approaches (about 4 seconds of visible sign before arrival), the question is
  spoken as soon as the sign appears, and a wrong sign is not a crash: the car bumps, the buddy gives the hint, and the
  same checkpoint comes round again without the wrong sign (errorless, like FUN-03). After two misses the right sign
  shines. The only "race" pressure is the rivals, and they move **only with answers** (below).
- **Finishing place is earned by answers, never by speed or luck.** Rival 1 is passed after a third of the items are
  right first try, rival 2 after two thirds. Nothing random. Place is shown, but pays nothing.
- **Stars**: 1 per item right on the first try (plus the existing Nitro combo bonus, capped per session). No stars for
  finishing, for placing, or for second tries. That keeps the slower prize pace Joe asked for (PR 40).
- **Short races**: 6 checkpoints (3 words for Spell It), about 40 to 60 seconds, then "Race again". Short, repeatable
  rounds suit 5-year-old attention better than one long race.
- **Real car art, not drawings**: the cars are chase-camera renders of the same Sketchfab 3D models as the Tune Shop
  (CC BY 4.0, credits page linked on the pick screen), five steering angles per car per paint, made by
  `scripts/render-chase.mjs` into `img/race/` (74 strips, about 4 MB, loaded only for the 3 cars in a race).
  Re-run it when cars or paints change: `node scripts/render-chase.mjs <unzipped models folder>`.
- **No 3D engine on the device**: the road is a classic pseudo-3D projection on a 2D canvas (curves, hills, parallax
  skyline, fog), so it runs smoothly on Fire tablets and older phones and needs no download beyond the car pictures.

## Research basis

- Embodied learning: whole-body and movement-based letter-sound activities improved Danish 5 to 6-year-olds'
  pre-reading skills (PLAYMORE project, 2022, https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9007695/).
  Steering into the answer makes the choice a physical action, not a tap.
- Feedback in early reading games should explain, not just mark right or wrong, and avoid punishing errors
  ("A critical examination of feedback in early reading games", CHI 2018,
  https://discovery-pp.ucl.ac.uk/id/eprint/10041423/). Hence the spoken hint and the repeat-with-fewer-choices.
- Active, engaged, meaningful learning in apps (Hirsh-Pasek et al. 2015, "Putting education in 'educational' apps"):
  the quest gives each answer a purpose (fill the quest slots, pass the rival) instead of a quiz score.
- Spelling simple words phonetically is a kindergarten standard (Common Core L.K.2d) and segmenting first, middle and
  last sounds is RF.K.2d; encoding practice strengthens decoding.

## Requirements and tests (`tests/quest.mjs`, in `npm test`)

| REQ | What | Check |
| --- | --- | --- |
| RACE-01 | Quest Race on home, on the first phone screen | button visible above the kids' menu at 412x745 |
| RACE-02 | Only cars the child owns, tuned ride first | pick screen list |
| RACE-03 | Every car and paint has its chase picture | every sprite URL loads |
| RACE-04 | Only quests the child is ready for | prereqs checked |
| RACE-05 | Countdown start, no clock | no clock element |
| RACE-06 | Right sign: collected, recorded, 1 star | skill item + stars |
| RACE-07 | Wrong sign: recorded wrong, no star, same checkpoint again with fewer signs; right on retry pays nothing | |
| RACE-08 | Finish card; race saved in `state.quests` (skill, n, c, place, stars, items) and merged across devices | |
| RACE-09 | Place only from answers: no first-try answers = 3rd, 0 stars | |
| RACE-10 | Spell It: unlocked by letter sounds level 2, one record per word on `words.spell` | |
| RACE-11 | Live 3D with the real Sketchfab models; every model loads 4.4 m long on the ground; a 3D race finishes and saves; no WebGL = same race on the 2D road | software WebGL (SwiftShader) in headless Chrome |

Free driving in a 3D town, opened from the same screen: [CRUISE-TOWN.md](CRUISE-TOWN.md).

## Live 3D (Joe, 2026-12-14: "use the 3d model from sketchfab for the racing games to look more realistic")

The race now renders the real Sketchfab car models live with three.js r170 (`vendor/three/`, MIT), not pictures:
the player's car and both rivals are 3D models with real lighting, reflections (room environment map), shadows,
lean in corners, neon underglow and nitro flames. The road, rails, lamps, trees, buildings, water and signs are
3D too, built from the same track data, so the race rules, quests and tests are unchanged.

- `js/race3d.js` builds the scene from the track (`create()` returns render/resize/screenOf/dispose).
- `js/car3d.js` is the one place for car prep: paint recolour, trim rules (glass dark, wheels gunmetal, grille black),
  Charger wheels and grille, scaling every car to 4.4 m, nose forward, wheels on the ground. New looks or cars go here.
- `img/race3d/<id>.glb`: 19 phone-sized models (0.04 to 2 MB each; a race loads 3), built by
  `scripts/build-race-models.mjs` (meshopt + 1024 px WebP, names kept; the 5 most detailed meshes are simplified 0.05%).
  Re-run it when the roster changes. The Dec 2026 roster models are zipped in the project files (jdm-cars/models/).
- Street-racer looks (`spec.look`, from js/cars.js PHOTO looks): movie Charger (black, chrome blower through the hood,
  open headlights, polished wheels) and street Supra, Skyline and Eclipse (paint + vinyl decal bands drawn in the paint shader).
- Loading: the Race button shows "Loading cars..." while the three models load (once; then cached by the service worker).
- Fallback: no WebGL, or any load error, races on the 2D road with the chase pictures (`img/race/`).
  `window.LG_RACE_2D = true` forces 2D (the rule tests use it).
- Phone budget: device pixel ratio capped at 1.75, one shadow-casting sun, instanced trees, posts and lamps.

## Data

`state.quests`: newest 120 races `{ t, date, secs, skill, car, n, c, place, stars, items, world }`, merged with
`model.merge`. Answers live in the skills as always. `settings.raceTipSeen` hides the "slide your finger" tip.

## Next ideas

- More worlds and more quests (rhymes as picture signs, counting fuel cans, short words to picture).
- Parent dashboard line for Quest Race history (the data is already saved).
- More cars as the 3D roster grows: add the model to `scripts/build-race-models.mjs` and its rules to `js/car3d.js`
  (and re-run the chase renderer for the 2D fallback).
