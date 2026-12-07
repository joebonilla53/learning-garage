// Learning Garage cloud settings (Google Firebase). Loaded by the kid app (/) and the parent site (/parents/).
// Leave the values blank and everything still works on this device only (no accounts, no sync).
// To turn on parent accounts (Sign in with Google) and sync, follow docs/FIREBASE-SETUP.md:
//   Firebase console -> Project settings -> General -> Your apps -> the web app -> "SDK setup and configuration" -> Config.
//   Copy the values from that firebaseConfig object into the matching lines below.
// These values are designed to be public: the security rules in firebase/firestore.rules are what protect the data.
// Never paste a service account key (a JSON file with "private_key") here.
window.LG_CONFIG = {
  firebase: {
    apiKey: '',
    authDomain: '',
    projectId: '',
    storageBucket: '',
    messagingSenderId: '',
    appId: ''
  }
};
