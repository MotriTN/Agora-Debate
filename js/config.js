/*
 * How it works: Supabase connection settings. Paste the project URL and the
 * "anon public" key (Supabase -> Project Settings -> API). This key is meant to be
 * public: the database only allows reading views and calling the planned functions
 * (see supabase/schema.sql). Leave empty for demo mode, where everything works
 * with local data.
 */
export const SUPABASE_URL = '';
export const SUPABASE_ANON_KEY = '';

/** Seconds between two checks for new arguments on an open debate. */
export const POLL_SECONDS = 15;
