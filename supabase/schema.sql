-- Kaizen Nine database schema.
-- Run once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.

-- Every synced record (goals, habit check-ins, snapshots, weekly reviews) for every user.
create table if not exists public.user_items (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null,
  kind text not null check (kind in ('charts', 'checkins', 'snapshots', 'reviews')),
  data jsonb not null,
  updated_at timestamptz not null,
  deleted boolean not null default false,
  server_updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create index if not exists user_items_pull_idx on public.user_items (user_id, server_updated_at);

-- Devices pull changes by server time, so it must be set by the database, never the client.
-- clock_timestamp() (not now()) gives each row in a batch its own time, so paging never skips rows.
create or replace function public.touch_server_updated_at()
returns trigger language plpgsql as $$
begin
  new.server_updated_at := clock_timestamp();
  return new;
end;
$$;

drop trigger if exists user_items_touch on public.user_items;
create trigger user_items_touch
  before insert or update on public.user_items
  for each row execute function public.touch_server_updated_at();

alter table public.user_items enable row level security;

drop policy if exists "users manage their own items" on public.user_items;
create policy "users manage their own items" on public.user_items
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Read-only public copies of charts the owner chose to share.
create table if not exists public.shared_charts (
  share_id text primary key,
  owner uuid not null references auth.users (id) on delete cascade,
  chart_id text not null,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.shared_charts enable row level security;

drop policy if exists "anyone with the link can read" on public.shared_charts;
create policy "anyone with the link can read" on public.shared_charts
  for select using (true);

drop policy if exists "owners manage their shares" on public.shared_charts;
create policy "owners manage their shares" on public.shared_charts
  for all using (auth.uid() = owner) with check (auth.uid() = owner);

-- Starter templates, editable from the dashboard without shipping a new app version.
create table if not exists public.templates (
  id text primary key,
  title text not null,
  description text not null default '',
  category text not null default 'General',
  chart jsonb not null,
  sort int not null default 100
);

alter table public.templates enable row level security;

drop policy if exists "templates are public" on public.templates;
create policy "templates are public" on public.templates
  for select using (true);
