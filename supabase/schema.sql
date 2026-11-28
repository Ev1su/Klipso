-- Klipso Supabase Schema

create table if not exists profiles (
  id uuid references auth.users on delete cascade primary key,
  email text,
  plan text default 'free' check (plan in ('free', 'pro')),
  created_at timestamptz default now()
);

create table if not exists render_logs (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references profiles(id) on delete cascade,
  created_at timestamptz default now(),
  template text,
  segments_count int default 1,
  plan_at_time text default 'free'
);

create table if not exists presets (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references profiles(id) on delete cascade,
  name text not null,
  settings jsonb not null,
  created_at timestamptz default now()
);

-- RLS
alter table profiles enable row level security;
alter table render_logs enable row level security;
alter table presets enable row level security;

create policy "Users own profile" on profiles for all using (auth.uid() = id);
create policy "Users own render logs" on render_logs for all using (auth.uid() = user_id);
create policy "Users own presets" on presets for all using (auth.uid() = user_id);

-- Daily render count function
create or replace function get_daily_renders(p_user_id uuid)
returns int language sql security definer as $$
  select count(*)::int from render_logs
  where user_id = p_user_id
    and created_at > now() - interval '24 hours';
$$;
