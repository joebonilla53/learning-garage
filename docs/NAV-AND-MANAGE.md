# Navigation and managing children

Why: a parent made the same child twice and could not find where to delete the extra profile, and moving between pages
needed too many steps. This page records the patterns we followed and the checks that keep them working.

## What similar apps do
- **ABCmouse**: Parent Section → Settings → pick the child → Edit → **Delete Profile** at the bottom, then a Yes confirm.
  Deleting is permanent and erases that child's progress. ([help article](https://support.abcmouse.com/hc/en-us/articles/360047531274-Deleting-a-Child-Profile-in-ABCmouse-Classic))
- **Khan Academy**: the parent opens "Your children", picks a child, then View settings to edit or delete that child.
  ([help article](https://support.khanacademy.org/hc/en-us/articles/204795250))
- **Google, Designing apps for kids**: navigation always visible, icons with words (pre-readers), familiar Home and Back,
  large touch targets, and settings behind a grown-up check.
  ([guide](https://developers.google.com/building-for-kids/designing-engaging-apps))

## What Learning Garage does now
| REQ | Where | What | Test |
|---|---|---|---|
| NAV-03 | Parent website | Breadcrumb (Family › child › tab) on every child page | tests/parents-site.mjs |
| NAV-04 | Kids' app | Bottom menu: Home, Play, Prizes (or Shop), Players, Grown-ups; 64px+ buttons; hidden during a game and in Grown-ups | tests/smoke.mjs |
| NAV-05 | Kids' app | Grown-ups dashboard has a labeled "Kids' home" button | tests/smoke.mjs |
| MGMT-01 | Parent website | "Manage children" in the main menu and on the Family page | tests/parents-site.mjs |
| MGMT-02 | Parent website | Manage children lists every child with View, Edit, Reset, Delete, plus added date, last played and minutes to tell profiles apart | tests/parents-site.mjs |
| MGMT-03 | Parent website | Child Settings always shows Reset and Delete (no longer hidden under the Sessions sub-tab) | tests/parents-site.mjs |
| MGMT-04 | Website + Firebase | Reset clears progress on every device, keeps name, theme and settings; confirm first | tests/cloud.mjs, tests/parents-site.mjs |
| MGMT-05 | Website | Same-name profiles are flagged on Family and Manage children | tests/parents-site.mjs |
| MGMT-06 | Kids' app | Grown-ups → Children tab: Play as, Rename, Reset, Remove (even the child playing now), Add; confirm in place; Players screen links to it | tests/smoke.mjs |
| MGMT-07 | Kids' app | After a reset, syncing never brings old progress back (newer reset wins in merge) | tests/smoke.mjs |

## How reset syncs
The website writes `settings.progress_reset_at` (a time) and empties `progress` and the progress sub-collections.
Settings are written only by grown-ups, so a tablet still holding old progress sees the newer reset time on its next
sync and starts that child over once. No Firestore rule change is needed.

A child deleted on the website keeps playing on a tablet that had it linked; the tablet just stops syncing it.

## Parent console: theme and rewards (REQ PC-01..07, Dec 2026)

- **Theme tab** on each child (also the **Change theme** button in the child header): one tap saves `theme` plus `settings.theme_at` on the child's account doc. Lists every everyday theme; Bible-story themes when the edition has them or a grown-up opted in.
- **Rewards tab**: stars, next prize and stars to go, prizes earned (mark **handed over**), coming up, driver badge, theme prizes collected, Tune Shop cash. Worked out from `child.progress` with `js/model.js` (now loaded by the parent site), so the numbers match the kids' app. Family cards show stars and prizes waiting.
- **Change the prizes** saves `settings.rewards_plan` + `settings.rewards_plan_at`; **handed over** saves `settings.rewards_given['<at>'] = time`. No Firestore rules change (settings is free-form).
- Kids' app: `LGModel.applyAccountChoices(profile, child)` applies grown-up choices newer than the copy has seen (`themeAt`, `rewardsPlanAt`); a handed-over mark only counts for a prize earned before it (safe across resets). Runs on link, on start, when the app comes back to the front and every 2 minutes on the home or players screen, never mid-game. A theme the child picks on the tablet is written to the account doc too.
- The parent site never writes `progress` back (the kids' app owns it).
- Checks: PC-01..07 in tests/cloud.mjs; rewards and theme tabs are in the parents-site UI gate.

## Parent console upgrades from competitor research (REQ PC-08..10, Dec 2026)

What other early-learning apps give parents, checked 2026-12-09, and what we took:

| App | Parent side | Taken here |
|---|---|---|
| Epic | Week-by-week reading log, download as CSV/PDF, progress emails | **Activity tab**: each day's minutes, stars, skills tried/right, prizes; CSV download (PC-10) |
| ABCmouse | Parent Center: progress per level and unit, edit child, adjust levels, app settings (music, prompts) | **App settings from the website**: voice speed, sound effects (PC-09). Skills, levels and focus areas already existed |
| HOMER | One dashboard for several children, strengths and growth areas, weekly skill suggestions, goals | Already had: family page, Skills, Next steps, goals |
| Khan Academy Kids | Parent section in the app; parents ask for a real progress dashboard | We already show more than this |
| Duolingo ABC | No parent dashboard; criticised for no choice of starting point | Focus areas and goals already let parents steer |
| READY4K (Stanford) | 3 short, concrete texts a week (fact, activity, extension) | Offline play + Next steps; any future messages keep max 3/week, quiet hours, no streak or guilt alerts |

Something none of them do, for the children: **Send a cheer** (PC-08). A grown-up picks or writes a short cheer (80 letters max) and who it's from; the kids' app shows it full screen and reads it aloud once, on the home screen only, never mid-game or in quiet hours; the website shows "seen ✓". Stored in the child's `settings.cheers` (last 10); the app tracks `cheerSeen`.

Sources: support.getepic.com (reading log, progress emails), support.abcmouse.com (Parent Center, progress tracking), todaytesting.com HOMER review, commonsensemedia.org Duolingo ABC review, Khan Academy help community, ed.stanford.edu READY4K study.

Not built (needs a decision): emailed weekly summaries (needs a Firebase Cloud Function and an email sender), parents giving bonus stars (would blur "stars come from learning").
