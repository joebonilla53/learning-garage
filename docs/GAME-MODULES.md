# Game modules: research, what was built, and why (Dec 2026)

Ask (Joe, 2026-12-09): "Thoroughly research and build more modules. Make it fun and interactive… research industry best practices and leverage what is trending and most popular… almost like a game that also educates."

This builds on the project's Research Source of Truth (REQ ids STD, COMP, CHAR, PAR) and `docs/RESEARCH.md`. Tags: [SOURCE] = from a cited source, [INFERRED] = our reading of it.

## 1. What the research says

**What separates apps that teach from apps that only entertain**
- The Four Pillars (active, engaged, meaningful, socially interactive) are the most used yardstick. A review of 124 popular kids' apps scored low on all four; free apps scored lowest on "engaged" because ads and reward pop-ups pull attention away from the learning. Irrelevant rewards "may undermine intrinsic motivation." [SOURCE: [Meyer, Zosh et al. 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC8916741), [Hirsh-Pasek et al., "Putting education in educational apps"](https://www.psychologicalscience.org/publications/educational-apps.html)]
- Parent-facing reviews in 2026 name the same traits: adaptive difficulty, wrong answers that change what happens next, "thinking not just tapping," a structured sequence, skill-specific targets, and core learning never paywalled. [SOURCE: [Outschool, best educational apps 2026](https://learner.outschool.com/articles/best-educational-apps-for-kids)]
- Manipulative design is everywhere in kids' apps: a 2025 study of 20 "Teacher Approved" free apps found deceptive patterns in all of them, ads in 90%, and rewards for watching ads. Older work found the same in 4 of 5 apps. [SOURCE: [Playful but Persuasive, 2025](https://arxiv.org/html/2512.17819), [Radesky et al. 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC9206186/)] → our rule stays: no ads, nothing to buy, no pay-to-win (COMP-04), no guilt or streak-loss messages (CHAR-04, PAR-02).

**What popular apps do**
- Most downloaded U.S. kids' learning apps: ABCmouse, Epic, Kiddopia [SOURCE: [Statista/AppMagic](https://statista.com/statistics/1339244/most-popular-us-learning-apps-children)]. Most recommended for ages 3 to 5: Khan Academy Kids, PBS KIDS Games, Endless Alphabet [SOURCE: Outschool above].
- Khan Academy Kids (reading, math, social-emotional learning, in one app) raised low-income 4 and 5 year olds' early literacy from the 34th to the 47th percentile in a 10-week RCT at about 13 minutes a day. [SOURCE: [Khan Academy summary of the UMass study](https://blog.khanacademy.org/khan-academy-kids-improves-pre-literacy-skills-in-preschoolers-research-confirms/)]
- Two-thirds of 3 to 8 year olds' screen time is now interactive (games, creating) and games are a top way kids meet characters; kids want to "play with" characters. [SOURCE: [Lingokids 2026 report](https://lingokids.com/research/kids-interactive-entertainment-report-2026), a vendor survey]
- Common game loops in the most-used apps: earn-and-spend shops and avatar kit (GraphoGame's in-game shop, our Tune Shop), daily quests, collections, short mini-games. [SOURCE: [GraphoGame Rime study](https://www.frontiersin.org/articles/10.3389/feduc.2020.00132)]

**Evidence for the new subjects**
- *Feelings (SEL):* an RCT of a feelings app with 5 year olds improved emotion recognition and parent-rated empathy and prosocial behavior after 6 weeks; it used face labeling, "what happened, how do they feel," and "what would you do." [SOURCE: [Zirkus Empathico RCT, npj Science of Learning 2023](https://www.nature.com/articles/s41539-023-00169-8.pdf)]
- *Wonder (science):* a 3-week RCT of a simple preschool science app improved "living things" and "sink or float" understanding; it used levels and gold stars and the authors suggest adding explanations, which we do. [SOURCE: [Van Herwegen et al., UCL](https://discovery.ucl.ac.uk/id/eprint/10178183/1/Van%20Herwegen_Young%20childrens%20science%20learning%20from%20a%20touchscreen%20app_AOP.pdf)]
- *Music and beat:* preschoolers who can tap to a beat show more precise brain encoding of speech and higher early-language scores (reading readiness). [SOURCE: [Woodruff Carr et al. 2014, PNAS](https://pubmed.ncbi.nlm.nih.gov/25246562/)]
- *Spatial puzzles:* 4 to 7 year olds who play with puzzles and blocks often score higher on spatial reasoning, which predicts later math. [SOURCE: [Jirout & Newcombe, via APS](https://psychologicalscience.org/?p=108495)]
- The research doc's STD-02 already calls for six domains (Literacy, Numbers, Me and Others, Wonder, Make, Approaches to Learning). Before this change the app only had the first two.

## 2. What was built

| Module | Skills (ids) | What the child does | Standard |
|---|---|---|---|
| 💛 Feelings | `feelings.faces`, `feelings.stories`, `feelings.kind` | Find the face for a feeling; hear a short story and pick how you'd feel; pick a kind or calm choice (help, breathe, share, take turns, say sorry) | Head Start ELOF social-emotional; CASEL |
| 🔬 Wonder | `wonder.living`, `wonder.float`, `wonder.weather`, `wonder.motion` | Living or not (with tricky ones: robot, fire, seed); predict sink or float, then watch it splash in; name the weather and pick what you need; predict how a car moves (pull toward you, wall, car rolling down a steep vs gentle ramp, bumpy road) using the child's own car in the Street theme | NGSS K-LS1-1, K-ESS2-1, K-ESS3-2, K-PS2-1, K-PS2-2 |
| 🥁 Music | `music.beat`, `music.sounds` | Echo beats: the drum plays 2 to 4 beats, then groups like "boom boom, boom"; the child taps it back on a big drum (a wheel in the Street theme). Sound detective: high or low, up or down, fast or slow, loud or soft | NCAS music K; steady beat |
| 🧩 Puzzle pieces | `shapes.puzzle` (in Numbers & shapes) | Pick the piece that fits the hole; level 2 needs turning it in your head | K.G.4, K.G.6; spatial reasoning |

**Game layer (works across every module)**
- **Nitro combo:** a 🔥 counter for first-try answers in a row; every 5 in a row fires a NITRO burst and a bonus star (at most 3 per session, only for correct first tries, so the reward is tied to learning, not tapping).
- **Pit Crew jobs (daily missions):** three small goals a day (finish Today's Drive; play 5 in one area; 5 in a row or 15 right). Each pays 2 bonus stars, plus 2 for all three. Same three on every device for that day. Nothing is lost for skipping a day, and there are no streak or "come back" messages.
- **Today's Drive** now adds two "explore" stops from Feelings, Wonder or Music, picked from the least-played areas, so every drive feels different.
- **Show what happened:** wonder and puzzle answers animate (the thing floats or sinks, the car rolls, the piece drops in) and the voice explains why. This is the "explanatory feedback" the science study recommended.

**Grown-ups**
- New dashboard tabs Feelings, Wonder and Music, each with an at-home activity (STD-08), per-item mastery and standards.
- The K checklist gains a folded "Whole child" section with 9 rows.
- Overview shows Pit Crew missions this week and the longest run of first-try answers, as a persistence signal (STD-09).
- Check-ups add 2 questions for each explore area the child has played (16 to 22 questions).
- The parent website groups the new skills under Feelings, Wonder (science) and Music.

**Reward pacing [INFERRED]:** bonus stars add at most about 11 a day (8 from missions, 3 from nitro) on top of about 17 from one drive. Real-world prizes come every 100 stars, so a daily player may reach them a few days sooner. Grown-ups can change the prize plan in Grown-ups → Rewards.

## 3. What we chose not to do
- No timers or speed rounds (RESEARCH.md: no timers, no losing); nitro rewards accuracy in a row, never speed.
- No loot boxes, random paid rewards, ads, or anything to buy (COMP-04).
- No streak-loss alerts or "your missions expire" pressure (CHAR-04, PAR-02).
- No microphone or camera input yet: speech recognition for reading aloud is a popular trend, but it needs a privacy review for children's audio first. Proposed for later.

## 4. Checks (`tests/modules.mjs`, part of `npm test`)
| REQ | Requirement | Test |
|---|---|---|
| MOD-01 | 10 new skills in 3 new areas, each with a standard, on home | `MOD-01 …` |
| MOD-02 | Echo beats judge count and grouping, forgiving on exact timing | `MOD-02 beat: …` |
| MOD-03 | Nitro bonus every 5 first-try right in a row, max 3 a session, a miss resets | `MOD-03 nitro …` |
| MOD-04 | Missions: same 3 per day on every device, paid once, all-three bonus, merge keeps payouts | `MOD-04 missions …` |
| MOD-05 | Today's Drive includes 2 explore stops | `MOD-05 …` |
| MOD-06 | Sink/float and puzzle show what happened | `MOD-06 …` |
| MOD-07 | Combo badge in the play bar | `MOD-07 …` |
| MOD-08 | No buying or keep-playing pressure in any new line or mission | `MOD-08 …` |
| MOD-09 | Grown-ups see new tabs, at-home ideas, missions and persistence | `MOD-09 …` |

Existing checks updated: every game (now 29) plays and records answers; drive covers 6 areas; check-up 22 questions; 14 dashboard tabs; home still fits one screen on every tablet and phone size (TAB-02, PHN-01).

## 5. Ideas for the next round
- Recorded human voice for the feelings stories and the beat game (CHAR-06).
- Co-play cards: "Do it together" prompts after a Feelings or Music game (Four Pillars: social interaction).
- Drag-to-fit puzzles and a free-play "beat maker" that rewards nothing, just for fun.
- Spanish audio (COMP-10).

## Ramps and roads redo (MOT-01..04, 2026-12-13)
Joe flagged that "Which ramp makes the car go faster?" drew the car going UP the ramp (where steeper is slower) and the car fell off the card after the answer; he also found the arrow pictures and the steep/gentle twin questions redundant.
- MOT-01 No arrows. Every card is one drawing: push = child behind the car, pull = child holding a rope, wall = brick wall, roads = asphalt vs grass. The "gentle ramp is slower" twin question is gone; level 2 is `steep`, `bumpy`.
- MOT-02 The ramp question says both cars roll down. Both boards are the same length; the steep one is propped on three blocks, the gentle one on one (the classic kindergarten ramp test: higher start = faster roll, goes farther).
- MOT-03 The car starts at the top of the ramp, nose downhill. Scenes keep a 5:3 box so slopes and car tilt match.
- MOT-04 On the right answer the car rolls along the drawing and stops inside the card. For the ramp and road questions both cards roll so the child sees the steep car (or smooth road car) go farther.
Tests: tests/modules.mjs (MOT-01..04).
