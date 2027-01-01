# Trophy Room, buddy voices and reward pace (Dec 2026)

Joe's ask (2026-12-13): kids track rewards to see their progress, feel proud and share it with their parents; kids and
parents can verify progress against detailed education objectives on a dashboard; don't make cars or prizes too easy
to win; more realistic, more fun voices if possible.

## What was built

| REQ | What | Where |
|---|---|---|
| TROPHY-01 | Trophy Room screen, always in the kids' menu (🏅 Trophies) and from the home reward line. One sticker per skill, grouped by strand. Reads `LG_SKILLS` at run time, so Job Town and future skills get stickers automatically. | `index.html #trophies`, `js/app.js openTrophies`, `js/trophies.js` |
| TROPHY-02 | Medals only from mastery: an item counts when it is in Leitner box 4+ (right on the first try on three separate days). Bronze = a third of the skill's items, silver = two thirds, gold = all. Playing finds the sticker; volume, luck, free play and time never earn a medal. Nothing is ever taken away. | `LGTrophies.sticker` |
| TROPHY-03 | New stickers and medals since the last visit glow with NEW, get confetti and are named aloud once (`p.trophySeen`). A new medal also plays a recorded grown-up cheer if there is one. | `upgrades`, `markSeen` |
| TROPHY-04 | Tap a sticker: the voice says what it is, how many items are known and how many more for the next medal ("Letter sounds. You know 4 of 26. Learn 5 more for bronze."). One dot per item shows mastered / learning / not yet, and ▶ starts practice of that skill. Built for a pre-reader: icons, counts and voice, almost no reading. | `stickerTap` |
| TROPHY-05 | "Show my grown-up": a big proud card read aloud. When the child is linked to the parent account, "Send to my grown-up" adds a proud moment (`p.proud`: counts and skill ids only, never a name or typed text) to the child's private synced progress. Not linked: the card tells the child to ask a grown-up to sign in. | `openProud`, `addProud` |
| TROPHY-06 | Two copies of a child merge proud moments and seen stickers. | `LGTrophies.mergeInto` from `LGModel.merge` |
| TROPHY-07 | Kid app Grown-ups › Rewards: "Trophy Room: learning objectives" table. Every skill with its standard (Common Core / NCAS code), what the child does, items known for sure (x of y with a bar) and medal. "Share trophy picture" makes a PNG (no name, no photo) and opens the phone share sheet, or downloads it. | `LGTrophies.objectivesHtml`, `shareCard` |
| TROPHY-08 | Parent website overview: Trophy Room card with stars and medal counts, the latest proud moment sent ("send a cheer back" links to the existing cheer card), the full objectives table, and Share picture. Demo family has sample data. | `parents/app.js trophyCard` |

## Reward pace (Joe: "don't make it too easy to win cars or prizes")

Before: every right answer was a star (even after a miss), Pit Crew jobs paid 2 each + 2, and a theme prize (a car in
Street racers) came every 10 stars, so about 3 cars a day.

| REQ | Change |
|---|---|
| PACE-01 | Stars only for answers right on the first try. A right answer after a miss still gets effort praise (FUN-02), not a star. |
| PACE-02 | Pit Crew jobs pay 1 star each (+2 when all three are done): at most 5 a day instead of 8. |
| PACE-03 | Theme prize (car, animal, ...) every 25 stars instead of 10. |
| PACE-04 | Street cars cost more as the garage fills: 25 stars each for the first 33, then 40 (cars 34 to 43), 60 (44 to 51), 80 (52 on). `CAR_PRICES` in js/model.js. Cars already won stay won; `prizeAt` counts from the last car won, so new cars are earned one at a time. |

Rough day (one normal Today's Drive, 16 questions, ~70% first try): ~11 + 3 finish + ~1 nitro + up to 5 jobs = about
20 stars, so one car a day or so and a real-world prize (every 100 stars) about every 5 days. Grown-ups still choose the
real prizes. Kept: real prizes every 100, driver badges, $100 street cash per star (changing cash would shrink balances
already earned). Medals can't be sped up at all: they need recall on separate days.

## Voices: what is possible on a static site

| REQ | Status |
|---|---|
| VOICE-01 | Done. Picks the best voice the device has: cloud "Natural" voices (Edge, Android Google "(Natural)", Chromebooks), Apple Premium/Enhanced, Google US English, then any US English voice. Ranking based on the Readium Speech voice list. Grown-ups › Settings › Voice lists the device's voices with ✨ natural marked and lets a grown-up pick one (saved on that device only). |
| VOICE-02 | Done. Buddy voices the child picks in the Trophy Room: Friendly coach, Race announcer, Robot buddy (with beeps), Tiny mouse, Big truck. Each tunes pitch and speed of the best voice and prefers a deeper or brighter voice. Edge "Natural" voices ignore pitch, so there only speed changes. Synced with the child's settings. |
| VOICE-03 | Done. Native apps pass pitch and speed through to the tablet's own TTS (`native-bridge.js`). |
| VOICE-04 | Done. Grown-up cheers: a parent records up to 5 clips of 5 seconds (Grown-ups › Settings › Voice). Kept on that device only (IndexedDB), never uploaded. Played at the finish line after a drive, from "My grown-up" on the Buddy voice screen, and for a new medal. |
| VOICE-05 | Not built, needs Joe. Studio-quality recorded speech for every fixed line (letters, sounds, praise) with Google Cloud Text-to-Speech Chirp 3 HD voices, generated once into audio files and played instead of the device voice. Needs a Google Cloud API key or sign-in on Joe's project. Price: first 1M characters a month free, then $30 per 1M; the app's fixed lines are well under that. In-browser neural TTS (Kokoro, ~80 MB model) is too heavy for a Fire tablet. |

Sources: Edutopia, "Praise in motivational kids' apps" (rewards built into the game, level-ups over generic praise,
avoid praise interruptions); Readium Speech recommended voices (github.com/readium/speech); Google Cloud TTS pricing
(cloud.google.com/text-to-speech/pricing). Rules kept: no random rewards, no stars from free play, no timers or
streaks, no child personal info anywhere public.

Tests: `tests/trophies.mjs` (29 checks, in `npm test`). Updated: `tests/smoke.mjs` (kids' menu has Trophies),
`tests/modules.mjs` (missions pay 1).
