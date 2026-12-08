# Editions: one engine, several looks

Learning Garage ships as **editions** that share 100% of the learning engine: skills, games, mastery model,
progress, Firestore data model, sync and dashboard logic. An edition only changes:

- the brand name and tagline,
- the colors of the grown-up screens (parent website and the kid app's grown-ups dashboard),
- a few words of copy (the parent landing page, the home tagline, the "rest" message),
- optional extras the edition turns on (today: a daily verse card for grown-ups).

The child's own theme (cars, fairies, space, animals, dinos, ocean) still sets the learning screens' background in
every edition.

| Edition | id | Look |
|---|---|---|
| Classic | `neutral` | Brand guide, light: linen #F6F1E7 ground, raised #FBF8F2, chapel navy #1E2A44 ink, gold #C9A24A as a fill and #8A6420 for gold text. Default. |
| Lamplight (faith) | `faith` | Brand guide, dark: navy #141B2D ground, raised #1E2840, linen #F3ECDD text, gold #D9B565. Tagline "Growing in wisdom, one small step at a time.", optional daily verse (World English Bible, public domain) on the grown-ups dashboards. No religious icons in the learning screens. |

Both editions use the brand play colours on the kid home tiles (dusk blue, sage, clay in place of red, gold) and the
brand fonts when the device has them (Fraunces display, Lexend parent UI, Andika kid text), with system fallbacks so
nothing is downloaded. The kid app's grown-ups dashboard keeps linen cards on the navy ground in the faith edition, so
its tables and charts keep their contrast.

## How the edition is chosen

- **First setup:** the parent website's family page asks once ("Choose your edition") until a choice is saved.
- **Later:** parent website → Account → Edition, or kid app → Grown-ups → Settings → Edition.
- **Saved where:** `localStorage.lgEdition` on the device (kid app and parent site share it on the same origin),
  and, when a parent is signed in, the parent account's own metadata (`user_metadata.edition`), so every device
  the parent signs in to follows it. No table or column was added.
- **Marketing links:** any page opened with `?edition=faith` (for example `/parents/?edition=faith`) picks that
  edition on the device, so a faith-focused ad can land on the faith landing page.

## Files

- `shared/editions.js`: the registry (`EDITIONS`) and `window.LGEdition` (`id`, `current`, `set`, `apply`,
  `verseOn`, `setVerse`, `verseHtml`, `pickerHtml`, `pullFromAccount`).
- `shared/editions.css`: edition styles, every rule scoped by `html[data-edition][data-surface]`.
- `shared/cloud.js`: `getAccountPrefs` / `saveAccountPrefs` (auth metadata only).
- Hooks in markup: `data-ed-brand` (brand name), `data-ed-tagline` (tagline, hidden when empty),
  `data-ed-text="key"` (swapped for `copy[key]`, falls back to the original text).
- Tests: `tests/editions.mjs` (runs in `npm test`). Requirements ED-01..ED-08 with their tests: `docs/ACE-PLAN.md` section 10.

## Adding a new edition

1. In `shared/editions.js`, add an entry to `EDITIONS`, for example:

   ```js
   spring: {
     id: 'spring', label: 'Spring', blurb: 'Soft greens and a fresh start.',
     brand: 'Learning Garage', tagline: 'Little steps, big growth.', verse: false,
     vars: { parents: { '--navy': '#1f3d2b', '--bg': '#f4f8f1', '--primary': '#1f3d2b' }, kid: {} },
     copy: { rest: 'All done for today. See you tomorrow!' },
     welcome: null // or { title, text, features: [[emoji, bold, rest], ...] }
   }
   ```

   `vars.parents` can set any variable from `parents/app.css :root`. `vars.kid` sets `--ed-*` variables used by
   the grown-ups dashboard rules in `shared/editions.css`.
2. If you need more than variables, add rules to `shared/editions.css` scoped by
   `html[data-edition="spring"][data-surface="parents"]` (or `"kid"`). Do not restyle the child's learning screens.
3. To swap a piece of text, put `data-ed-text="mykey"` on the element and add `mykey` to the edition's `copy`.
4. Add the edition to the table above and a check to `tests/editions.mjs` (palette applied, axe contrast passes).
5. Bump `VERSION` in `sw.js` so tablets pick up the change.

Rules of thumb: keep text contrast at WCAG AA (the tests run axe), keep the kid home screen one tablet screen tall,
and never fork game, skill or progress code per edition.

## Brand note

Brand names, logos and the final palette come from the brand identity work (brand guide palette is in use in both editions; the edition name "Lamplight" and the slogan are still proposals). Verses are World English Bible (public domain) for now; moving to NKJV must go through the verse ledger and credit line in the research doc. Changing them is a one-line edit per
edition here; nothing else needs to change.
