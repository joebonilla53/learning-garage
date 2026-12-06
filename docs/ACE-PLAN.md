# ACE plan: Learning Garage (family-edtech)

PROJECT: family-edtech · lane: learning-garage (was sight-words-lucito) · owner: Joe · v1.1, 2026-12-06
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
| PAR-01 | Grown-up check-in behind a math gate: levels, accuracy, words to practice, last 7 days, offline activity | Claude | smoke 7 | Done |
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
| S2 (after J2 feedback) | Fixes from the tablet check; counting "more or less" (lesson plan week 2); adding two groups (week 3) | Next |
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
