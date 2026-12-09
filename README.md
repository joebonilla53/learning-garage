# Learning Garage

An audio-first learning app for young kids, with a check-in screen for parents. It starts with early learning (ages 4–6) and is planned to grow into older age groups (see [docs/ROADMAP.md](docs/ROADMAP.md)).

Everything is spoken, so a pre-reader can play without help, and the visuals are car-themed. The child's first name is entered by a parent on the device and never stored in this repo.

## What's in the app

One page, `index.html`, with a guided daily session, four kid activities and one grown-up screen:

| Activity | What the child does | How it moves forward |
|---|---|---|
| 🚦 Today's Drive | One guided 10-minute session: 5 words, 3 counting, 3 letters, then a finish line | Uses each activity's current level |
| 📖 Words | Hears a sight word, taps the matching written word | 40 Dolch pre-primer words, 10 per week; a word is mastered after 3 right in a row |
| 🏁 Word Race | 10-word check on the current week, no retries | 8 of 10 unlocks the next week |
| 🔢 Counting | Taps each object to count it out loud, then picks the number | Levels: to 5, 10, 15, 20; levels up at 8 of the last 10 right |
| 🔤 Letters | Sees and hears a keyword (🍎 apple), picks its first letter | Levels: A–E, F–M, N–T, U–Z; levels up at 8 of the last 10 right |
| Grown-ups: check-in | Behind a simple math question | Child's name (device only), progress per activity, words that need practice, last 7 days, offline activity ideas |

Stars are shared across all activities. Progress is saved on the device (browser storage). No accounts, no ads, nothing sent anywhere. After the first visit it works offline.

## Parent website

`parents/` is a separate website for parents at `/parents/`: sign in, add each child, pick a theme (cars, fairies, space, animals, dinosaurs, ocean), set session length, focus areas and goals, and see mastery by skill, trends, ranked next steps, offline play ideas and a printable weekly report. It works three ways: with a parent account (Sign in with Google on Google Firebase, syncs across devices; setup: [docs/FIREBASE-SETUP.md](docs/FIREBASE-SETUP.md)), on the family tablet without an account (reads the kids' app progress on that device, behind a grown-up check), or as a demo. Setup and design: [docs/PARENT-SITE-PLAN.md](docs/PARENT-SITE-PLAN.md). Backend schema: `supabase/schema.sql`; shared client: `shared/cloud.js`; keys go in `shared/config.js`.

**Feedback and bug tickets.** A "Feedback" button on the parent site and adult study (and inside the kids' Grown-ups dashboard) files a numbered ticket (`BUG-…` / `FB-…`), emails it to the developer, and puts it on the developer-only ticket desk at `/desk/` (Kanban board, triage, target dates, hand-off to GitHub issues). Setup: [docs/FEEDBACK-TICKETS.md](docs/FEEDBACK-TICKETS.md).

## Run it

Open `index.html` in any browser. No build or server needed. Deep links: `index.html#drive`, `#words`, `#count`, `#letters`, `#test`.

Automated checks: `npm install && npx playwright install chromium && npm test` (also run on every pull request).

Live on GitHub Pages: https://joebonilla53.github.io/learning-garage/

On a Fire tablet: open the link in Silk, then menu → Add to Home screen. `counting-letters.html` still works for old shortcuts and forwards to the counting game.

## Docs

- [docs/ACE-PLAN.md](docs/ACE-PLAN.md): ACE plan, requirement IDs and tests, the Joe gate checklist
- [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md): goals, non-goals, success criteria
- [docs/FUNCTIONAL-SPEC.md](docs/FUNCTIONAL-SPEC.md): screens, rules, data model
- [docs/BUILD.md](docs/BUILD.md): editing, deploying, testing checklist
- [docs/COMBINED-LESSON-PLAN.md](docs/COMBINED-LESSON-PLAN.md): the 4-week plan the levels follow
- [docs/ROADMAP.md](docs/ROADMAP.md): next steps and later age groups

## History

Started as two separate Grok-built pages (a sight-words app and a "Buddy" counting/letters game). In December 2026 they were merged into this single app with one progress store and a parent check-in.

## ACE tag
Project: family-edtech. Lane: learning-garage (formerly sight-words-lucito). Owner: Joe. Status: live on GitHub Pages; tablet check pending (see docs/ACE-PLAN.md).

## Tablet apps (Android, Fire, iPad)

- Android/Fire app: download `learning-garage.apk` from the latest release on the tablet. CI builds it on every push to main.
- iPad: Safari → Share → Add to Home Screen, or build the iPad app from `ios/` in Xcode.
- Details, store steps and what needs a developer account: [docs/TABLET-APPS.md](docs/TABLET-APPS.md).
