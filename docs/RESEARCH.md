# Research basis: what ages 5 to 6 should know, and how the app teaches it

Scope: kindergarten (ages 5 to 6). Priority: letters, numbers, sight words. Written 2026-12-06 for the S2 curriculum build. The Feelings, Wonder, Music and Puzzle modules and the game layer (Dec 2026) are covered in `docs/GAME-MODULES.md`.

## 1. What to teach (Common Core State Standards, kindergarten)
The app's core 19 reading and math skills map to the kindergarten standards most states use. Full map: `shared/skills.js` (each skill lists its standard).

| Area | Standard | Skill in the app |
|---|---|---|
| Letters | RF.K.1d: name all upper- and lowercase letters | Letter names, Little letters |
| Letters | RF.K.3a/b: main sound for each consonant, short vowel sounds | Letter sounds |
| Sounds (phonological awareness) | RF.K.2a rhymes, 2b syllables and blending, 2d first sound | Rhyming, Clap the parts, Word mixer, First sounds |
| Words | RF.K.3c: read common high-frequency words by sight | Sight words (Dolch pre-primer + primer, 92 words) |
| Words | RF.K.3b, RF.K.4: decode and read short words | Read short words (CVC: cat, pig, bus) |
| Numbers | K.CC.1–2: count to 100 by ones and tens, count on from any number | What comes next |
| Numbers | K.CC.3: read numerals 0–20 | Number names (includes the 14 vs 41 reversal check) |
| Numbers | K.CC.4–5: one-to-one counting and cardinality to 20 | Counting things (tap each one, then say how many) |
| Numbers | K.CC.4b / subitizing | Quick look (dice dots, ten-frames) |
| Numbers | K.CC.6–7: compare groups and numerals | More or fewer |
| Numbers | K.OA.1, 2, 5: add and subtract within 10, fluent within 5 | Adding within 10, Taking away within 10 (story problems) |
| Numbers | K.OA.4: make 10 | Make 10 (ten-frame) |
| Shapes | K.G.2–3: name flat and solid shapes in any size or turn | Shapes (random size, turn and color; sphere, cube, cone, cylinder) |
| Patterns | early algebra | Patterns (AB, AAB, ABB, ABC, AABB) |

Off-screen on purpose (listed in the dashboard's K checklist): handwriting, story retelling, measuring and sorting real objects.

Sources: state copies of the Common Core K standards, e.g. [NJ 2023 K math](https://www.nj.gov/education/standards/math/2023/kindergarten.shtml), [Kansas K math](https://www.ksde.gov/Portals/0/CSAS/Content%20Area%20%28A-E%29/Elementary%20K-6/Kindergarten%20Math%20Standards.pdf), [Michigan ELA K](https://www.michigan.gov/documents/mde/ELA_Grade_K_388004_7.pdf), [Utah counting and cardinality guide](https://www.schools.utah.gov/curr/mathematics/_mathematics_/_core/_math_core_guides_tab_/CoreGuidesKindergartenCountingCardinatily.pdf).

## 2. How it teaches (learning-science choices)
- **Spaced retrieval, not cramming.** Each item (a letter, a word, a fact) sits in a Leitner box. A first-try right answer moves it up; from box 2 up it only climbs when it is due again (1, 3, 7, 14 days). "Mastered" means recalled correctly on at least three separate days, days apart. A miss sends it back to box 1. Research on young children's word learning shows spaced, expanding retrieval improves retention: [Leonard et al. 2024, JSLHR](https://learninglab.psych.purdue.edu/downloads/2024/2024_Leonard_et_al_JSLHR_Expanding_Retrieval.pdf), [Haebig et al. 2021](https://learninglab.psych.purdue.edu/downloads/2021/2021_Haebig_et_al_JSLHR.pdf), [retrieval sessions and retention, J. Child Language](https://resolve.cambridge.org/core/services/aop-cambridge-core/content/view/CAD724BCD77EB45BE82D698F6B832E6C/S0305000923000752a.pdf/fostering-retention-of-word-learning-the-number-of-training-sessions-children-retrieve-words-positively-relates-to-post-training-retention.pdf), [PMC review](https://pmc.ncbi.nlm.nih.gov/articles/PMC8153404).
- **Interleaving.** About 1 in 4 questions is a due review from an earlier level; Today's Drive mixes four areas plus a review lap.
- **Mastery-based levels.** A level opens at 8 of the last 10 first tries and only after every item in the level has been seen.
- **Errorless correction.** First miss: a spoken hint and another try. Second miss: the right answer glows and the child taps it. Only the first try counts toward mastery.
- **Separate check on learning.** Practice helps; check-ups and the Word Race do not (no hints, one try), so they measure what the child can do alone.
- **Systematic phonics and phonological awareness** (Science of Reading): sound games are listening-only, so pre-readers can play; letter sounds use keyword pictures (apple, bus) so the device voice never has to say an isolated phoneme; decoding starts once letter sounds reach level 3.
- **Early math progressions** (WWC "Teaching Math to Young Children"): one-to-one counting before cardinality, subitizing, ten-frames, and story-problem addition before symbols alone.
- **Motivation without pressure:** stars, a prize collection per theme, level-up celebrations, no timers, no losing, short daily sessions (5 to 15 minutes).

## 3. Known limits
- Device text-to-speech varies by tablet; recorded audio is on the roadmap (S3).
- Phoneme-level blending (c-a-t) waits for recorded audio; the app blends compound words and syllables now.
