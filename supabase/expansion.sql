-- MH Launchpad expansion: stats, reports, advisor sign-off, leaderboard opt-in,
-- review reminders and a daily AI cap.
-- Run ONCE in the Supabase dashboard: SQL Editor -> New query -> paste -> Run. Safe to re-run.
-- The app keeps working before you run this: each feature just stays quiet until its table exists.

-- ------------------------------------------------------------- owner stats
create table if not exists public.site_events (
  id          bigint generated always as identity primary key,
  business_id uuid not null references public.businesses(id) on delete cascade,
  kind        text not null check (kind in ('view', 'share_kit', 'copy_message')),
  created_at  timestamptz not null default now()
);
create index if not exists site_events_business_idx on public.site_events (business_id, created_at desc);
alter table public.site_events enable row level security; -- server-only: no policies

-- Counts per day and kind for the last 30 days (one small result instead of thousands of rows).
create or replace function public.site_stats_30d(p_business_id uuid)
returns table (day date, kind text, n bigint)
language sql stable security definer set search_path = public as $$
  select (created_at at time zone 'utc')::date as day, kind, count(*) as n
  from public.site_events
  where business_id = p_business_id and created_at > now() - interval '30 days'
  group by 1, 2
  order by 1;
$$;
revoke all on function public.site_stats_30d(uuid) from public, anon, authenticated;
grant execute on function public.site_stats_30d(uuid) to service_role;

-- ----------------------------------------------------------------- reports
create table if not exists public.reports (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  reason      text not null,
  details     text not null default '',
  contact     text not null default '',          -- optional: how the reporter can be reached
  status      text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  created_at  timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by text
);
create index if not exists reports_status_idx on public.reports (status, created_at desc);
alter table public.reports enable row level security; -- server-only

-- --------------------------------------------------------- advisor sign-off
-- Emails allowed to confirm service hours at /advisor. Organizers are allowed too.
create table if not exists public.advisors (
  email text primary key
);
alter table public.advisors enable row level security;
-- Add an advisor:  insert into public.advisors (email) values ('teacher@example.com') on conflict do nothing;

alter table public.service_certificates add column if not exists confirmed_at    timestamptz;
alter table public.service_certificates add column if not exists confirmed_by    text;
alter table public.service_certificates add column if not exists confirmed_hours numeric;

-- ---------------------------------------------------------------- leaderboard
-- Students are NOT listed unless they turn this on themselves.
alter table public.ambassadors add column if not exists show_on_leaderboard boolean not null default false;

-- ------------------------------------------------------- review reminders
alter table public.businesses add column if not exists last_reviewed_at timestamptz not null default now();
alter table public.businesses add column if not exists reminder_sent_at timestamptz;

-- -------------------------------------------------------- daily AI usage cap
create table if not exists public.usage_daily (
  day   date not null,
  kind  text not null,
  count integer not null default 0,
  primary key (day, kind)
);
alter table public.usage_daily enable row level security; -- server-only

-- Adds one use and says whether we are still under the cap.
create or replace function public.bump_usage(p_kind text, p_cap integer)
returns boolean
language plpgsql security definer set search_path = public as $$
declare c integer;
begin
  insert into public.usage_daily (day, kind, count) values (current_date, p_kind, 1)
  on conflict (day, kind) do update set count = public.usage_daily.count + 1
  returning count into c;
  return c <= p_cap;
end $$;
revoke all on function public.bump_usage(text, integer) from public, anon, authenticated;
grant execute on function public.bump_usage(text, integer) to service_role;
