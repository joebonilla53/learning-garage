# Build Doc — Learning Garage

## Local dev
1. Clone the repo and open `index.html` in a browser. No server or build step.
2. Curriculum lives in constants at the top of the script: `WORD_WEEKS`, `COUNT_LEVELS`, `LETTER_LEVELS`, `KEYWORDS`.
3. To start a specific activity directly: `index.html#drive`, `#words`, `#count`, `#letters`, `#test`.
4. Before every PR: `npm install`, `npx playwright install chromium`, `npm test` (15 automatic checks; the same run happens in GitHub Actions). Screenshots land in `test-results/`.
5. Bump `VERSION` in `sw.js` when `index.html` changes so tablets pick up the new copy.

## Deploy (free)
1. GitHub Settings → Pages → Branch: `main`, folder: root.
2. Live at https://joebonilla53.github.io/sight-words-lucito/ a minute or two after each merge.

## Fire tablet install
1. Open the link in Silk, menu → Add to Home screen, name it "Learning Garage".
2. Open it, tap Grown-ups, and enter the child's first name.
3. Progress is stored in the tablet's browser. Don't clear browser data.

## ACE
- Tag: family-edtech / sight-words-lucito. Plan, REQ ids and the Joe gate: [ACE-PLAN.md](ACE-PLAN.md).
- Retro lessons become automatic checks in `tests/smoke.mjs`, not notes.

## Tablet checklist (R24, parent present)
- [ ] Today's Drive runs start to finish
- [ ] Each activity speaks its prompt; 🔊 replays it
- [ ] Words: right tap gives a star, wrong tap explains and lets him retry
- [ ] Word Race: 8/10 unlocks next week; fewer does not
- [ ] Counting: tapping counts aloud; wrong answer resets the count
- [ ] Letters: no C/K/Q together; X prompt says "ends with"
- [ ] Counting and letters level up after 8 of the last 10 right
- [ ] Check-in opens only after the gate; numbers match play
- [ ] Old `counting-letters.html` link opens the counting game
- [ ] Progress survives reload; works offline after first load
- [ ] No console errors in Silk on the Fire tablet
