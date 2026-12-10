# Kids' home on phones + wash corner redesign (Dec 2026)

Joe's phone screenshots (Outer space theme) showed: unlabeled mission chips with empty bars, a floating "Missions" label,
uneven pill buttons with wrapped words, a big empty gap above the menu, a crowded reward line, and a blurry stretched
emoji in Rocket Wash.

| REQ | What | Check |
|---|---|---|
| PHN-02 | Job chips say what to do and how far along ("Music 0/5"), with a "0 / 3 done" counter | `tests/modules.mjs` PHN-02 |
| PHN-03 | Reward line: badge pill, goal line, progress bar toward the next 100 stars | `tests/rewards.mjs` (text kept) |
| PHN-04 | Phones: home fills the screen above the menu; the four main tiles grow into spare room; the six bottom tiles share one 3-column grid (icon on top, word under it) | `tests/tablet.mjs` TAB-02 / PHN-01 |
| FUN-06 | Wash corner: crisp drawn SVG per theme (`js/washart.js`), mud splats on the body, foam + soap bubbles, a sponge under the finger, one drop per spot, the bay fills the screen | `tests/fun.mjs` FUN-06 |
| THM-06 | Theme names: "Cars & trucks" (toy vehicles, now cars-only prizes; old bike/scooter/motorcycle prizes migrate) vs "JDM street racers" (real sports cars + Tune Shop), listed second on the parent site | `tests/themes.mjs` |
| MOT-01 | "Big push / little push" arrow questions removed from Wonder (Joe: confusing). Skill is now "Ramps and roads": pull, wall, steep, gentle, bumpy | `tests/modules.mjs` |

Content rules unchanged: no magic, emoji Emoji 11 or older, no new stars or pressure in free play.
