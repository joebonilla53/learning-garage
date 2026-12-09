# Roadmap — Learning Garage

## Now: early learning (ages 4–6), consolidated Dec 2026
One app with Today's Drive, sight words, counting, letters, Word Race, a parent check-in, offline install and automatic checks.

## Next for early learning
- Recorded human audio for letter sounds and praise, instead of the device voice.
- Counting extras from the lesson plan: more/less comparison (week 2) and adding two groups (week 3).
- Spaced review for counting and letters (words already have it).
- Parent check-in: weekly summary to share, and a "practice these today" button.

## Later: grow by age band
Each age band reuses the same shell (spoken prompts, stars, levels, check-in) with its own activities.

| Band | Reading | Math | Check on learning |
|---|---|---|---|
| Toddler (2–3) | Name pictures, colors, shapes | Count to 5, bigger/smaller | Parent observation checklist |
| Early learning (4–6), current | Sight words, letter sounds | Count to 20, number recognition | Word Race, level-ups |
| Early elementary (6–8) | Blending CVC words, Dolch primer and 1st grade lists, short sentences | Add/subtract within 20, place value | Weekly quiz per skill |
| Older (8+) | Reading comprehension | Multiplication, fractions | Quizzes and progress reports |

## Open decisions
- Multiple children/profiles on one device (needed before adding a second learner).
- Whether parent check-ins should sync across devices (would need accounts, currently a non-goal).
- Repo name and visibility: see J3 in ACE-PLAN.md.

## Street racers theme and Tune Shop (Dec 2026)
- Theme id `street`: 20 drawn sports cars (js/cars.js, side-view SVG, no emoji), neon night look, the child's own car as the home mascot and road marker.
- Tune Shop replaces "My prizes" in this theme. Every star = $100 street cash (cash = stars x 100 - spent, so device and cloud copies merge cleanly). Spend on paint, wheels, wings, neon, vinyl, stance. Won prize cars can be driven.
- Cars use generic descriptive names (turbo coupe, GT racer, rotary racer...), not maker or film names, to stay clear of trademarks.
- Checks: tests/street.mjs (STREET-01..06).

## Game modules (Dec 2026)
- New areas Feelings, Wonder (science) and Music, a Puzzle pieces game, Nitro combos and daily Pit Crew jobs. Research and design: `docs/GAME-MODULES.md`.
- Next: recorded voice for stories and beats, co-play cards, drag-to-fit puzzles, a free-play beat maker, Spanish audio.
