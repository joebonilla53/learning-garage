// Learning Garage cloud settings. Loaded by the kid app (/) and the parent site (/parents/).
// Leave both blank and everything still works on this device only (no accounts, no sync).
// To turn on parent accounts and sync, paste the two values from Supabase:
//   Supabase dashboard -> Project Settings -> API -> "Project URL" and the "anon public" key.
// The anon key is designed to be public: row-level security in supabase/schema.sql is what protects the data.
// Never paste the "service_role" key here.
window.LG_CONFIG = {
  supabaseUrl: '',
  supabaseAnonKey: ''
};
