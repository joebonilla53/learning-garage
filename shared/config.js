// Learning Garage cloud settings. Loaded by the kid app (/) and the parent site (/parents/).
// Leave both blank and everything still works on this device only (no accounts, no sync).
// To turn on parent accounts and sync, paste the two values from Supabase:
//   Supabase dashboard -> Project Settings -> API Keys: the "Project URL" and the "publishable" key (sb_publishable_...);
//   older projects show an "anon public" key instead, which works the same way.
// That key is designed to be public: row-level security in supabase/schema.sql is what protects the data.
//
// IMPORTANT: Never paste real secrets here (service_role keys, private keys, unrestricted Google/Firebase API keys, etc.).
// GitHub secret scanning will flag them. Firebase/Google client keys that must stay in client code must be restricted
// in Google Cloud Console to only the APIs you need + application restrictions before committing.
window.LG_CONFIG = {
  supabaseUrl: '',
  supabaseAnonKey: ''
};
