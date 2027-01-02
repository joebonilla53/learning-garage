# ACE plan: Learning Garage (family-edtech)

PROJECT: family-edtech · lane: learning-garage (was sight-words-lucito) · owner: Joe · v1.2, 2026-12-06
Rules applied: ACE Operating Rule (decision rule, batched Joe gate, retro-to-checks), SDLC R11/R14/R24, R-BUILD-GATE-QC, R-UI-QA-QC-GATE, child-safety overlay, family-edtech profile rules.

## 1. Goal
An audio-first learning app for a 5-year-old on a Fire HD 10, with a parent check-in, starting with early learning (sight words, counting, letters) and growing to older age bands. Daily use: one 10-minute guided session ("Today's Drive").

## 2. Requirements (each has an owner and an automatic test)
Tests live in `tests/smoke.mjs` and run with `npm test` locally and on every PR (`.github/workflows/checks.yml`).

| REQ | Requirement | Owner | Test | Status |
|---|---|---|---|---|
| EDU-01 | One app: words, counting, letters, Word Race, shared stars and progress | Claude (build) | smoke 2–5 | Done (PR #1) |
| EDU-02 | 40 Dolch pre-primer words, 10 a week; mastered after 3 right in a row | Claude | smoke 2, 5 | Done |
| EDU-03 | Word Race: 8 of 10 unlocks the next week | Claude | smoke 5 | Done |
| EDU-04 | Counting levels to 5/10/15/20; letters A–E/F–M/N–T/U–Z; level up at 8 of last 10 | Claude | smoke 3, 4 | Done |
| EDU-05 | Letters never show C, K and Q together | Claude | smoke 4 | Done |
| EDU-06 | Today's Drive: one guided session (5 words, 3 counting, 3 letters) ending at a finish line | Claude | smoke 6 | Done |
| EDU-07 | Spaced review: mastered words from earlier weeks come back about 1 in 4 rounds | Claude | code review | Done |
| PAR-01 | Grown-up check-in behind the parent PIN: levels, accuracy, words to practice, last 7 days, offline activity | Claude | smoke 7 | Done |
| PAR-02 | Child's first name is set on the device only, never stored in the repo | Claude | smoke 1, 7 | Done |
| SAFE-01 | No accounts, no ads, no links out, no data leaves the device (child-safety, COPPA) | Claude | code review: no network calls besides loading the app | Done |
| SAFE-02 | No child personal details in repo docs (R14, family-edtech profile) | Claude | grep review in PR | Done; repo renamed (J3) |
| DEV-01 | Installs to the home screen and works offline (manifest + offline cache) | Claude | smoke 8 | Done |
| DEV-02 | Progress from the earlier two apps carries over | Claude | smoke 1 | Done |
| UI-01 | Kid screens fit one tablet screen; answer buttons at least 100px (UI gate) | Claude | smoke 9 | Done |
| QA-01 | 10-minute smoke test on the Fire HD 10 with a parent present (R24) | Joe | checklist in BUILD.md | Waiting on J2 |

## 3. Build gate (R-BUILD-GATE-QC, sized for a static family app)
| Line | Status |
|---|---|
| Requirements written, each with REQ id, owner, test | YES (this file) |
| Research | YES: Dolch pre-primer list; lesson plan grounded in Science of Reading letter-sound work and WWC early math practice guide (docs/COMBINED-LESSON-PLAN.md) |
| Review | YES: Claude review + automated checks. Codex/ChatGPT review lanes not run in this session (substitute labeled per gate line 6) |
| Child-safety check | YES: SAFE-01, SAFE-02 |
| Joe's yes on scope | This thread: "build these instructions and plan, execute" (2026-12-06) |
| Publish | YES: Joe's go-ahead 2026-12-06 ("get these done without asking me") |

R11: nothing open is P0. Advisory items are in section 6.

## 4. 🚨 Joe gate: one batched checklist
Only these need you. Everything else was decided and built.

- [x] **J1 Publish to the tablet.** Done 2026-12-06 on Joe's go-ahead. Merge PR #1, then turn on GitHub Pages: repo Settings → Pages → Source "Deploy from a branch", Branch `main`, folder `/ (root)` → Save. The ACE handoff from 11/17 found the live link returning 404, so Pages is probably off now.
- [ ] **J2 Tablet check (10 min, R24).** On the Fire HD 10, open https://joebonilla53.github.io/learning-garage/ in Silk → menu → Add to Home screen. Open it, tap Grown-ups, enter his first name, then play one Today's Drive with him. Tell me anything that looks wrong or that he got stuck on.
- [x] **J3 Privacy of the repo.** Done 2026-12-06: renamed to `learning-garage` (option a). The repo is public and its name includes his nickname. Pick one: (a) keep it public and rename it (e.g. `learning-garage`; the Pages link changes), or (b) make it private (free GitHub Pages needs a public repo, so we'd host elsewhere). Recommendation: (a).

## 5. Execution
| Sprint | Scope | Status |
|---|---|---|
| S1 (today) | EDU-01..07, PAR-01..02, SAFE, DEV, UI, automatic checks | Built, 15 of 15 checks pass, in PR #1 |
| S2 | Full kindergarten curriculum (19 skills), spaced mastery, themes, several children, grown-ups dashboard, sync to the parent account: section 9 | Built, in PR (k-curriculum-dashboard) |
| S3 | Recorded human audio for praise and keywords; weekly parent summary | Planned |
| S4+ | Next age band (blending CVC words, adding within 20) on the same shell; see docs/ROADMAP.md | Planned |

## 6. Advisory (non-blocking, owner Claude)
- Device voice quality varies on Fire tablets; S3 replaces key prompts with recordings.
- Silk may not offer full "install" from the manifest; Add to Home screen still works.

## 7. Retro → checks
Each lesson from this build is now an automatic check, not a note:
| Lesson | Check |
|---|---|
| The old sight-words page shipped with syntax errors and nobody noticed | `no console errors` runs on every PR |
| Word cards showed pictures that didn't match the word | `words: 4 different cards including the target` |
| Word list was short (34 of 40) | Word Race test walks a full 10-word week |
| Two pages kept separate progress | `old progress carried over`, `progress survives reload` |

## 8. Tablet apps lane (Android, Fire, iPad)
Plan, REQs TAB-01..08 and the Joe gate (J-T1..J-T5) live in `docs/TABLET-APPS.md`. Checks: `tests/tablet.mjs` (part of `npm test`), `.github/workflows/android.yml`, `.github/workflows/ios.yml`.

## 9. S2: full kindergarten curriculum and grown-ups dashboard (2026-12-06)
Ask (Joe, 2026-12-06): "teaches everything a 5 to 6 yr old should know but especially letters, numbers, sight words... fun... a parent/guardian dashboard to check progress like a true learning model". Research: `docs/RESEARCH.md`. Tests: `tests/smoke.mjs` (27 checks). These supersede EDU-02, EDU-04, EDU-06 and PAR-01 above.

| REQ | Requirement | Owner | Test | Status |
|---|---|---|---|---|
| K-01 | 19 skills mapped to Common Core K: letters (names, lowercase, sounds), sounds (rhyme, first sound, syllables, blending), words (92 Dolch sight words, CVC reading), numbers (counting, numerals, counting on/back/tens, subitizing, compare, add, subtract, make 10), shapes, patterns | Claude | `all 19 games play`, `every item makes a valid question` | Built |
| K-02 | Per-item spaced-retrieval mastery (Leitner boxes 1/3/7/14 days); mastered only after correct recall on separate days; a miss resets | Claude | `spaced mastery` | Built |
| K-03 | Levels open at 8 of the last 10 first tries with every item seen; sight words open by passing the Word Race (8 of 10) | Claude | `counting levels up`, `word race` | Built |
| K-04 | Errorless correction: hint, then the answer glows; only the first try counts | Claude | `two misses reveal the answer` | Built |
| K-05 | Today's Drive: adaptive mix of all four areas plus a due-review lap; length 5/10/15 min (or the parent site's session_minutes); honours focus_areas | Claude | `today's drive covers all 4 areas` | Built |
| K-06 | Check-up: 16 questions at current levels, no hints, results by area kept over time | Claude | `check-up` | Built |
| K-07 | Themes per child: cars, fairies, space, animals, dinos, ocean (colours, mascot, counting objects, prizes, names); several children per tablet | Claude | `theme and name apply per child`, `switching child` | Built |
| K-08 | Grown-ups dashboard: overview (week vs last week), per-area and per-skill mastery with each item, focus list, trends (minutes, accuracy, mastery over time), check-ups, Word Races, K checklist, settings | Claude | `dashboard: all 9 tabs render`, `per-item mastery` | Built |
| K-09 | Sync: progress goes to the parent account through shared/cloud.js (summaries + full progress for item detail); two copies merge without losing work | Claude | `merging two copies` | Built; live once J-P keys are set |
| K-10 | Older progress (v1 apps, v2 Dec app) carries over | Claude | `v1 progress`, `v2 progress` | Built |
| K-11 | UI gate: kid screens fit one tablet screen; answers at least 100px; dashboard tabs under ~2,600px on a phone; reduced-motion respected | Claude | UI gate checks | Built |
| SAFE-03 | Data leaves the tablet only after a grown-up signs in to a parent account (replaces SAFE-01's "never"); no ads, no child accounts, nickname only | Claude | code review | Built |

Joe gate for S2:
- [ ] **J4 Merge the S2 PR** (Claude asks on a decision card; the live site and the Android APK update on merge).
- [ ] **J5 Tablet check of S2 (10 min, R24):** play one Today's Drive, open Grown-ups, look at Overview and one area tab.

## 10. Editions: Classic and Lamplight (faith) on one engine (2026-12-07)
Ask (Joe, 2026-12-07): two editions from one engine, brand guide applied to both ("Apply the brand guide to both"). How it works: `docs/EDITIONS.md`. Tests: `tests/editions.mjs` (31 checks, part of `npm test`).

| REQ | Requirement | Owner | Test | Status |
|---|---|---|---|---|
| ED-01 | One engine: editions change only brand text, grown-up colours, a few words and optional extras; skills, games, progress and the database are the same | Claude | `kid: same progress model in both editions` | Built |
| ED-02 | Classic (`neutral`) is the default: linen ground, navy ink, gold accents on the parent site and the kid app's grown-ups dashboard | Claude | `neutral is the default edition`, `neutral: grown-up screens use the brand linen palette` | Built |
| ED-03 | Lamplight (`faith`): navy ground, linen text, gold #D9B565; tagline; optional daily verse (WEB, public domain) for grown-ups only, can be turned off | Claude | `parents: faith palette...`, `faith shows the tagline and the daily verse`, `verse can be turned off`, `kid: verse switch hides it` | Built |
| ED-04 | Kids' learning screens keep the child's own theme; home tiles use the brand play colours in every edition; no religious icons on kid screens | Claude | `kid: the child's theme colors are untouched`, `kid: faith home still fits one tablet screen` | Built |
| ED-05 | Choice saved per device (`localStorage.lgEdition`) and on the parent account (auth `user_metadata.edition`, no schema change) | Claude | `parents: picking faith applies it and saves it`, `account: a new device follows...`, `account: changing the edition saves it...` | Built |
| ED-06 | `?edition=faith` on any page picks the edition (marketing links) | Claude | `parents: ?edition=faith link opens the faith landing page` | Built |
| ED-07 | Parent site asks once on first setup; edition can be changed later in Account and in the kid app's Grown-ups settings | Claude | `parents: first setup asks...`, `edition chooser is not asked again`, `account offers the edition`, `kid: grown-ups settings offer the edition` | Built |
| ED-08 | UI gate: WCAG AA contrast (axe) on every edition screen, no script errors | Claude | `faith family page passes accessibility checks`, `every faith screen passes...`, `faith grown-ups dashboard text keeps its contrast on every tab`, `no script errors` | Built |

Joe gate for editions:
- [x] **J-E1 Merge PR #6** (Joe, 2026-12-07: "merge").
- [ ] **J-E2 Tablet look (5 min):** open the app with `?edition=faith`, check home and Grown-ups, then switch back to Classic in Grown-ups → Settings.
- [ ] **J-E3 Brand names:** "Lamplight" and the tagline are still proposals (one-line change in `shared/editions.js`).

## 11. Game modules: Feelings, Wonder, Music, Puzzle pieces, Nitro, Pit Crew jobs (2026-12-09)
Ask (Joe, 2026-12-09): research industry best practice and what is popular, then build more modules that feel like a game and still teach. Research, design and REQs MOD-01..09: `docs/GAME-MODULES.md`. Tests: `tests/modules.mjs` (17 checks, part of `npm test`).

Joe gate for game modules:
- [ ] **J-M1 Merge the game-modules PR** (Claude asks on a decision card; the live site and the Android APK update on merge).
- [ ] **J-M2 Play test with Luisito (10 min):** one Today's Drive, one Echo beats game, one Sink or float. Note what he skips or asks for again.
- [ ] **J-M3 Reward pace:** bonus stars add up to about 11 a day. Keep, or lower so real prizes don't come faster?
