# Job Town: hands-on job play (Dec 2026)

Owner: Claude (Job Town thread). Joe's ask (2026-12-13, [JOE]): the kids' learning feels weak and boring, "not just click click click". Add jobs such as police, firefighter, soldier, astronaut, doctor, farmer, veterinarian, nurse and teacher, plus jobs kids like now. Give each job its own tasks and show every job for both girls and boys. Make it interactive and fun, focused on what a 5 to 6 year old should know. Tie it to detailed objectives that grown-ups can check, and don't make prizes too easy to win.

Tags: [SOURCE] = from a cited source, [INFERRED] = our reading of sources, [ASSUMPTION] = not yet checked with Luisito, [JOE] = Joe's decision.

## 1. What the research says, and what we did with it

| # | Finding | Tag | Design decision |
|---|---|---|---|
| R1 | 58% of 124 popular "educational" apps scored low on the Four Pillars: active ("minds-on"), engaged, meaningful (linked to the child's life), socially interactive. Apps scored higher when children had to produce a response rather than tap for a cause-and-effect. (Meyer, Zosh, Hirsh-Pasek, Radesky et al. 2021, *J. Children and Media*.) | [SOURCE] | Every task asks the child to *produce* the answer with an action: put exactly 6 drops on the fire, spell c-a-t with tiles, build the rocket from shapes. No task is just "tap one of two cards". |
| R2 | The same study found that irrelevant rewards (for example, virtual toys for doing maths) may build extrinsic motivation instead of intrinsic motivation. | [SOURCE] | The reward is inside the task: the fire goes out, the rocket launches, the puppy gets home. A shift earns no bonus stars (JOB-08). Ranks are earned by finished shifts, never at random. |
| R3 | Guided play is as effective as direct instruction, and better for some maths outcomes, up to at least age 8 (Skene et al. 2022, *Child Development*, meta-analysis). | [SOURCE] | Job play is guided play: a clear goal and scaffolding (spoken prompt, forgiving drops, a clue after two misses), with the child doing the work. |
| R4 | Ages 3 to 5 handle tapping, swiping and dragging, but fine motor control is "very limited". Touch targets should be at least 2 × 2 cm. Exact drags frustrate children, so let them tap the destination as well as drag. (Nielsen Norman Group, children's UX and physical development.) | [SOURCE] | Every drag also works as tap-to-pick, tap-to-place. Drops land within 48 px of a target, and when targets overlap the right one wins. Targets are 46 to 96 px. Nothing needs two hands or speed (JOB-04). |
| R5 | Active touch builds fine motor skill, and passive watching doesn't. Interaction should match the learning goal, for example touching where a hidden object is rather than anywhere. Children aged 4 to 6 transfer app learning to real life better than 3-year-olds, and co-play helps. (KQED MindShift review of app studies, incl. Kirkorian.) | [SOURCE] | The action *is* the skill: one drop per count (one-to-one), stopping at N (cardinality), the bandage on the arm (body-part vocabulary). |
| R6 | Children draw firefighters, surgeons and pilots as men 61 times to 5 times as women. Career ideas form around age 7, and fewer than 1% of children meet role models from the world of work. (Education and Employers "Drawing the Future", 20,000+ drawings, via the World Economic Forum.) | [SOURCE] | Every job card shows a woman and a man side by side (JOB-02). The child picks their own look (girl or boy, 5 skin tones), and that worker plays every shift. |
| R7 | Gen Alpha dream jobs (Whop survey of 910 US kids aged 12 to 15, 2024): YouTuber 32%, TikTok creator 21%, doctor/nurse 20%, app or game developer 19%, entrepreneur 17%, artist 16%, athlete 15%, teacher 14%. | [SOURCE] | Added **Game maker** (developer), plus **Pilot, Chef, Mechanic, Builder and Scientist**. Content creator was left out: [INFERRED] it isn't an age-appropriate role model for 5-year-olds in this family's app. |
| R8 | Virtual pets are among 2025-26's hottest toys (Bitzee digital pets, Toy Insider and ABC trending lists). | [SOURCE] | Pet reward collection is the **next update**, in realistic 3D (same pipeline as the new cars, PR 39). It is not in this PR. |
| R9 | Teachers like Ms. Rachel pause after a question so the child can answer, and leave out the last word of a familiar line for the child to fill in (NAEYC, "The Power of Pause"). | [SOURCE] | Each task speaks once, then waits; it never rushes or times. The voice counts with the child ("1, 2, 3") as things go in. On a miss it says what happened ("You have 3. We need 4."). |
| R10 | Community helpers are a standard preschool and kindergarten social studies unit (Head Start ELOF, state early learning guides). | [SOURCE] | Each shift opens with one sentence on what the job does ("Veterinarians are animal doctors. They take care of pets."). |

Sources: Meyer et al. 2021 via [PMC8916741](https://pmc.ncbi.nlm.nih.gov/articles/PMC8916741); [Skene et al. 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC9545698); [NN/g children's UX](https://www.nngroup.com/articles/children-ux-physical-development/); [KQED MindShift](https://www.kqed.org/mindshift/61995/can-young-children-learn-from-educational-apps); [WEF Drawing the Future](https://www.weforum.org/stories/2018/01/kids-draw-their-future-jobs-careers/); [Fortune, Gen Alpha dream jobs](https://fortune.com/article/gen-alpha-dream-careers-youtuber-influencer-social-media/); [ABC trending toys 2026](https://abcnews.com/shop/story/top-trending-toys-2026/?id=136566666); [Toybook, digital pets](https://toybook.com/digital-pets-feature-january-2025); [NAEYC, The Power of Pause](https://www.naeyc.org/node/4895).

## 2. Jobs, tasks and objectives (ages 5 to 6)

Each task writes its result to an existing skill in `shared/skills.js`, which has the standard code. The grown-ups dashboard, the parent website and the Trophy Room (PR 40) therefore show Job Town progress per objective with no extra wiring. Items come from the child's current level of that skill (adaptive, Leitner review).

| Job | Task (what the child does) | Skill → objective | Standard |
|---|---|---|---|
| Firefighter | Put exactly N water drops on the fire, then Done | numbers.count: counts out N, one-to-one, stops at N | K.CC.4, K.CC.5 |
| Firefighter | Drive the fire truck to house number N | numbers.numerals: reads numerals 0 to 20 (14 vs 41 traps) | K.CC.3 |
| Police officer | Take the lost puppy to the house with letter X | letters.names: knows capital letters | RF.K.1d |
| Police officer | Fix the siren light pattern (2 blanks) | shapes.patterns: extends AB, AAB, ABB, ABC | K.OA (early algebra) |
| Doctor | Bandage on the named body part | wonder.body: names 10 body parts | NHES 1.2.1 |
| Doctor | Give the sticker to the patient who feels X | feelings.faces: reads emotions | ELOF SE 7; CASEL |
| Nurse | Pick the right tool and put it in the right place (thermometer, ice pack, tissue…) | wonder.body: health helpers | NHES 1.2.1, 7.2.1 |
| Nurse | Ice pack to the patient with the bigger temperature | numbers.compare: compares numerals | K.CC.7 |
| Veterinarian | Bandage on the puppy's ear, leg, tummy… | wonder.body | NHES 1.2.1 |
| Veterinarian | Exactly N treats in the bowl | numbers.count | K.CC.4, K.CC.5 |
| Astronaut | Countdown: tap the numbers counting back, rocket launches | numbers.next (count back / count on) | K.CC.2 |
| Astronaut | Build the rocket from shapes into outlines | shapes.shapes: names flat shapes | K.G.2, K.G.3 |
| Soldier | March: stepping stones in counting order (or by tens) | numbers.next | K.CC.1, K.CC.2 |
| Soldier | Pack the backpack for the weather (only what you need) | wonder.weather | NGSS K-ESS3-2 |
| Farmer | Load the truck with things that start like "pig" (leave the rest) | sounds.first: initial sounds | RF.K.2d |
| Farmer | 2 eggs + the hen lays 3 more, then "how many in all?" | numbers.add | K.OA.1, K.OA.2 |
| Teacher | Spell the picture word with letter tiles | words.cvc: encodes CVC words | RF.K.3b, L.K.2d |
| Teacher | Big letter cards into little-letter cubbies (3 at once) | letters.lowercase | RF.K.1d |
| Chef | Pizza: 1 tomato + add 4 mushrooms, how many toppings? | numbers.add | K.OA.2 |
| Chef | Give away 3 of 7 cookies, how many left? | numbers.sub | K.OA.2 |
| Chef | Fruit stick pattern | shapes.patterns | K.OA |
| Mechanic | Fix the car's dents with the right shape pieces | shapes.puzzle | K.G.4, K.G.6 |
| Mechanic | Fill the tire rack to 10, how many did you add? | numbers.make10 | K.OA.4 |
| Pilot | Climb by tens to the next altitude | numbers.next (tens) | K.CC.1 |
| Pilot | Unload N bags, how many left? | numbers.sub | K.OA.2 |
| Scientist | Sort 4 things into Living / Not living | wonder.living | NGSS K-LS1-1 |
| Scientist | Sort 3 things into Floats / Sinks (with the reason spoken) | wonder.float | NGSS K-PS (predict, test) |
| Builder | Wall needs 10 bricks: add until 10, how many added? | numbers.make10 | K.OA.4 |
| Builder | Build the house from shapes | shapes.shapes | K.G.2 |
| Game maker | Design a level pattern | shapes.patterns | K.OA |
| Game maker | Unlock the levels in counting order | numbers.next | K.CC.2 |

New skill: **wonder.body** "My body and health" (10 body parts, then 6 health helpers), which has std and desc so it shows in reports and the Trophy Room.

## 3. Requirements and checks (tests/jobs.mjs, 53 checks)

| REQ | Requirement | Check |
|---|---|---|
| JOB-01 | Job Town has 15 jobs, including all nine Joe named | card count, ids |
| JOB-02 | Every job is shown as a woman and a man. The child picks girl or boy and a skin tone (saved, synced). All 150 worker pictures exist | grid, look, fetch |
| JOB-03 | Nine hands-on task types (give, deliver, sort, order, build, pattern, spell, care, drop). Each is played start to finish, wrong moves are misses, and every task builds for every item of its skill | per engine |
| JOB-04 | Small hands: drag or tap-to-pick, tap-to-place. Forgiving drops. Tap a thing in the box to take it back. A clue glows after 2 misses (errorless). The voice says what happened | drag, tap, clue |
| JOB-05 | About half of practice and Today's Drive questions become a hands-on job version of the same skill and item. Check-ups and Word Race stay plain | Math.random stub, check-up |
| JOB-06 | Every result is recorded on the skill item, and each shift is logged in `p.jobLog` ({t, date, job, n, c, secs, skills}, newest 120) for the dashboard | state |
| JOB-07 | A shift is 5 tasks from that job (skills whose prerequisites aren't met are skipped). Ranks: Trainee after 1 shift, Pro after 3, Chief after 8 (`p.jobs[job].shifts`) | shift |
| JOB-08 | Prizes stay hard to win: 1 star per task like any question, no shift bonus | stars |
| JOB-09 | Family values rule: no magic words | scan |

Data for other threads: `state.look {g, tone}`, `state.jobs {jobId: {shifts, last}}`, `state.jobLog [...]`. `model.merge` keeps the higher shift count and the union of logs.

## 4. Art

Workers and props are **Microsoft Fluent 3D emoji** (MIT licence, github.com/microsoft/fluentui-emoji). They are polished 3D renders in the same style across all jobs, with every job available as a woman and a man in 5 skin tones. `scripts/build-job-art.py` converts them to WebP (160 px workers, 128 px props, about 2.5 MB total, loaded on demand and cached by the service worker as used). There is no Fluent soldier, nurse or vet, so: soldier = pilot recoloured olive with the Fluent military helmet; nurse = health worker in teal scrubs; vet = health worker in green scrubs. Credits: img/jobs/CREDITS.md.

## 5. Not in this PR / next

- **Pet reward collection** (realistic 3D dogs, cats and more, like the JDM tune shop) is the next update. It will use PR 39's offline 3D render pipeline.
- Letter tracing (a sign-painter job) is the next "muscle memory" task. It was ranked #3 in the Dec 11 gap audit.
- Play test with Luisito (J-gate): which jobs he picks, and whether 5-task shifts are the right length [ASSUMPTION].
