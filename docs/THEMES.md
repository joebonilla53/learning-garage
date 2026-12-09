# Themes and Story time

Every child gets a theme, picked by a grown-up (kids' app: Grown-ups → Settings → Theme; parent website: child →
Settings → Profile & theme). A theme changes pictures, colors, words, the things counted in number games, prizes and
the wash corner name. It never changes skills, progress or rewards. Themes live in `js/model.js` (`THEMES`), the parent
website's list in `parents/data.js`, wash names in `js/fun.js`.

## Everyday themes (all editions)

| id | Name | Why |
|---|---|---|
| cars | Race cars | default |
| street | Street racers | real-style sports cars + Tune Shop |
| fairies | Princess castle | crowns, ponies, flowers (id kept; was a fairy/unicorn theme) |
| space, animals, dinos, ocean | | original set |
| farm | Farm friends | top toddler topic (animal sounds) |
| builders | Construction crew | diggers, cranes, tools |
| bakery | Sweet bakery | cupcakes, cookies, baking |
| sports | Sports stars | balls, medals, big game |
| heroes | Super helpers | everyday helpers + hero power (original, no franchise characters) |
| pirates | Treasure island | maps, parrots, treasure (explorers, no skull flags) |
| bugs | Bug garden | ladybugs, bees, flowers |

All art is emoji the device already has (Emoji 11 or older, so old Fire tablets draw them) plus our own SVG. No
characters or names from existing shows, films or brands.

## Family values rule (Joe, 2026-12-09)

No magic or anything against the family's Christian values anywhere in the kids' app: no fairies, unicorns, dragons,
mermaids, aliens or UFOs, wizards, witches, spells, ghosts, monsters, skulls, luck charms or "magic" wording.
`tests/themes.mjs` scans every theme, story and kid-facing word list for these. Prizes renamed for this rule carry
over through `RENAMED` in `js/model.js`.

## Bible-story themes (Lamplight edition, or opt-in)

| id | Name | Story |
|---|---|---|
| ark | Noah's Ark | build the ark, animals two by two, rain, the dove's leaf, paint the rainbow |
| shepherd | David & his sheep | count sheep, find the lost lamb, play the harp, the brave shepherd, David becomes king |
| creation | Creation days | the seven days: tap light on, clouds, grow seeds, light stars, fish and birds, animals, rest |
| jonah | Jonah & the big fish | sail away, the storm, the big fish, Jonah prays, walk to Nineveh |

Rules:

- **Who sees them.** Offered when the edition has `bibleStories: true` (Lamplight). Other editions hide them unless a
  grown-up turns on "Bible-story themes and Story time" (kids' app settings, Edition card; parent website, Account →
  Edition). Saved on the device (`lgBibleStories`) and in the family's account prefs (`bible_stories`). A child whose
  current theme is a Bible one keeps it even if the family turns the option off; it just isn't offered to others.
- **Story time** (`js/stories.js`, home button "Story time"): shows for Bible-story themes and for any child when the
  family has Bible stories on. Each story is 5 to 7 read-aloud pages with one thing to do per page: tap to count, tap
  to make something happen, or pick an answer (a gentle comprehension check; a wrong pick fades and the prompt
  repeats). Ends with "The end" and where grown-ups can read the full story.
- **Free play.** No stars, no score, no timer, closed in quiet hours (same as the wash corner).
- **Scripture.** Stories are retold in our own simple words and quote no Bible text, so they use none of the NKJV
  gratis allowance (500 verses, verse ledger capped at 400). Each story names where to find it (for example
  "Genesis 6 to 9"). If a later version quotes verses, use WEB (public domain) or log NKJV verses in the ledger.
- **Gentle telling.** Ages 3 to 7: no scary or violent pictures (the lion is shooed away; Goliath is left for later).

## Checks

`tests/themes.mjs` (in `npm test`): every theme complete, no too-new emoji, parent site lists every theme, each new
theme plays a counting game, Bible themes hidden in Classic until opted in and shown in Lamplight, every story plays to
the end by tapping, counting is spoken, no stars from stories, quiet hours, phone fit.

## Adding a theme

1. Add an entry to `THEMES` in `js/model.js` (copy one; `bible: true, story: '<id>'` for a Bible one).
2. Add it to `parents/data.js` `THEMES` (with `bible: true` if so) and a wash name in `js/fun.js` `WASH`.
3. For a Bible theme, add its story to `js/stories.js` and to `ORDER`.
4. Run `npm test`.
