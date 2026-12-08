# ACE plan: Parent website (Learning Garage for Parents)

PROJECT: family-edtech · lane: learning-garage / parents · owner: Joe · v1.0, 2026-12-06
Address: https://learn.leadthewaylogistics.info/parents/ (after Joe's DNS step; until then https://joebonilla53.github.io/learning-garage/parents/)
Rules applied: ACE Operating Rule, SDLC R11/R14, UI QA/QC gate (Gates 0-2), child-safety overlay, family-edtech profile.

## 1. Goal
A professional parent website where a parent or guardian signs in, sets up each child, chooses what and how the child learns, and sees honest, mastery-based progress with clear next steps, on any phone, tablet or computer.

## 2. Competitor research (Dec 2026) and how we beat it
| App | Best parent features | Gaps parents complain about | What we do better |
|---|---|---|---|
| Khan Academy Kids | Free; parent section; teacher assignments | Parents report the linked dashboard shows little or no progress for the Kids app | A full mastery dashboard per skill, free |
| ABCmouse | Multiple child profiles; learning path with current unit and next up; skill assessments (premium) | Assessments are paid; profiles ask for birthdate | Skill check-ups and next steps included; no birthdate, only an age band |
| HOMER | Placement check, personalized path that revisits weak skills | Little parent reporting; subscription | Recommendations explain why, and offline activities target the weak skill |
| Lingokids | Progress report: activities done, most-practised skills and subjects; screen-time limit | Measures time spent, not what the child can do; report empty until 5 activities | Mastery measured as "remembered over days", not minutes; trend and accuracy shown |
| Duolingo ABC | Fun path, nickname only, minimal data | No parent progress view; child can't skip ahead | Parents set focus areas and starting point; full view of every skill |
Sources: help.lingokids.com (Progress reports), support.abcmouse.com (Progress Tracking for Parents), commonsensemedia.org (Duolingo ABC review), Khan Academy community forum (Kids progress), HOMER parent review.

Our extras that none of them combine: per-child theme picker not tied to gender (cars, fairies, space, animals, dinos, ocean), learning goals with target dates, session length and quiet hours, printable weekly report, offline activity ideas tied to the child's weakest skill, data export and one-click delete, and it works without an account on the family tablet.

## 3. Information architecture (UI gate, Gate 0)
No long scrolls: every page is split into tabs. Mobile first, 3 taps or fewer to anything.
- **Sign in** · Create account · Forgot password · Set new password (from the email link)
- **Family** (home): one card per child with streak, minutes this week, top skill and next step; Add child
- **Child** → tabs: Overview · Skills · Trends · Next steps · Offline play · Settings
  - Overview: this week at a glance (minutes vs goal, days played, skills mastered, accuracy), one headline recommendation
  - Skills: mastery by skill, grouped Literacy / Math with filter; tap a skill for detail
  - Trends: minutes per day (last 14 or 30 days), accuracy over time, mastered skills over time
  - Next steps: ranked recommendations with the reason and a button to make it a focus area
  - Offline play: activity ideas for the weakest skills, printable
  - Settings: name or nickname, avatar, theme, age band, session length, days per week goal, focus areas, goals, quiet hours, delete child
- **Account**: Google email, sign out, export my data, delete account, privacy
- **Privacy** page: what we store and what we never store
- **Weekly report**: print-friendly page per child

Gate 0 score: Nielsen heuristics PASS (status, plain words, undo for deletes, consistency), WCAG 2.2 AA PASS planned (axe run in tests), page length PASS (tabs), nav depth PASS (≤3), no placeholder text PASS, readable type ≥16px PASS. Lighthouse: UNVERIFIED unless run.

## 4. Modes
| Mode | When | Data source |
|---|---|---|
| Cloud | `shared/config.js` has the Firebase web config, parent signed in with Google | Google Firebase: Auth + Cloud Firestore (sync across devices) |
| This device | No cloud set up yet, opened on the family tablet | The kid app's progress saved on that device |
| Demo | "See a demo" button | Sample child, nothing saved anywhere |

## 5. Shared data model (agreed with the app thread)
Backend: Google Firebase (free Spark plan). Firebase Auth with Sign in with Google, Cloud Firestore for data. Client: `shared/cloud.js` (loads the Firebase JS SDK from Google's CDN only when configured). Security rules: `firebase/firestore.rules`. Setup: `docs/FIREBASE-SETUP.md`. (Until 2026-12-07 this was a Supabase design that was never switched on; it is in git history.)
Firestore layout: `parents/{uid}` { prefs }, `parents/{uid}/children/{childId}`, and under each child `skill_progress/{skillId}` and `daily_activity/{YYYY-MM-DD}`. The fields below are the same as before.
- `children`: id, display_name (optional first name or nickname, ≤24 chars), avatar emoji, theme (cars, fairies, space, animals, dinos, ocean), age_band (toddler, prek, k, grade1, grade2), settings map, progress map (full app state, written by the app), created_at
- `settings` keys: session_minutes (5/10/15/20), daily_goal_days (1-7), focus_areas [skill or strand ids], goals [{skill_id, target:'mastered', by}], quiet_hours {start, end} or null, audio_hints bool
- `skill_progress`: child_id + skill_id, attempts, correct, mastery 0..1 ("mastered, remembered over days"), level
- `daily_activity`: child_id + day, minutes, stars, sessions, skills {skill_id: {attempts, correct}}
- Skill ids and labels: `shared/skills.js` (owned by the app thread)
- Never stored: birthdate, photos, voice, location, child email, free text typed by a child. Limit 8 children per account.

## 6. Requirements
Tests: `tests/cloud.mjs` (Firebase client), `tests/parents.mjs` (+ `tests/parents-site.mjs`), run by `npm test` and on every PR. Firebase is faked by `tests/fake-firebase.mjs`.
| REQ | Requirement | Owner | Test | Status |
|---|---|---|---|---|
| PS-01 | Shared backend with security rules; a parent can only reach their own documents | Claude | cloud.mjs "rules:" checks; firebase/firestore.rules | Built |
| PS-02 | Zero-dependency cloud client: sign up/in/out, reset password, children CRUD, progress push with offline queue | Claude | parents.mjs "cloud:" checks | Built |
| PS-03 | Parent Sign in with Google (creates the account on first use), parent/guardian confirmation, friendly errors | Claude | parents-site "auth" checks | Built |
| PS-04 | Multiple child profiles: add, edit, delete (with confirm) | Claude | parents-site "children" | Built |
| PS-05 | Theme per child from seven themes (incl. Street racers + Tune Shop), not tied to gender; avatar emoji | Claude | parents-site "theme" | Built |
| PS-06 | Learning settings: session length, days per week, focus areas, goals with dates, quiet hours | Claude | parents-site "settings saved" | Built |
| PS-07 | Dashboard: mastery by skill, accuracy, minutes vs goal, streak | Claude | parents-site "dashboard" | Built |
| PS-08 | Trends: minutes per day and accuracy over 14/30 days, with table view | Claude | parents-site "trends" | Built |
| PS-09 | Recommendations with reasons, one tap to make a focus area | Claude | parents-site "next steps" | Built |
| PS-10 | Offline activity ideas tied to the weakest skills, printable | Claude | parents-site "offline play" | Built |
| PS-11 | Weekly report, print-friendly | Claude | parents-site "report" | Built |
| PS-12 | Works without cloud: This-device mode and Demo mode | Claude | parents-site "device/demo" | Built |
| PS-13 | Privacy: privacy page, export my data, delete account, minimal child data | Claude | parents-site "privacy" | Built |
| PS-14 | UI gate: axe 0 serious/critical, 44px targets, 16px text, no page over ~3 screens at 390px | Claude | parents-site "ui gate" | Built |
| PS-15 | Custom domain learn.leadthewaylogistics.info | Joe | DNS + Pages setting (docs/CUSTOM-DOMAIN.md) | Waiting on Joe |
| PS-16 | Firebase project created, Google sign-in on, domains authorized, rules published, config in shared/config.js | Joe | docs/FIREBASE-SETUP.md | Waiting on Joe |
| FAM-01 | Owner invites another parent by Google email (Account → Family sharing); one pending invite per email | Claude | cloud.mjs "family:", parents-site FAM-01 | Built |
| FAM-02 | Invited parent signs in with Google and sees and updates the same children and progress | Claude | cloud.mjs "family:", parents-site FAM-02 | Built |
| FAM-03 | Owner removes a parent; a parent stops sharing; a second parent deleting their account keeps the family's data | Claude | cloud.mjs "family:", parents-site FAM-03 | Built |

## 7. UI gate results (Gate 1, automated in tests/parents-site.mjs)
| Check | Result |
|---|---|
| axe-core WCAG 2.2 AA, 0 serious/critical, 17 screens at 390 and 1440 | PASS |
| Touch targets ≥ 44px | PASS |
| Body text ≥ 16px | PASS |
| Mobile page length ≤ ~2,600px at 390 (skills in collapsible strands, settings split in 3 sections) | PASS (tallest 2,181px) |
| Nav depth ≤ 3 taps | PASS (Family → child → tab) |
| No placeholder text, no broken links | PASS (all copy real; demo labelled as demo) |
| Lighthouse | UNVERIFIED (not run in this session) |
| Cross-family review (Gate 2) | UNVERIFIED: Codex/ChatGPT lanes not run here; Claude review only |

## 8. Advisory (non-blocking, owner Claude)
- On a shared tablet the kids' app and parent site share one sign-in (same site). The parent site's This-device mode has a grown-up check; cloud mode relies on the child not knowing /parents/. A parent PIN is the next step if needed.
- Native Android/iPad apps can't use Google sign-in yet (needs a native Firebase Auth plugin); they link to the parent website. Next step if Joe wants sync from the store apps.
- Google Analytics is not added: children's app and the privacy page promise no tracking (COPPA). Decide deliberately, parent site only.
- Dark mode not built yet.
