# Learning Garage Study: adult learning (Security+, GED, and what comes next)

Status: built in this PR. Lives at `/learn/` on the website and inside the Android/iPhone apps (reached from the
grown-ups dashboard, behind the parental gate). Tests: `tests/learn.mjs` (REQ ids AL-01..AL-14 below).

## 1. Decision: where adult learning lives

**A separate area of the same site, app, and Google account: `/learn/` ("Learning Garage Study").**

- Same sign-in (Firebase, Sign in with Google) as the parent site, so one account works everywhere.
- Its own look (navy, linen, gold; no cartoon cars) and its own screens, so nothing adult appears on a child's screens.
  The kids' app links to it only from the grown-ups dashboard, which is behind the parental gate.
- Its own data: `learners/{uid}/courses/{courseId}` in Firestore, readable and writable only by that adult. It is not
  part of the family (`parents/{uid}`), so a co-parent never sees the other's study, and it never mixes with a child.
- Works with no account (saved on the device) and offline after the first visit, like the kids' app.
- The parent site home shows a "Your own study" card with the readiness estimate, and its menu has "Adult study".

Rejected: a separate app or domain (second login, second store listing, double the upkeep) and putting courses inside
the kids' app screens (breaks the child-first brand promise).

## 2. Research summary

### Exams (checked 9 Dec 2026)

| Exam | Current version | Format | Pass |
|---|---|---|---|
| CompTIA Security+ | **SY0-801 (V8), launched 17 Nov 2026.** SY0-701 retires (English) 11 Jun 2027. | Up to 90 questions, multiple choice + performance-based, 90 min. Domains: 1 General Security Concepts 16%, 2 Threats, Vulnerabilities, and Attacks 24%, 3 Security Architecture 19%, 4 Security Operations 27%, 5 Program Management and Oversight 14%. 27 objectives. New: 2.6 AI threats (prompt injection, poisoning, jailbreaking, hallucination), LLMs and public repos as attack surfaces, SSE, passkeys, canary accounts, CSPM, BIMI, residual risk, RFP/RFI/RFQ, MITRE ATT&CK / Kill Chain / Diamond Model. | 750 on 100-900 |
| GED | Four separate tests | Math 115 min (calculator + formula sheet), RLA 150 min incl. 45-min essay, Science 90 min, Social Studies 70 min. Official readiness check: GED Ready (Green = likely to pass; required for online testing). | 145 on each (100-200); 165+ College Ready |

Sources: [CompTIA Security+ V8](https://www.comptia.org/en-us/certifications/security/v8/),
[SY0-801 objective list (secuspark)](https://www.secuspark.com/exam-objectives/security-plus-sy0-801),
[SY0-701 vs 801 (certempire)](https://certempire.com/comptia-security-plus-sy0-801/),
[GED test subjects](https://ged.com/en/curriculum), [GED score scale](https://www.ged.com/score_scale/).
Objective names in the app are our paraphrases; the official CompTIA objectives PDF is the authority.

### What the prep tools people pass with actually do

| Tool | What helps | What we copied (as a feature, not content) |
|---|---|---|
| Professor Messer (free videos, notes) | Short lessons per objective, in objective order | One short lesson per objective, numbered to the blueprint |
| Jason Dion / Udemy practice exams | Full timed exams, detailed explanations, PBQs | Timed practice exams weighted by domain, PBQs first, review every question |
| Pocket Prep, CertMaster Practice | Daily questions on the phone, readiness score, weak-area focus | Daily drill, readiness on the real scale, weak spots |
| Anki / Quizlet | Spaced repetition flashcards | Leitner spacing for both questions and flashcards |
| GED Ready, Kaplan, Khan Academy | Per-subject readiness, essay rubric, math fundamentals | Per-subject readiness, essay practice with the 3-trait self-score, formula sheet |

Learning research behind it: retrieval practice (testing effect), spacing, interleaving, and calibration (marking
guesses), which are the best-supported study techniques for adults.

All questions, lessons, and essay passages are **original** Learning Garage writing mapped to the published objectives.
Nothing is copied from CompTIA, GED Testing Service, or other publishers' question banks.

## 3. What was built

- `learn/engine.js`: course registry, grading (multiple choice, select-all, ordering, matching), spaced repetition
  (boxes 0-5; 10 min / 1 / 3 / 7 / 16 / 35 days), "I guessed", mastery and readiness, weighted exams, merge of device and cloud copies.
- `learn/courses/secplus.js`: SY0-801, 27 lessons, 139 questions (6 performance-based), 49 flashcards (ports, acronyms, formulas).
- `learn/courses/ged.js`: 4 subjects / 21 topics, 93 questions, 2 essay prompts with original paired passages, formula sheet, 26 flashcards.
- `learn/app.js` + `app.css`: home, course dashboard (readiness, today, weak spots, domains, recent exams), lessons with
  quick checks, practice by topic, daily drill, review mistakes, flashcards, timed practice exams with flag and question map,
  results with domain breakdown, study plan (test date, daily goal), GED essay practice and formula sheet.
- `shared/cloud.js`: `getStudy`, `saveStudy`, `deleteStudy`; account deletion also deletes study.
- `firebase/firestore.rules`: `learners/{uid}/courses/{courseId}` owner-only, fields `state` and `updated_at` only.

### Requirements (tested in tests/learn.mjs)

AL-01 Security+ is SY0-801 with V8 domain weights and 750/900 scale · AL-02 every objective has a lesson and 3+ questions ·
AL-03 PBQs and flashcards · AL-04 GED four subjects · AL-05 grading of all item types · AL-06 spaced repetition and guesses ·
AL-07 readiness bands · AL-08 weighted timed exams · AL-09 works with no account · AL-10 explained feedback linked to the lesson ·
AL-11 GED per-subject readiness · AL-12 essay practice · AL-13 private cloud backup under learners/{uid} · AL-14 shipped in the apps.

## 4. Steps for Joe

1. **Publish the updated Firestore rules** (Firebase console -> Firestore -> Rules -> paste `firebase/firestore.rules` -> Publish).
   Until then study is saved on the device only, and the app says so. The same publish also turns on family invites.
2. Try it: open `/learn/` on the site, or Grown-ups -> Adult study in the app.

## 5. Courses added after the first release (Joe: "Do it", 9 Dec 2026)

All six recommended courses, built on the same engine (one file each in `learn/courses/`):

| Course | Version and pass rule (checked 9 Dec 2026) | Content |
|---|---|---|
| Personal Finance Basics (`finance`) | Skill course, goal 80 | 10 topics, 42 questions, 13 cards |
| Digital Skills and AI at Work (`digital`) | Skill course, goal 80 | 9 topics, 36 questions, 11 cards |
| U.S. Citizenship Civics Test (`civics`) | 2025 test for applications filed on or after 20 Oct 2025: up to 20 of 128 questions asked aloud, 12 correct to pass (2008 test: 6 of 10). Officeholder answers must be checked on uscis.gov. | 7 topics, 57 questions, read aloud |
| CompTIA A+ (`aplus`) | V15: Core 1 220-1201 (pass 675) and Core 2 220-1202 (pass 700), both 100-900 | 13 topics across 9 domains, 52 questions, per-core readiness and exams |
| CompTIA Network+ (`netplus`) | N10-009 (launched 20 Jun 2024), pass 720; domains 23/20/19/14/24 | 11 topics, 45 questions |
| CDL Permit Knowledge Tests (`cdl`) | General Knowledge, Air Brakes, Combination; each needs at least 80% (49 CFR 383.135); CLP held 14 days; ELDT for first Class A/B | 6 topics, 32 questions, per-test readiness |
| English for Work (`english`) | Skill course, goal 80 | 8 topics, 34 questions, read aloud |

Sources: [USCIS 2025 civics test (ProLiteracy summary)](https://proliteracy.org/news/what-to-know-about-the-2025-updates-to-the-us-citizenship-civics-test),
[A+ Core 1 V15](https://www.comptia.org/en/certifications/a/core-1-v15/), [A+ domains (Infosec)](https://infosecinstitute.com/resources/a/comptia-a-exam-domains-overview/),
[Network+ N10-009 (Infosec)](https://infosecinstitute.com/resources/network/network-exam-details-and-process/), [49 CFR 383.135](https://www.law.cornell.edu/cfr/text/49/383.135).
CDL numbers follow federal rules and typical state manuals; learners must read their own state's manual.

Engine additions: `parts` (separate readiness and pass marks per exam part, e.g. A+ Core 1/Core 2, CDL tests), per-form score scales,
`speak` (Read aloud button using the device voice), `kind: 'skill'` courses with a mastery goal instead of a pass mark, and grouped home screen.
Tests: AL-15 (nine courses), AL-16 (every course complete), AL-17 (read aloud).

## 6. Government contracting compliance courses (Joe: "Make them public", 18 Dec 2026)

| Course | Status (checked 18 Dec 2026) | Content |
|---|---|---|
| CMMC Level 1 and 2 Readiness (`cmmc`) | Skill course, goal 80. DoD paused CMMC in Phase 1 on 13 Jul 2026; DFARS Class Deviation 2026-O0025 (Rev 3) lets new solicitations require only Level 1 (Self) or Level 2 (Self). Re-check before each release. | 15 topics across 7 phases, 51 questions, 15 cards |
| CMMI v3.0 for Defense Contractors (`cmmi`) | Skill course, goal 80. Practice-area counts left out because no official source confirmed them. | 8 topics across 4 domains, 26 questions, 12 cards |

Sources: [DoD CIO, About CMMC](https://dodcio.defense.gov/CMMC/About/), [32 CFR Part 170](https://www.ecfr.gov/current/title-32/subtitle-A/chapter-I/subchapter-G/part-170),
[DFARS Class Deviation 2026-O0025 Rev 3](https://www.acq.osd.mil/dpap/dars/classdev/DFARS_RFO/Part-240/2026-O0025_Rev3_TAB_A_Deviation_Memo.pdf), [ISACA CMMI](https://www.isaca.org/enterprise/cmmi-performance-solutions).
Not legal advice. No company is named as certified. Tests: AL-15 (eleven courses).

## 7. Ideas for later

Spanish versions of GED and civics, CompTIA CySA+ after Security+, food handler and forklift safety certificates, and HiSET/TASC for states that use them instead of the GED.
