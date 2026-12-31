# Learning Garage School: grade-level lessons and check-on-learning tests (Pre-K to 12th)

Joe asked (2026-12-21) for "learning and check on learning type tests for various age groups (grade level) from
previous to 12th". This adds `school/`, a third area of the site beside the kids' app and adult study.

## What it is

- **14 grades**: Pre-K, Kindergarten, 1st to 12th, grouped Early learning (Pre-K to 2nd), Elementary (3rd to 5th),
  Middle school (6th to 8th), High school (9th to 12th).
- **4 subjects per grade**: English/reading (30%), math (30%), science (20%), social studies (20%). High school
  subjects follow the usual course sequence: 9th English I, Algebra I, Biology, World Geography; 10th English II,
  Geometry, Chemistry, World History; 11th English III, Algebra II, Physics, U.S. History; 12th English IV,
  Precalculus and Statistics, Earth and Environmental Science, Government and Economics.
- **3 topics per subject** (168 topics), each with a short lesson (summary, key points, one line to remember), the
  standard it maps to, and 4 explained questions (672 questions). Original writing.
- **Check on learning**: a test per subject (10 questions) and an end-of-grade test (24 questions, weighted by
  subject). No feedback until the end, then every answer explained and broken down by subject.
- **Mastery score** 0 to 100 per subject: mastery of each topic (spaced repetition, Leitner boxes) blended with the
  last tests. 80+ Mastered, 65-79 Almost there, below that Keep practicing.

## Standards

English and math: Common Core State Standards. Science: NGSS. Social studies: C3 Framework. Pre-K: Head Start ELOF.
Every topic carries its code (`std`), shown under the lesson.

## How it is built

- Same engine and screens as adult study: `learn/engine.js` and `learn/app.js`. `school/index.html` sets
  `window.LG_SITE = { mode: 'school', ... }` before `learn/app.js` loads; that switches wording (grades, subjects,
  tests), band labels, the summary key, the about page, and allows untimed tests (`minutes: 0`).
- `school/school.js` (`LGSchool.grade`) turns a compact grade file into an engine course. Grade files:
  `school/grades/<id>.js`. In each question the FIRST choice is right; the app shuffles.
- Young learners: Pre-K to 1st grade tests are untimed and Read aloud reads the choices too (`speakChoices`);
  read aloud is on through 3rd grade. A question can carry `say` (text to speak instead of the emoji stem).
- Progress: `localStorage lgStudy:<grade>`, plus Firebase backup when a grown-up signs in (same path as adult study).
  Summary `lgSchoolSummary` (never `lgStudySummary`) feeds the "School" card on the parent site's family page.
- Links: parent site menu, adult study menu, kids' app grown-ups area (behind the parental gate). Bundled into the
  native apps via `scripts/build-web.mjs`.

## Requirements and checks (tests/school.mjs, in npm test)

| REQ | Requirement |
|---|---|
| SCH-01 | 14 grades, Pre-K to 12th, in order |
| SCH-02 | 4 subjects per grade, weights total 100 |
| SCH-03 | 3+ topics per subject, each with lesson, standard code, 4+ questions |
| SCH-04 | A test per subject plus an end-of-grade test |
| SCH-05 | Pre-K to 1st untimed with choices read aloud; read aloud through 3rd |
| SCH-06 | Home lists every grade in four groups |
| SCH-07 | Lessons show key points and the standard |
| SCH-08 | Answers saved; school summary kept separate from adult study |
| SCH-09 | Test results by subject |
| SCH-10 | Parent site family page shows each grade's subject scores |

Learner profiles and the Texas skills check are in [SKILLS-CHECK.md](SKILLS-CHECK.md).

## Next steps (not built)

- More topics per subject (a full year is roughly 8 to 12 units per subject); add them topic by topic in the grade files.
- Picture-based items (drag, count objects in SVG) for Pre-K to 1st, like the kids' app games.

## Look, sign-in and honest tests

One plain look for every grade, a learner dashboard (`school/home.js`) and protected tests from 3rd grade up (`school/focus.js`): see [ACCOUNTS-AND-TESTS.md](ACCOUNTS-AND-TESTS.md).
