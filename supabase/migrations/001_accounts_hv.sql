-- NowHanzi v79 – accounts (email + username + password) and a fresh `hv` table.
-- Run in Supabase → SQL editor. It DELETES the old `hv` table and its rows.

-- 1. Remove the old score table ----------------------------------------------
drop table if exists public.hv cascade;

-- 2. Profiles: one unique username per account ---------------------------------
-- Username: 3–20 characters, no "@" (so login can tell it from an email),
-- no space at the start or end; unique without caring about upper/lower case.
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  username text not null check (username ~ '^[^@\s][^@]{1,18}[^@\s]$'),
  username_key text generated always as (lower(username)) stored unique,
  created_at timestamptz default now()
);
alter table public.profiles enable row level security;
drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select using (true);   -- usernames are public

-- create the profile automatically when an account is created
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, username)
  values (new.id, coalesce(nullif(trim(new.raw_user_meta_data ->> 'username'), ''), split_part(new.email, '@', 1)));
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- is a username still free? (sign-up form checks before creating the account)
create or replace function public.username_available(p_username text)
returns boolean language sql stable security definer set search_path = public as $$
  select not exists (select 1 from public.profiles where username_key = lower(trim(p_username)));
$$;

-- 3. Login with email OR username ----------------------------------------------
-- Returns the email only when the password is right, so emails are never
-- revealed. At most 10 wrong tries per username in 15 minutes.
create table if not exists public.login_attempts (ident text, at timestamptz default now());
alter table public.login_attempts enable row level security;   -- no policies: server only

create or replace function public.login_email(p_ident text, p_password text)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare v_key text := lower(trim(coalesce(p_ident, ''))); v_email text; v_hash text;
begin
  if position('@' in v_key) > 0 then return v_key; end if;          -- already an email
  if (select count(*) from public.login_attempts
      where ident = v_key and at > now() - interval '15 minutes') >= 10 then
    raise exception 'too_many_attempts';
  end if;
  select u.email, u.encrypted_password into v_email, v_hash
  from public.profiles p join auth.users u on u.id = p.id
  where p.username_key = v_key;
  if v_hash is not null and extensions.crypt(p_password, v_hash) = v_hash then
    delete from public.login_attempts where ident = v_key;
    return v_email;
  end if;
  insert into public.login_attempts (ident) values (v_key);
  return null;
end $$;

grant execute on function public.username_available(text) to anon, authenticated;
grant execute on function public.login_email(text, text) to anon, authenticated;

-- 4. Fresh score table: one row per account (spec §18.6) ------------------------
create table public.hv (
  id uuid primary key default auth.uid() references auth.users on delete cascade,
  hsk_level int default 1,
  week text,
  week_points int default 0,
  total_points int default 0,
  nickname text,
  color text,
  last_seen bigint,
  group_code text default '',
  group_name text default '',
  is_group_owner int default 0,
  kicked_members jsonb default '[]'::jsonb,
  joined_at bigint default 0,
  group_is_public int default 0,
  vip boolean default false,          -- has Thẻ học viên
  ab jsonb default '{}'::jsonb,       -- weekly arcade records {g1:{wk,s},…}
  lw jsonb,                           -- last week {wk, wp}
  updated_at timestamptz default now(),
  constraint hv_points_range check (total_points between 0 and 1000000 and week_points between 0 and total_points)
);
create index hv_week_idx on public.hv (week);

-- the shown name is always the account's username (no name spoofing)
create or replace function public.hv_set_name()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.nickname := (select username from public.profiles where id = new.id);
  new.updated_at := now();
  return new;
end $$;
create trigger hv_name before insert or update on public.hv
  for each row execute function public.hv_set_name();

alter table public.hv enable row level security;
create policy hv_select on public.hv for select using (true);
create policy hv_insert on public.hv for insert with check (id = auth.uid());
create policy hv_update on public.hv for update using (id = auth.uid()) with check (id = auth.uid());
-- no delete policy → rows can't be deleted from the browser
