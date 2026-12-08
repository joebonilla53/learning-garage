# Phone apps and store release: Google Play and the App Store

Lane: learning-garage · store release · owner: Joe (accounts, decisions), Claude (build) · v1.0, 2026-12-08

Learning Garage ships as one Capacitor app (see `docs/TABLET-APPS.md` for how the wrapper works) on
Android phones and tablets, Fire tablets, iPhone and iPad. This page covers what it takes to get it into
Google Play and the App Store, what is already built, and the steps only Joe can do.

**No Mac is needed.** The iPhone app is built and signed in the cloud (GitHub's Mac runners) once the Apple
secrets below are in the repo. Everything Joe does here works from a Windows PC and a browser.

## What is built

| REQ | Requirement | Owner | Test | Status |
|---|---|---|---|---|
| PHN-01 | Kid screens fit phones in portrait (iPhone SE 375x667 up to Pixel 8 412x915); the ten-game Numbers menu may scroll | Claude | `tests/tablet.mjs` TAB-02 PHN-01 | Done |
| NAT-01 | Sign in with Google works inside the apps: the phone's own Google account chooser gives an ID token, Firebase signs in with it (no web pop-up, which can't run in an app). Sign out and delete-account work the same. | Claude | `tests/cloud.mjs` NAT-01 (simulated) | Android: needs P2. iPhone: needs A4 |
| APL-01 | Sign in with Apple on iPhone (system sheet, one-time hashed nonce) and on the web (Firebase pop-up); off until `appleSignIn: true`. APL-02: deleting an Apple account in the app revokes Apple access. | Claude | `tests/cloud.mjs` APL, `tests/parents-site.mjs`, `tests/tablet.mjs` | Built, needs A5 |
| STO-01 | Store images made from the real app: Play phone, 7in and 10in tablet screenshots, 512px icon, 1024x500 feature graphic; App Store 6.9in iPhone and 13in iPad screenshots | Claude | `npm run store:assets` (writes `store/`, git-ignored) | Done |
| STO-02 | Each main push sends the signed AAB to the Play internal testing track | Claude | `.github/workflows/android.yml` | Runs after P3 + P6 |
| STO-03 | Each main push builds the signed iPhone/iPad app and uploads it to TestFlight | Claude | `.github/workflows/ios-testflight.yml` (skips with a note until A3) | Runs after A1-A3 |
| STO-04 | Listing copy, privacy answers and content-rating answers ready to paste | Claude | This page | Done, Joe reviews |

Native sign-in uses `@capgo/capacitor-social-login` (Google and Apple; Facebook and Twitter are switched off in
`capacitor.config.json`, which also keeps the advertising-ID permission out of the Android app). The OAuth client
IDs live in `shared/config.js` (`googleWebClientId`, `googleIosClientId`); `scripts/native-config.mjs` adds the
iPhone sign-in URL scheme to `Info.plist` after `npx cap sync`.

## Joe gate: Google Play (Android phones and tablets)

- [ ] **P1 Play Console account (one-time US$25).** https://play.google.com/console/signup with bonillajoe@gmail.com.
  Personal accounts need ID verification and, before going public, a **closed test with at least 12 testers for
  14 days in a row**. Internal testing (up to 100 people, no review wait) works right away. An organization account
  (Lead the Way Logistics, needs a D-U-N-S number) skips the 12-tester rule and shows the company as the developer.
- [ ] **P2 Google sign-in in the Android app (5 min).** Google Cloud Console → project `core-period-476615-t1` →
  APIs & Services → Credentials → Create credentials → OAuth client ID → **Android**.
  Package name `info.leadthewaylogistics.learninggarage`, SHA-1
  `AA:E4:1D:C0:13:E5:4A:11:A3:D8:F3:97:72:A0:A5:6C:A7:99:83:8E` (the GitHub APK's key).
  After P5, make a second Android client with the **App signing key** SHA-1 from Play Console → Test and release →
  App integrity → App signing, so the Play version can sign in too. Changes can take a few hours to start working.
  If the OAuth consent screen is still in Testing, add your Google account under Audience → Test users.
- [ ] **P3 Upload key (once, keep it safe).** On any PC with Java (Android Studio includes it):
  `keytool -genkeypair -v -keystore upload.keystore -alias upload -keyalg RSA -keysize 2048 -validity 10000`
  Then in GitHub → repo Settings → Secrets and variables → Actions, add `ANDROID_UPLOAD_KEYSTORE_BASE64`
  (PowerShell: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("upload.keystore"))`),
  `ANDROID_UPLOAD_KEYSTORE_PASSWORD`, `ANDROID_UPLOAD_KEY_ALIAS` (`upload`), `ANDROID_UPLOAD_KEY_PASSWORD`.
  Never paste the keystore or passwords in chat.
- [ ] **P4 Create the app in Play Console.** Name "Learning Garage", app, free. Fill the store listing with the copy
  below and the images from `store/play/`. App content: privacy policy
  `https://learn.leadthewaylogistics.info/parents/#/privacy`; Ads: no; Target audience: ages 5 and under + 6-8
  (this puts the app under the Families policy); Data safety and content rating: answers below.
- [ ] **P5 First upload by hand.** Google requires the first AAB to go up in the browser. After P3, the next main
  build's artifact `learning-garage-android` holds `learning-garage-play.aab`. Play Console → Test and release →
  Testing → Internal testing → Create release → upload it, accept Play App Signing, add testers (your family's
  Google accounts), roll out. Testers get a Play Store link.
- [ ] **P6 Automatic uploads (optional).** Google Cloud → IAM → Service accounts → create one, add a JSON key.
  Play Console → Users and permissions → invite that service account's email with release permissions for this app.
  Add the JSON as repo secret `PLAY_SERVICE_ACCOUNT_JSON`. From then on each main push lands as a **draft** internal
  release; set repo variable `PLAY_RELEASE_STATUS` to `completed` to roll it out to testers automatically.
- [ ] **P7 Go public.** Closed test with 12+ testers for 14 days (personal account), then Apply for production.

## Joe gate: App Store (iPhone and iPad)

- [ ] **A1 Apple Developer Program (US$99/year).** https://developer.apple.com/programs/enroll/ with an Apple ID that
  has two-factor auth. Individual is fastest (your name shows as the seller). Organization shows Lead the Way
  Logistics but needs a D-U-N-S number and takes longer.
- [ ] **A2 App record.** App Store Connect → Apps → + New App: iOS, name "Learning Garage", bundle ID
  `info.leadthewaylogistics.learninggarage` (register it first under Certificates, IDs & Profiles → Identifiers if
  it isn't offered), SKU `learning-garage`.
- [ ] **A3 API key for cloud builds.** App Store Connect → Users and Access → Integrations → App Store Connect API →
  Team Keys → generate with **Admin** access (needed so the build can create its own signing certificate).
  Download the `.p8` (only offered once). Add repo secrets: `APPLE_TEAM_ID` (Membership details page),
  `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8_BASE64`
  (PowerShell: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("AuthKey_XXXX.p8"))`).
  Then run the **ios-testflight** workflow (Actions tab → ios-testflight → Run workflow).
- [ ] **A4 Google sign-in on iPhone.** Firebase console → Project settings → Add app → iOS, bundle ID as above.
  That creates an iOS OAuth client. Copy its client ID (`…apps.googleusercontent.com`, in the downloaded
  `GoogleService-Info.plist` as `CLIENT_ID`) and send it to Claude, or paste it into `googleIosClientId` in
  `shared/config.js`. Until then the iPhone app says "sign in on the parent website for now".
- [ ] **A5 Sign in with Apple (Joe chose this on 2026-12-08; built, switched off).** App Store guideline 4.8 asks for a
  private sign-in option next to Google. The iPhone app, the parent website and the web app all have an Apple button
  that appears once `appleSignIn: true` is set in `shared/config.js`. The Android app keeps Google only. To switch it on
  (after A1, about 15 minutes, all at https://developer.apple.com/account/resources):
  1. Identifiers → the App ID `info.leadthewaylogistics.learninggarage` → tick **Sign in with Apple** → Save.
  2. Identifiers → + → **Services IDs** → description "Learning Garage web", identifier
     `info.leadthewaylogistics.learninggarage.web` → tick Sign in with Apple → Configure: primary App ID as above;
     domains `core-period-476615-t1.firebaseapp.com` and `learn.leadthewaylogistics.info`; return URL
     `https://core-period-476615-t1.firebaseapp.com/__/auth/handler` → Save.
  3. Keys → + → name "Learning Garage Apple sign-in" → tick Sign in with Apple → Configure (primary App ID) →
     download the `.p8` (only offered once) and note its Key ID.
  4. Firebase console → Authentication → Sign-in method → Add new provider → **Apple** → Enable. Services ID from
     step 2; under OAuth code flow: your Apple Team ID, the Key ID and the contents of the `.p8`. Save.
  5. Tell Claude "Apple is set up" (Claude flips `appleSignIn` to true), or change it yourself in `shared/config.js`.
  An Apple account is separate from a Google account, even for the same person. A parent who signs in with Apple on
  the iPhone uses Apple on the parent website too. To share children between both, use Account → Family sharing on the parent
  website. Deleting an Apple-signed account in the iPhone app also revokes the app's Apple access, as Apple
  requires.
- [ ] **A6 Listing.** Category Education, age rating 4+. Recommended: do **not** opt into the Kids Category for v1:
  its rules forbid third-party SDKs that send data (Google Sign-In counts) and require a parental gate on every link
  out. Privacy policy URL as in P4. App Privacy answers: same as the Play data safety answers below. Images from
  `store/ios/`.
- [ ] **A7 TestFlight.** Install TestFlight on the iPhone, add yourself under TestFlight → Internal Testing. Each main
  push after A3 appears there in about 10-30 minutes. Then Submit for Review from App Store Connect.

## Listing copy (paste, then edit to taste)

- **Name:** Learning Garage
- **Play short description (80):** Letters, sounds, words and numbers for ages 3-6. No ads. Grown-up check-ins.
- **Sign-in line for the listing:** Optional free parent account (Sign in with Google or Apple).
- **App Store subtitle (30):** Joyful learning, built to last
- **App Store keywords (100):** preschool,kindergarten,phonics,abc,letters,sight words,counting,numbers,toddler,learn to read
- **Full description:**

  Learning Garage turns early learning into a road trip. Short, audio-first games teach letter names and sounds,
  rhyming, sight words, counting, adding and shapes, built on kindergarten standards for ages 3 to 6.

  • Today's Drive picks a few minutes of the right practice for your child, every day.
  • Every question is read aloud, so pre-readers can play on their own.
  • Stars, prizes and a garage to fill keep kids coming back. Nothing is ever for sale.
  • Grown-ups get a check-in screen behind a parental gate: what your child knows, what's next, time spent.
  • Optional free parent account (Sign in with Google or Apple) syncs progress between devices and the parent website.
  • No ads. No in-app purchases. Data is never sold.

## Privacy answers (Play data safety and App Store privacy)

- Without a parent account: no data leaves the device. Data collected: none.
- With a parent account (optional, parents only, behind the grown-up gate):
  - Collected: email address and name (account management), the child's first name or nickname and learning
    progress (app functionality). Linked to the parent's account. Not used for tracking. Not shared with third parties.
  - Encrypted in transit: yes. Deletion: yes, in the app (Grown-ups → Settings → Delete my account) and on the parent
    website.
- No ads, no advertising ID, no analytics SDK, no location, no contacts, no photos.

## Content rating (IARC questionnaire)

Category: Reference, News or Educational. Answer **No** to violence, fear, sexuality, language, controlled
substances, gambling, and user-to-user communication. Shares user location: No. Digital purchases: No.
Expected result: Everyone / PEGI 3 / 4+.

## Build locally

```
npm run cap:sync          # web files + native projects + sign-in settings
npm run store:assets      # store/play and store/ios images (needs Playwright's Chromium)
```
