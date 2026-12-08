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
