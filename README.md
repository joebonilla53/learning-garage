# Lucito Learning

An audio-first learning app for young kids, with a check-in screen for parents. It starts with early learning (ages 4–6) and is planned to grow into older age groups (see [docs/ROADMAP.md](docs/ROADMAP.md)).

The first learner is Lucito: age 5, pre-reader, counts to about 20, loves cars. Everything is spoken, so he can play without reading, and the visuals are car-themed.

## What's in the app

One page, `index.html`, with four kid activities and one grown-up screen:

| Activity | What the child does | How it moves forward |
|---|---|---|
| 📖 Words | Hears a sight word, taps the matching written word | 40 Dolch pre-primer words, 10 per week; a word is mastered after 3 right in a row |
| 🏁 Word Race | 10-word check on the current week, no retries | 8 of 10 unlocks the next week |
| 🔢 Counting | Taps each object to count it out loud, then picks the number | Levels: to 5, 10, 15, 20; levels up at 8 of the last 10 right |
| 🔤 Letters | Sees and hears a keyword (🍎 apple), picks its first letter | Levels: A–E, F–M, N–T, U–Z; levels up at 8 of the last 10 right |
| Grown-ups: check-in | Behind a simple math question | Progress per activity, words that need practice, last 7 days, offline activity ideas |

Stars are shared across all activities. Progress is saved on the device (browser storage). No accounts, no ads, no network calls.

## Run it

Open `index.html` in any browser. No build or server needed. Deep links: `index.html#words`, `#count`, `#letters`, `#test`.

Live on GitHub Pages: https://joebonilla53.github.io/sight-words-lucito/

On a Fire tablet: open the link in Silk, then menu → Add to Home screen. `counting-letters.html` still works for old shortcuts and forwards to the counting game.

## Docs

- [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md): goals, non-goals, success criteria
- [docs/FUNCTIONAL-SPEC.md](docs/FUNCTIONAL-SPEC.md): screens, rules, data model
- [docs/BUILD.md](docs/BUILD.md): editing, deploying, testing checklist
- [docs/COMBINED-LESSON-PLAN.md](docs/COMBINED-LESSON-PLAN.md): the 4-week plan the levels follow
- [docs/ROADMAP.md](docs/ROADMAP.md): next steps and later age groups

## History

Started as two separate Grok-built pages (a sight-words app and a "Buddy" counting/letters game). In December 2026 they were merged into this single app with one progress store and a parent check-in.
