# Functional Spec — Lucito Learning

Single page (`index.html`). Each screen has a 🏠 button and the shared star count.

## Screens
1. **Home**: big buttons for Words, Counting, Letters, Word Race; small "Grown-ups: check-in" link.
2. **Words**: the word is spoken (🔊 replays it). Four word cards; the child taps the one he heard. Right: star, cheer, next word. Wrong: the voice says which word he tapped and repeats the target. Targets come from the current week's unmastered words; distractors come from weeks 1 to the current week (at least weeks 1–2).
3. **Word Race (test)**: the 10 words of the current week in random order, one tap each. 8 of 10 passes, unlocks the next week, and gives 5 bonus stars. Passing week 4 marks all words complete.
4. **Counting**: a group of objects appears; the child taps each one and hears the running count. Then four number choices near the right answer. Wrong answer resets the count so he counts again. Ranges per level: 1–5, 3–10, 8–15, 13–20.
5. **Letters**: a keyword picture is shown and spoken ("apple. Which letter does apple start with?"). Four letter choices from the levels reached so far. Same-sound letters (C, K, Q) never appear together. X uses an ending sound (fox).
6. **Grown-up gate**: a simple addition question; wrong answer returns home.
7. **Parent check-in**: for each activity, current level, accuracy, and progress toward the next level; sight-word grid (gray not started, yellow practicing, green mastered); up to 5 words needing practice; last Word Race result; table of the last 7 play days; offline activity suggestion matching the current level; two-tap reset.

## Learning rules
- Word mastered: 3 correct in a row (a miss resets the streak).
- Counting and letters level up: 8 of the last 10 first-try answers right. Retries after a miss don't count toward the level.

## Data model (localStorage key `lucitoLearning`)
```
{ version: 2, stars,
  words: [{ word, week, attempts, correct, streak, mastered }],
  wordWeek: 1-4, wordsComplete, tests: [{ date, week, correct, total, pass }],
  count:   { level: 1-4, attempts, correct, recent: [0|1 …last 10] },
  letters: { level: 1-4, attempts, correct, recent: [...] },
  days: { 'YYYY-MM-DD': { words|count|letters|test: { attempts, correct } } } }
```
On first load, progress from the earlier apps (`sightWordsLucito`, `buddyStars`) is carried over.

## Audio
Web Speech API, en-US, rate 0.85, pitch 1.1, prefers a female en-US voice. If speech is not available, the written prompts still show.

## Accessibility
Tap targets at least 120px for answers, high contrast, no small text in kid screens.
