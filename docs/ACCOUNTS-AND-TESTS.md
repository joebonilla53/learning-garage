# Accounts, the parent PIN and honest tests

How a parent proves they are a parent, how a learner gets in, and how School keeps a test result worth trusting.
Code: `shared/gate.js`, `school/focus.js`, `school/home.js`, `school/check.js`, `learn/app.js`, `parents/app.js`. Tests: `tests/accounts.mjs`, `tests/voice.mjs`.

## Requirements

| Id | Requirement | How |
|---|---|---|
| ACC-01 | Parent areas open with a PIN of 4 to 6 numbers, not a sum. Easy PINs (1234, 1111) are refused | `LGGate` |
| ACC-02 | The PIN is never stored. Only a salted PBKDF2-SHA-256 hash (600,000 rounds) stays on the device | `localStorage.lgParentLock` |
| ACC-03 | 5 wrong tries pause it for 30 seconds, doubling up to 15 minutes | `tryPin`, `waitLeft` |
| ACC-04 | Setting the first PIN asks for a birth year. It is checked and not saved | `create` |
| ACC-05 | A signed-in family dashboard still asks for the PIN when one is set | `lockedPage()` |
| ACC-06 | Forgotten PIN: confirm with the same parent Google account. A learner's account or another parent's is refused | `LGCloud.confirmParent` |
| ACC-07 | Tests from 3rd grade up start with rules the learner agrees to | `LGFocus.rules` |
| ACC-08 | During a test, menus are hidden and copy, right-click and drag are blocked | `LGFocus.start` |
| ACC-09 | Leaving the page covers the question. After 2 seconds or more, a question not yet answered is swapped. Reloading swaps it too (skills check) | `guard`, `question` |
| ACC-10 | Each result shows times left, seconds away and answers too fast to have read the question. Results that stand out say "Worth a retake" | `trust`, `flagged` |
| ACC-11 | The parent report gives up to three questions the learner got right, to talk through | `talk` |
| ACC-12 | A parent can confirm a result. It is saved in the child's settings, which only a parent account can write | `settings.confirmed` |
| ACC-13 | One front door for every age. A first visit to the web address asks who is learning and sends them to the right place. It lists learners already on the device | `start/` |

## Who signs in, and how

| Who | Way in |
|---|---|
| Parent | Google sign-in, plus the PIN on each shared device |
| Learner under 13 | A profile the parent makes. No email, no password |
| Learner 13 or older | The same profile, and their own Google sign-in if a parent links it |

## What this cannot do

- **No website can see a phone on the desk.** The rules, the short talk and a parent watching are the real answer to that. Wording never says anyone cheated, only what happened.
- The PIN keeps children out of settings. Someone with browser developer tools can get past any lock that lives in a web page. Cloud data is protected by the Firestore rules, not the PIN.
- Questions and answers are downloaded with the page, so a determined teen could find them. Scoring on a server would close this and needs a paid Firebase plan.
- The PIN is per device. Google may confirm the account without asking for its password again if the browser is already signed in to it.
- A camera, screen recording or a lockdown browser is deliberately not used: too much to collect about a child for a family learning app.
- Pre-K to 2nd grade tests are not protected. Those children take them with a grown-up beside them.
