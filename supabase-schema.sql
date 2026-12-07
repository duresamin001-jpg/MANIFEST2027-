-- Optional Supabase Postgres table if you prefer Supabase over built-in Netlify Blobs.
-- Keep SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY strictly in server environment variables (never in browser code).

create table if not exists public.manifest_state (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
