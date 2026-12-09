# Fun layer: what popular toddler apps do well, and what we built (Dec 2026)

Ask (Joe, 2026-12-09): "did we research more similar apps that are popular that we can implement… the UI, engaging content, how it keeps toddlers engaged and rewarded for their hard work, more animation or fun stuff… make this align with best education practice."

This builds on `docs/GAME-MODULES.md` (Feelings, Wonder, Music, Puzzle, Nitro, Pit Crew jobs) and the Research Source of Truth (REQ ids STD, COMP, CHAR, PAR). Tags: [SOURCE] = from a cited source, [INFERRED] = our reading of it. We take mechanics and patterns only, never another app's characters, art, names or levels.

## 1. What the most-loved toddler apps do that we did not do yet

| Pattern | Who does it | Where Learning Garage stood |
|---|---|---|
| A friendly character who plays alongside the child and reacts | Khan Academy Kids (a bear guide and animal friends), Duolingo ABC | Mascot only on the home screen, still during play |
| Everything you touch reacts (cause and effect), with no score | Pok Pok, Sago Mini World, Toca | Nothing on screen reacted to a tap except answers |
| Open-ended free play next to the lessons | Sago Mini, Pok Pok, Toca Life | Every screen was a question or a shop |
| Short animation that explains, tied to the content | Endless Alphabet (animated word meanings) | Done for Wonder and Puzzle in PR 20; not elsewhere |
| A clear "you finished" moment with what you did | Khan Academy Kids, Duolingo ABC lesson ends | Static finish screen with a star number |
| Wrong answers that narrow the choice, strong visual hints | Recommended by Google's kids design guide | Voice hint only, then the answer after two misses |

[SOURCE: [Screenwise, "Educational apps for toddlers: what actually works"](https://screenwiseapp.com/guides/educational-apps-for-toddlers-what-actually-works), [Khan Academy Kids characters](https://khankids.zendesk.com/hc/en-us/articles/360049358751-Learn-more-about-the-characters-inside-Khan-Academy-Kids), [Common Sense Media review of Khan Academy Kids](https://www.commonsensemedia.org/app-reviews/khan-academy-kids)]

## 2. What the research says about healthy engagement

- **Praise the effort, not the child.** Toddlers (ages 1 to 3) whose parents used more process praise ("you worked hard on that") were more likely 5 years later to seek challenges and believe ability grows with work. The share of process praise mattered, not the total amount. [SOURCE: [Gunderson et al. 2013, via UChicago](https://news.uchicago.edu/story/parents-who-praise-effort-can-bolster-childrens-persistence-self-belief)]
- **Feedback in sound, picture and motion, not text.** Under-5s mostly can't read. Respond to mistakes positively, get the child back into the activity fast, and use strong visual hints (highlights, pulses) instead of error text. Celebrate finished tasks with visuals, animation and sound. [SOURCE: [Google, Designing engaging apps for kids](https://developers.google.com/building-for-kids/designing-engaging-apps)]
- **Big, forgiving targets; tap over precise drag.** At least 2 cm by 2 cm targets, no precise drag-to-spot, no two-hand or timed gestures. [SOURCE: [Nielsen Norman Group, physical development and UX](https://www.nngroup.com/articles/children-ux-physical-development/)]
- **What to avoid:** random or intermittent rewards (compared to gambling), loud high-speed "victory" content, ads and paywalls, and irrelevant flashy animation that pulls attention from the learning. [SOURCE: Screenwise above; [Meyer, Zosh et al. 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC8916741); [Radesky et al. 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC9206186/)]

## 3. What we built

| REQ | Feature | What the child sees | Why |
|---|---|---|---|
| FUN-01 | **Play buddy** | Their own tuned car (Street racers) or the theme mascot sits next to every question. It hops on a right answer, tilts curiously on a miss (never sad), gets 🔥 flames on a Nitro, and is proud (💪) after trying again. Tapping it honks (or pops, in the non-car themes) and replays the question. The home car reacts to taps too. | Character companion (Khan Kids pattern), everything-reacts cause and effect (Pok Pok pattern) |
| FUN-02 | **Effort praise** | After a miss then a right answer: "You kept trying, and you got it!", "You didn't give up!". First-try answers sometimes name the strategy: "You counted every one!", "You listened so carefully!", "You turned it in your head!". | Process praise research. A banned-word list (smart, genius, good boy, lose…) is checked by tests. |
| FUN-03 | **Easier second try** | A wrong choice fades out after the gentle shake, so the second try has fewer choices. The first try still decides mastery. | Errorless learning; Google's "strong visual hints, back into the activity fast" |
| FUN-04 | **Victory lap** | At the finish the child's car drives across a checkered finish line, the stars count up one by one with a soft tick, and the screen shows "You answered 14 questions! You kept trying 2 times and got it!" with chips for the games practiced. | Clear completion moment; effort over score; tells a grown-up looking over the shoulder what was practiced |
| FUN-05 | **Car Wash (free play)** | A new home button. The car is muddy; rub or tap the mud off. Each spot squeaks, bubbles float up and the voice counts "1, 2, 3…". When clean: a shine sweeps across, the car hops and honks, "Squeaky clean!". Each theme has its own name (Unicorn Spa, Rocket Wash, Bath Time, Dino Bath, Bubble Bath). | Open-ended play (Sago Mini / Pok Pok pattern) with light counting. No stars, no score, no timer, closed during quiet hours. Rub uses forgiving hit areas (any touch over a spot counts), per NN/g. |

Also: new soft sounds (honk, squeak, pop, sparkle, tick), a light 25 ms vibration on right answers where the device supports it (off when sound is off), and every new animation stops under the system "reduce motion" setting.

## 4. What we chose not to do

- No random prize drops or mystery boxes (intermittent rewards).
- No extra stars from the Car Wash, so free play never becomes a star farm and the 100-star prize pace is unchanged.
- No loud "victory" blasts or long cut-scenes; the new animations last under 2 seconds and never block a tap.
- No timers, streaks or "come back" nudges (CHAR-04, PAR-02).

## 5. Checks (`tests/fun.mjs`, part of `npm test`)

| REQ | Test |
|---|---|
| FUN-01 | Home car reacts and speaks when tapped; buddy shows the child's car; buddy is curious after a miss |
| FUN-02 | Retry praise after a miss; buddy proud; retry still counts as a miss for mastery; no banned words in any line; strategy praise for each kind of game |
| FUN-03 | A missed choice fades out and can't be tapped again |
| FUN-04 | Victory lap runs with the child's car; stars count up; recap lists games and an effort line, no grade |
| FUN-05 | Opens from home; mud spots; rubbing cleans and counts aloud; sparkle and Again at the end; no stars or progress change; theme names; closed in quiet hours |

`tests/smoke.mjs` was updated so a second wrong tap picks a different wrong choice (the first one fades out now).

## 6. Ideas for the next round

- Drive-through Car Wash with brushes and foam colours (name the colours aloud).
- A sticker book of the child's cars that fills as skills are mastered.
- Recorded human voice for the buddy's lines (CHAR-06).
