# Learner profiles and the skills check (ages 12 to 14)

In `/school/`: each learner has their own profile, and a self-assessment across all subjects shows where they are strong
and where to work next. The benchmark is the Texas Essential Knowledge and Skills (TEKS) for 6th to 8th grade, with
9th grade level questions so a strong learner is not capped.

## What it covers

6 subjects, 23 skills, 156 check questions (99 asked per check), 23 lessons and 92 separate practice questions.

| Subject | Asked | Texas source |
|---|---|---|
| English language arts | 20 | 19 TAC 110.22 to 110.24 (2017) |
| Math | 24 | 111.26 to 111.28 (2012) |
| Science | 20 | 112.26 to 112.28 (2021) |
| World cultures and geography | 15 | 113.18 (grade 6) |
| Texas and U.S. history and civics | 12 | 113.19, 113.20 |
| Health and technology | 8 | 115.27, 126.19 |

New social studies TEKS were adopted in June 2026 but start in 2031-32 (grade 6) and 2032-33 (grades 7 and 8), so the
current ones are the benchmark. Questions are original, not taken from STAAR or any publisher.

## How it scores

- Each answer moves an estimated level (6 to 9) up or down, and the next question is picked near that level (a
  three-parameter item response model, with guessing at 1 in 4). "I don't know yet" counts as not known.
- Labels against the learner's grade: Ahead, On track, Almost there, Needs work. Skills Texas teaches in a later grade say so.
- No right or wrong is shown during the check, so it can be taken again. The app suggests waiting six weeks.

**Limits, also shown to the learner:** question levels were set by hand from the standards and have not been tried out on
a large group of students. Each skill has 4 or 5 questions: a first look, not a verdict. It is not a STAAR score. Grade 8
social studies codes were checked against TEA's 2018 crosswalk, not the 2022 text. About 70 of the 99 questions repeat on
a retake. It does not test essay writing, fine arts, PE or a second language.

In simulation, a learner exactly at the start of 8th grade work is labelled On track 62% and Almost there 32% of the time
per subject; all guesses gives Needs work 99% of the time; a learner well above gives Ahead 97% of the time.

## Profiles and sign-in

- **This device only:** `/school/#/who`, a name and a grade. No email.
- **Family account:** a parent adds a child on the family dashboard and picks 3rd to 12th grade. Signed in on School, the
  parent picks who is learning.
- **A learner's own Google sign-in, 13 or older:** a parent adds the email on the child's page and confirms the age. The
  learner signs in at School and confirms the family. It reaches only that child's `courses`, never another child, the
  dashboard, or the family's settings. Removing it cuts access at once.

Data: `parents/{uid}/children/{id}/courses/{course}` (state as JSON text; `summary` feeds the dashboard) and
`student_links/{email}`. **Publish `firebase/firestore.rules` when this goes live** (FIREBASE-SETUP step 6). Until then,
device-only profiles work, and adding a sign-in or backing up a learner's work is refused.

## Requirements and checks (`tests/skills-check.mjs`, in `npm test`)

| REQ | Requirement |
|---|---|
| SKC-01 | 6 subjects, 23 skills; unique questions, four choices, each with a standard and level |
| SKC-02 | Under 15% of right answers are clearly the longest choice |
| SKC-03 | A learner is chosen first; home puts their grade and the check at the top |
| SKC-04 | "I don't know yet" offered; no feedback during the check |
| SKC-05 | Stop and continue, on another device too when signed in |
| SKC-06 | The report matches a made-up learner's known strengths and gaps |
| SKC-07 | "Work on these first" links to lessons |
| SKC-08 | Learners on one device are kept apart |
| SKC-09 | Parents pick a school grade; little-kid settings are hidden |
| SKC-10 | A learner's sign-in needs 13+ confirmation and the learner's yes, and ends when removed |
| SKC-11 | A learner on the parents' site is sent to School |
| SKC-12 | Parents see each learner's report on any device |

## Protected test page

Each part starts with the rules, runs on a protected page, and reports how it was taken. A parent confirms results on the family dashboard. See [ACCOUNTS-AND-TESTS.md](ACCOUNTS-AND-TESTS.md) (ACC-07 to ACC-12).
