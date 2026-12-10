// Learning Garage cloud settings (Google Firebase). Loaded by the kid app (/) and the parent site (/parents/).
// Leave the values blank and everything still works on this device only (no accounts, no sync).
// To turn on parent accounts (Sign in with Google) and sync, follow docs/FIREBASE-SETUP.md:
//   Firebase console -> Project settings -> General -> Your apps -> the web app -> "SDK setup and configuration" -> Config.
//   Copy the values from that firebaseConfig object into the matching lines below.
// These values are designed to be public: the security rules in firebase/firestore.rules are what protect the data.
//
// IMPORTANT: Never paste real secrets here (service account / private keys, client secrets, etc.).
// GitHub secret scanning will flag them. The Firebase web API key must stay in client code; restrict it in
// Google Cloud Console (APIs & Services -> Credentials) to the APIs it needs and to this app's web addresses.
window.LG_CONFIG = {
  firebase: {
    apiKey: 'AIzaSyBIqeQu545a26o4sOHFTHLanJe3ZPi0-vU',
    authDomain: 'core-period-476615-t1.firebaseapp.com',
    projectId: 'core-period-476615-t1',
    storageBucket: 'core-period-476615-t1.firebasestorage.app',
    messagingSenderId: '436564787411',
    appId: '1:436564787411:web:01979801cb5793bdcf1426'
  },
  // Sign in with Google inside the iPhone/iPad/Android apps (docs/STORE-RELEASE.md, step "Google sign-in in the apps").
  // Web client: Firebase's own "Web client (auto created by Google Service)" OAuth client. Public, like the values above.
  googleWebClientId: '436564787411-jsskljiarulvp58mfjptjmp958aft1g1.apps.googleusercontent.com',
  // iOS client: created when you add an iOS app in Firebase (or an "iOS" OAuth client in Google Cloud). Blank = the
  // iPhone app shows "sign in on the parent website for now" instead of a Google button that can't work.
  googleIosClientId: '',
  // Sign in with Apple (iPhone app + parent website). Turn on only after Firebase -> Authentication -> Sign-in method
  // -> Apple is enabled with your Apple Services ID and key (docs/STORE-RELEASE.md, A5). false = no Apple button.
  appleSignIn: false,
  // Feedback and bug reports (shared/feedback.js, docs/FEEDBACK-TICKETS.md). feedbackMailerUrl is the Google Apps Script
  // web app that emails each ticket to the developer (scripts/apps-script/feedback-mailer.gs); blank = tickets still go
  // to the ticket desk (desk/), just no email. feedbackEmail is shown only if a report can't be sent any other way.
  feedbackMailerUrl: 'https://script.google.com/macros/s/AKfycbyKsVYAVyc1F17eFJkKM1OejionnA3KEKF5XzuKqWt-ntmFn0Jq-4Lh5vX8tfRtcWDMVg/exec',
  feedbackEmail: 'jbonilla@leadthewaylogistics.info',
  // Firebase uids that see the "Developer console" link (to /dev/) in the menus. Keep in step with isDeveloper() in
  // firebase/firestore.rules: the link is only a shortcut, the rules are what keep everyone else out of the data.
  developerUids: ['7MEdyDeE8qe9BgnwBen1jVaysfQ2']
};
