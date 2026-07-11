-- Watchflow schema: personal watch planner with RLS
-- Each authenticated user only accesses their own rows.

create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  timezone text not null default 'America/Sao_Paulo',
  theme text not null default 'dark' check (theme in ('light', 'dark', 'system')),
  show_episode_titles boolean not null default false,
  include_estimates boolean not null default false,
  short_episode_threshold_minutes integer not null default 45,
  start_date date not null default '2026-07-10',
  rest_weekdays integer[] not null default '{6}',
  onboarded boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.shows (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  slug text not null,
  title text not null,
  sort_order integer not null,
  target_date date,
  primary key (user_id, id)
);

create table if not exists public.seasons (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  show_id text not null,
  season_number integer not null,
  status text not null check (status in ('confirmed', 'estimated', 'unknown')),
  primary key (user_id, id)
);

create table if not exists public.episodes (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  show_id text not null,
  season_id text not null,
  season_number integer not null,
  episode_number integer not null,
  title text,
  runtime_minutes integer not null,
  release_date date,
  status text not null check (status in ('confirmed', 'estimated', 'unknown')),
  primary key (user_id, id)
);

create table if not exists public.plan_windows (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  starts_at date not null,
  ends_at date,
  allowed_weekdays integer[] not null,
  long_episode_daily_target numeric not null,
  short_episode_daily_target numeric not null,
  weekly_target numeric,
  priority integer not null default 1,
  primary key (user_id, id)
);

create table if not exists public.watch_logs (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  episode_id text not null,
  watched_at date not null,
  completion_percent numeric not null check (completion_percent >= 0 and completion_percent <= 100),
  minutes_watched integer not null default 0,
  source text not null check (source in ('tap', 'manual', 'import')),
  notes text,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.app_snapshots (
  user_id uuid primary key references auth.users (id) on delete cascade,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

create index if not exists watch_logs_user_watched_at_idx on public.watch_logs (user_id, watched_at);
create index if not exists episodes_user_show_idx on public.episodes (user_id, show_id, season_number, episode_number);

alter table public.profiles enable row level security;
alter table public.shows enable row level security;
alter table public.seasons enable row level security;
alter table public.episodes enable row level security;
alter table public.plan_windows enable row level security;
alter table public.watch_logs enable row level security;
alter table public.app_snapshots enable row level security;

create policy "profiles_own" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

create policy "shows_own" on public.shows
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "seasons_own" on public.seasons
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "episodes_own" on public.episodes
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "plan_windows_own" on public.plan_windows
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "watch_logs_own" on public.watch_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "snapshots_own" on public.app_snapshots
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id)
  values (new.id)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
