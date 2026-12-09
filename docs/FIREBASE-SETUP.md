# Firebase setup (parent accounts with Sign in with Google)

Learning Garage keeps parent accounts and synced progress on **Google Firebase**, using your Google account.
Until these steps are done the app keeps working on each device on its own (no accounts, no sync).
Everything here fits in Firebase's free Spark plan; no credit card is needed.

About 15 minutes. Do the steps in order.

## 1. Sign in to Firebase
Go to <https://console.firebase.google.com> and sign in with **bonillajoe@gmail.com**.

## 2. Create the project
1. Click **Create a project** (or **Add project**).
2. Name it **learning-garage**. Firebase may add a few letters to the project ID; that's fine.
3. When asked about **Google Analytics**, turn it **off** for now (see "Analytics" below), then **Create project**.

## 3. Add a web app and copy its config
1. On the project home page click the **Web** icon (`</>`).
2. Nickname: **Learning Garage web**. Leave "Firebase Hosting" unchecked. Click **Register app**.
3. Firebase shows a `firebaseConfig` object. Copy its six values into `shared/config.js` in the repo, in the matching lines:
   ```js
   window.LG_CONFIG = {
     firebase: {
       apiKey: 'AIza…',
       authDomain: 'learning-garage-xxxx.firebaseapp.com',
       projectId: 'learning-garage-xxxx',
       storageBucket: 'learning-garage-xxxx.firebasestorage.app',
       messagingSenderId: '123…',
       appId: '1:123…:web:…'
     }
   };
   ```
   You can edit the file on github.com (pencil icon) and commit to `main`, or paste the object to Claude and it will open the PR.
   These values are meant to be public; the security rules in step 6 are what protect the data.
   Never paste a **service account** key (a JSON file with `private_key`).
   You can find the config again later under **Project settings → General → Your apps**.

## 4. Turn on Sign in with Google
1. Left menu: **Build → Authentication → Get started**.
2. **Sign-in method** tab → **Google** → **Enable**.
3. Pick **bonillajoe@gmail.com** as the project support email → **Save**.

## 5. Allow the app's web addresses
**Authentication → Settings → Authorized domains → Add domain**, and add both:
- `learn.leadthewaylogistics.info`
- `joebonilla53.github.io`

(`localhost` and the `firebaseapp.com` address are already there.)

## 6. Create the database and its security rules
1. Left menu: **Build → Firestore Database → Create database**.
2. Location: pick a US location (for example `nam5 (United States)`). This can't be changed later.
3. Choose **Start in production mode** → **Create**.
4. Open the **Rules** tab, replace everything with the contents of [`firebase/firestore.rules`](../firebase/firestore.rules), and click **Publish**.

**When the rules change** (for example family sharing, December 2026), paste the new `firebase/firestore.rules` into the Rules tab and **Publish** again, before or right after the change goes live.

## 7. Check it works
1. Open <https://learn.leadthewaylogistics.info/parents/> (after the config change is live, about a minute after it lands on `main`).
2. The welcome card should say **Sign in with Google**. Tick the parent/guardian box and sign in.
3. Add a child. In Firebase, **Firestore Database → Data** should show `parents → (your id) → children → (the child)`.
4. On the tablet, open the kids' app → grown-ups → Settings → **Parent account → Sign in with Google**, then **Link** the child.

If sign-in says the web address is not allowed, step 5 is missing a domain. If it says Google sign-in is not turned on, redo step 4.

## 8. Restrict the web API key (recommended)
GitHub may flag the `apiKey` in `shared/config.js`. A Firebase web API key is meant to be public, but restricting it stops anyone reusing it elsewhere:
1. Open <https://console.cloud.google.com/apis/credentials> for the project and click the **Browser key (auto created by Firebase)**.
2. **Application restrictions → Websites**, add `https://learn.leadthewaylogistics.info/*`, `https://joebonilla53.github.io/*` and `https://<project-id>.firebaseapp.com/*`.
3. **API restrictions → Restrict key**: keep the APIs Firebase already listed (Identity Toolkit, Token Service, Cloud Firestore, Firebase Installations). **Save**.
4. In GitHub, close the secret-scanning alert as "used in tests"/"false positive" once restricted.

## Notes
- **Family sharing**: Account → Family sharing → enter the other parent's Google email → Invite. When they sign in on the parent website with that Google account, they see and manage the same children. The owner can remove them; they can stop sharing. Stored as `invites/{email}` (pending) and `members` on the family document.
- **Data layout**: `parents/{uid}` (family preferences, members, pending invites), `parents/{uid}/children/{childId}` (profile, settings, app state),
  and under each child `skill_progress/{skillId}` and `daily_activity/{YYYY-MM-DD}`. Only the signed-in parent can reach their own documents.
- **Deleting an account** (Parent site → Account) removes every child, all progress and the Google sign-in for this app. Google may ask you to pick your account again first.
- **Android/iPad apps**: the native apps can't use Google sign-in yet (it needs a native Firebase plugin); they show a link to the parent website instead. The web version on the tablet (Add to Home screen) signs in normally.
- **Analytics**: not added. Learning Garage is used by young children, and the privacy page promises no tracking. Google Analytics on a children's app brings COPPA obligations, so it should be a deliberate decision (and parent-site only) rather than a default.
- **SDK**: the Firebase JS SDK (v13.4.0) loads from Google's CDN (`www.gstatic.com`) only when a config is present and a parent has signed in. To update, change `SDK_VERSION` in `shared/cloud.js`.
- **Tests**: `npm test` runs `tests/cloud.mjs` against a fake Firebase SDK (`tests/fake-firebase.mjs`); no real project is touched.
