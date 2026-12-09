# Usage metrics and the developer dashboard

Learning Garage counts how it is used so the developer can see users, play time, retention and what is popular,
without collecting anything personal about children or parents.

## Where to see the numbers

Open **https://learn.leadthewaylogistics.info/dev/** and sign in with the developer Google account
(the uid in `isDeveloper()` in `firebase/firestore.rules`). Anyone else who signs in gets "Not allowed".
The page is not linked from the site and is marked `noindex`.

What it shows, for the last 7 / 30 / 90 days or 12 months:

| Section | What it tells you |
| --- | --- |
| Users, new users, active today, average daily active, weekly and monthly active, stickiness (DAU ÷ MAU) | Size and growth |
| Sessions, average session, total active time, time per user per day | Engagement and play time |
| Daily active users and new users chart, active time per day chart | Trends |
| Retention (day 1, within a week, day 7, day 30) and weekly cohorts | Whether people come back |
| Where it's used (kids' app, parent site, adult study), platforms (web, home-screen app, Android, iPhone/iPad), devices | Where to invest |
| Where users came from, new users by source, share and link activity | Marketing: which links and shares bring users |
| Kids: learning modules (questions and first-try right), what they start (and finish), themes, screens, edition | Product: which games work, which are too hard |
| Adult courses: opens, questions, share right, practice exams, passes | Course popularity and difficulty |
| Parent site pages, sign-ins | Funnel |

**Download CSV** gives every raw beat in the range (for Google Sheets or Looker Studio).
**Stop counting this browser** keeps your own testing out of the numbers.

## How it is collected (`shared/metrics.js`)

- Loaded by the kids' app, the parent site and adult study. Every minute of use, and when the page is hidden or closed,
  it sends one small "beat" straight to this app's own Firestore (collection `usage/`) through the Firestore REST API.
  No Firebase SDK, no cookies, no third party.
- A beat holds: a random install number made by the app (not a device id), a session number, the area, platform,
  device size (phone / tablet / desktop), the local day, the install's first day, seconds of real use (tab visible and
  touched in the last 5 minutes), the first-touch source, whether someone is signed in (yes/no), the kids' theme and
  edition, and counts of events.
- Never sent: names, emails, account or child ids, answers, progress, free text, location, advertising ids.
  Event names are reduced to `a-z 0-9 : / . _ -`, and ids are dropped from page paths.
- Offline beats wait on the device (up to 300) and go out when the connection is back.
- Off when: a parent turns it off (parent site → Account → Anonymous usage stats, per device), the browser sends Global
  Privacy Control or Do Not Track, on localhost (so automated checks never send), with no Firebase config, or with
  `metrics: false` in `shared/config.js`.

Children's privacy: COPPA allows a persistent identifier without parental consent only for "support for the internal
operations" of the service (such as measuring and improving it), never for ads, profiling or contacting anyone. That is
the only use here: data stays in our own database, only the developer can read it, nothing is shared or sold. The
privacy page on the parent site explains it to parents. Do not add Google Analytics, ad SDKs or anything that sends
these counts to a third party to the kids' app without a legal review first.

## Counting something new

```js
LGMetrics.track('share:copy');      // one count, shows on the dashboard under "Share and link activity"
LGMetrics.track('skill:letters', 3); // several
```

Prefixes the dashboard already understands: `view:`, `screen:`, `play:`, `finish:`, `skill:`, `right:`, `study:`, `q:`,
`qok:`, `exam:`, `pass:`, `ref:`, `share:`, `signin:`. Share links should add `?ref=<source>` (for example
`?ref=share-copy`, `?ref=share-whatsapp`); the first `ref` a visitor arrives with becomes their source.

## Security rules

`firebase/firestore.rules` → `match /usage/{beatId}`: anyone may **create** a beat that has only the known fields,
sizes and a server timestamp; nobody can update one; only `isDeveloper()` can read or delete. After changing the rules,
paste the file into Firebase console → Firestore Database → Rules and **Publish**. Until the new rules are published,
beats are refused and dropped, and the dashboard says "Not allowed".

To give someone else dashboard access, add their Firebase Auth uid (Firebase console → Authentication → Users) to the
list in `isDeveloper()` and publish the rules again.

## Cost

Each active device writes about one small document per minute of use. Firestore's free tier is 20,000 writes and
50,000 reads a day; the dashboard reads one document per beat in the chosen range, so pick shorter ranges as usage
grows. When usage outgrows that, export to BigQuery (Firebase extension "Stream Firestore to BigQuery") and point Looker
Studio at it.

Checks: `tests/metrics.mjs` (in `npm test`).
