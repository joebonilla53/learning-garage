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
  }
};
