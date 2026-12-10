# Supabase setup

1. Create a Supabase project.
2. Run `schema.sql` in the SQL editor.
3. Enable Supabase Auth and create users for the shop team. The included policies allow authenticated users to operate on all rows for this single-shop deployment; anonymous access is not granted. For multiple shops, add a tenant/store key and scope each policy by the authenticated user's shop membership before importing business data.
4. Copy `.env.example` to `.env.local`, then fill in `VITE_SUPABASE_URL` and the project's public anon key. Never use the service-role key in a browser bundle.
5. Restart the Vite server. The app reads products, customers, transactions, line items, stock movements, debt payments and cashier permissions in exact-count 1,000-row ranges, so the Supabase API's per-response row cap does not silently truncate a table. Local changes are persisted in an idempotent pending-sync queue and replayed before a remote snapshot is applied. A failed sync leaves local records and queued mutations active; a successful empty remote collection is treated as authoritative rather than replaced with demo records.

The frontend contains no Supabase password login form in this demo build. Users must already have a valid Supabase Auth session or the reads/writes will be rejected by RLS and the app stays in local mode. Add a real team login/role-membership layer before production multi-device use. Owner/Cashier toggles are currently local UI permissions and do not replace server-side role authorization.
