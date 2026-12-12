# Going live with Supabase (5 minutes)

1. Create a free project at https://supabase.com.
2. **SQL Editor**: paste `schema.sql`, click **Run**; then paste `seed.sql`, click **Run**.
3. **Project Settings → API**: copy the **Project URL** and the **anon public** key.
4. Paste them into `js/config.js` (`SUPABASE_URL`, `SUPABASE_ANON_KEY`).
5. Reload: the "Demo mode" banner disappears and everyone shares the same debates.

Moderator code: `HIWAR-MOD-2026` (change it at the end of `schema.sql`).
Test both roles: normal window = member, private window = moderator.

Security: the anon key is public by design. The public role cannot touch tables; it can only read
views and call checked functions (identity secret, length, insults filter, rate limits, auto-hide
after 3 reports). Tested on PostgreSQL 16.
