# Tablet apps: Android, Fire and iPad

> Phones (iPhone, Android phones) and the Google Play / App Store steps are in [STORE-RELEASE.md](STORE-RELEASE.md). J-T4 and J-T5 below are superseded by its P and A steps.

Lane: learning-garage · tablet packaging · owner: Joe (decisions), Claude (build) · v1.0, 2026-12-06

One codebase, three ways onto a tablet:

| Way | Devices | Ready? | How |
|---|---|---|---|
| Web app on the home screen | Fire (Silk), Android (Chrome), iPad (Safari) | Yes, as soon as this merges | Open the live link, then Add to Home screen |
| Android app (APK) | Fire, Galaxy Tab, any Android tablet | Yes, built by CI on every push to main | Download `learning-garage.apk` from Releases on the tablet |
| iPad app | iPad | Project builds in CI; installing needs Apple signing | Xcode, or TestFlight with an Apple Developer account |
| Google Play / App Store listing | Everyone | Needs your developer accounts | See Joe gate below |

The native apps are a Capacitor wrapper around the same web files (`scripts/build-web.mjs` copies the kid app into `www/`). Progress stays on the device, the same as the web app. Cloud sync, once it lands, works the same inside the apps.

## Requirements

| REQ | Requirement | Owner | Test | Status |
|---|---|---|---|---|
| TAB-01 | Installs with a proper icon on Android (192/512 PNG + maskable) and iPad (apple-touch-icon), full screen, offline | Claude | `tests/tablet.mjs` TAB-01 | Done |
| TAB-02 | Kid screens fit iPad (768x1024, 820x1180), Fire HD 10 and Galaxy Tab in portrait; home fits a landscape tablet | Claude | TAB-02 | Done |
| TAB-03 | Inside the Android/iPad app, speech uses the tablet's text-to-speech engine (the Android WebView has no Web Speech); Android Back goes home, never closes mid-game | Claude | TAB-03 (simulated bridge) | Done |
| TAB-04 | The app bundle holds only the kid app: no parents/, docs/, firebase/, tooling | Claude | TAB-04 | Done |
| TAB-05 | Android APK and Play AAB build on every PR; each main push publishes an APK release that installs over the old one (progress kept) | Claude | `.github/workflows/android.yml` | Done |
| TAB-06 | iPad project compiles on every PR | Claude | `.github/workflows/ios.yml` | Done |
| TAB-07 | Speech works in iPad Safari (unlocked on the first tap) | Claude | Manual on iPad (J-T2) | Built, waiting on device check |
| TAB-08 | Screen locked to portrait in the apps (Android 16 may ignore this on big screens, so landscape still fits) | Claude | TAB-02 landscape | Done |

## Joe gate: only these need you

- [ ] **J-T1 Fire tablet, Android app (5 min).** On the Fire, open Silk and go to
  `https://github.com/joebonilla53/learning-garage/releases/latest/download/learning-garage.apk`.
  When Fire asks, allow Silk to install unknown apps (Settings → Security & Privacy → Apps from Unknown Sources → Silk). Open the downloaded file and tap Install.
  Open Learning Garage, tap Grown-ups, enter his first name, and play one Today's Drive. Check you hear the voice.
  Note: the app keeps its own progress, separate from the Silk home-screen version, until cloud sync is on.
- [ ] **J-T2 iPad, fastest (2 min).** On the iPad, open the live link in Safari → Share → Add to Home Screen. Open it from the home screen, tap any game, and check you hear the voice.
- [ ] **J-T3 Pick the app ID (before any store upload, permanent after).** Current: `info.leadthewaylogistics.learninggarage`. Say if you want a different one.
- [ ] **J-T4 Google Play (optional).** Create a Play Console developer account (one-time fee). New personal accounts must run a closed test with at least 12 testers for 14 days before going public; internal testing (up to 100 people, no review wait) works right away for family devices. Kids apps also need a privacy policy URL, the Families policy questions, and the Data safety form (answer: no data collected, unless cloud sync is on). Then create an upload key and add four repo secrets: `ANDROID_UPLOAD_KEYSTORE_BASE64`, `ANDROID_UPLOAD_KEYSTORE_PASSWORD`, `ANDROID_UPLOAD_KEY_ALIAS`, `ANDROID_UPLOAD_KEY_PASSWORD`. CI then signs `learning-garage-play.aab` for upload.
- [ ] **J-T5 iPad native app / App Store (optional).** Needs an Apple Developer Program membership (yearly fee) and a Mac with Xcode, or a cloud Mac build with signing secrets. Quick personal install without the fee: open `ios/App/App.xcodeproj` in Xcode on a Mac, sign with your Apple ID, run on the iPad (free provisioning expires after 7 days). For TestFlight/App Store, give me the team ID and I'll add a signed CI build.

## How it works

- `npm run build:web` copies the kid app (root html/js/css/manifest, `css/`, `js/`, `shared/`, `icons/`, `assets/`, `audio/`, `img/`) into `www/`. Add new kid-app folders to `DIRS` in `scripts/build-web.mjs`; TAB-04 fails if `index.html` loads a file the bundle is missing.
- `npx cap sync` copies `www/` into `android/` and `ios/` (those copies are git-ignored).
- `native-bridge.js` loads first in `index.html`. In the apps it replaces `speechSynthesis` with the `@capacitor-community/text-to-speech` plugin and maps Android Back to the active screen's `.home-btn`. On the web it only unlocks speech on the first tap.
- Icons and splash screens come from `resources/` via `npx @capacitor/assets generate --assetPath resources` (needs Node 24, like the Capacitor CLI).
- Android signing: the tablet APK uses `android/sideload.keystore`, which is public on purpose (like Android's debug key). It only keeps updates installable over the old app. Play uploads use your private upload key from secrets, and Google Play App Signing holds the final key.

## Build locally

Needs Node 24+, JDK 21 and the Android SDK (Android Studio).

```
npm install
npm run android:apk        # android/app/build/outputs/apk/debug/app-debug.apk
npx cap open ios           # on a Mac with Xcode
```

## Advisory

- Fire OS voices differ from Silk's; if the app voice sounds worse, install or pick a voice in Fire Settings → Accessibility → Text-to-Speech.
- The Android and web versions keep separate progress on the same tablet until cloud sync lands.
