# Feedback, bug tickets and the ticket desk

People can report a problem or share an idea from anywhere in Learning Garage. Every report gets a ticket number,
lands on the developer's ticket desk (an ITSM-style queue with a Kanban board), and is emailed to
jbonilla@leadthewaylogistics.info.

## What people see

| Where | Entry point |
|---|---|
| Parent website (`/parents/`) | "Feedback" button in the bottom-right corner (no footer link, it pushed the mobile settings page past the length gate) |
| Adult study (`/learn/`) | Same corner button and footer link |
| Kids' app (`/`) | Only inside the Grown-ups dashboard (behind the grown-ups gate): "Feedback" in its top bar. Kid screens never show it. |
| Ticket desk (`/desk/`) | "File a ticket yourself" |

The form asks: what kind (Something isn't working / Idea or suggestion / Question or other feedback), a short summary,
details, where in the app (optional), and an email for a reply (optional, filled in when signed in). It adds the page,
browser, screen size, language and edition. It never collects anything about a child automatically, and asks people
not to type a child's full name.

**Ticket numbers:** `BUG-YYMMDD-XXXX` for problems, `FB-YYMMDD-XXXX` for ideas and other feedback (for example
`BUG-261209-7KQ2`). The four letters avoid look-alikes (no 0/O, 1/I/L) so they read clearly over the phone. The number
is made on the device, so it shows even offline.

**Never lost:** the report is saved to Firestore and emailed. If both fail (offline), it waits on the device and sends
itself the next time the app or site opens online.

## Ticket desk (`/desk/`)

Developer only: Google sign-in, then Firestore rules check the account (`isTicketAdmin` in `firebase/firestore.rules`).
It is not linked from any kid or parent page and is marked noindex.

- **Workflow (Kanban columns):** New → Triaged → In progress → Waiting → Resolved → Closed. Drag a card, or open it.
- **Triage fields:** priority P1–P4, type, category, assignee, dev board link, resolution note.
- **Target dates:** from when it was reported: P1 1 day, P2 3 days, P3 7 days (default for bugs), P4 30 days (default
  for ideas). Open tickets past target are flagged Late.
- **History:** every change and internal note is logged with who and when.
- **Metrics:** open, new (untriaged), past target, open bugs, open ideas, reported this week, median days to resolve
  (last 30 days), oldest open.
- **List view** with search, filters (type, where, priority) and CSV export.
- **Send to dev board:** opens a prefilled GitHub issue in this repo (title `[BUG-…] summary`, label bug or
  enhancement). The reporter's email is never put in it because the repo is public; check the text for private
  details before you submit. Paste the issue link back into the ticket.
- **Email reporter:** a mailto link with the ticket number in the subject.

### Dev Kanban (GitHub Project), same pattern as AOG Tracker

AOG Tracker's dev work already runs on a GitHub Project board (AOG Tracker, user project #4) fed by issues in
`LTW-Log-IT/armor-of-god-outreach`. Learning Garage uses the same pattern: tickets that need code become GitHub
issues, and a GitHub Project shows them as a board. Joe's one-time step: create a project (or reuse "Joe Ops - All
Projects" #10), then in the project's Workflows turn on **Auto-add to project** for `joebonilla53/learning-garage`
issues. After that, every "Send to dev board" issue appears on the board by itself.

## Setup (Joe)

1. **Publish the Firestore rules.** Firebase console → Firestore Database → Rules → paste `firebase/firestore.rules`
   from main → Publish. Until then, reports still get a number and are emailed (step 2), and they wait on the
   device for the ticket desk.
2. **Turn on the email (free, Google Apps Script).** script.google.com → New project → paste
   `scripts/apps-script/feedback-mailer.gs` → Save → Run `testSend` once (authorize; a test email should arrive at
   jbonilla@leadthewaylogistics.info) → Deploy → New deployment → Web app, Execute as **Me**, Who has access
   **Anyone** → Deploy → copy the URL ending in `/exec` into `feedbackMailerUrl` in `shared/config.js`.
   It sends from Joe's Google account (about 100 emails a day on a free Gmail account) and caps itself at 30 an hour.
3. **Open the desk:** https://joebonilla53.github.io/learning-garage/desk/ (or the custom domain) and sign in with
   the Google account whose user ID is in `isTicketAdmin`. To add someone, add their Firebase user ID there and
   publish the rules again.

Why Apps Script and not a Firebase function: Firebase's email extension and Cloud Functions need the paid Blaze
plan. Apps Script is free, stays on Google, and runs under Joe's own account. If Learning Garage moves to Blaze later,
a Firestore-triggered function can replace it without changing the app.

## Security notes

- Anyone may **create** a ticket (signed in or not), but only in the exact shape the rules allow, only as New, with
  size limits, and never over an existing number. Only admins can read, list, change or delete tickets. A signed-in
  person can read their own ticket.
- The desk shows reporter text as plain text (no HTML runs). CSV export guards against spreadsheet formulas.
- Spam: the form has a hidden honeypot field; the mailer caps emails per hour and ignores repeats of the same number.
  If spam shows up, turn on Firebase App Check for Firestore.

## Requirements and checks (`tests/feedback.mjs`, in `npm test`)

| REQ | Requirement |
|---|---|
| FT-01 | Feedback entry on parent site and adult study (corner button + footer link) |
| FT-02 | Ticket numbers BUG-/FB-YYMMDD-XXXX; bugs default P3, ideas P4 |
| FT-03 | Ticket saved to Firestore `tickets/{ref}` as New, signed in or not |
| FT-04 | Page and device context attached; no child data collected |
| FT-05 | Each ticket emailed via the mailer with the same number |
| FT-06 | Offline: number still shown, report kept on device and sent later; email fallback link |
| FT-07 | Kids' app: only behind the Grown-ups gate |
| FT-08 | Rules: public create-only, no overwrite, admin-only read/update |
| FT-09 | Desk: Google sign-in, non-admins refused, Kanban with six columns, drag to change status with history |
| FT-10 | Accessible form and board; GitHub hand-off never includes the reporter's email |
| FT-11 | Reporter text never runs as HTML on the desk |
| FT-12 | Desk metrics, target dates and Late flag, list view, search, CSV |
