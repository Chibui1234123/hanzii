-- Run AFTER 001 and 002.
-- NowHanzi v79 – activation codes checked on the server (spec §17.2, §23; plan 1.8–1.10)
-- Code formats are unchanged: NHK-XXXXXX-CCCC, NHW-YYMMDDXX-CCCC.
-- The secret salt lives only in the database. AFTER running this file, set it:
--   update public.app_secret set v = '<a long random string>' where k = 'code_salt';

create table if not exists public.app_secret (k text primary key, v text not null);
alter table public.app_secret enable row level security;          -- no policies → unreadable
insert into public.app_secret (k, v) values ('code_salt', encode(gen_random_bytes(24), 'hex'))
  on conflict (k) do nothing;

create table if not exists public.owners (uid uuid primary key);    -- fill by hand (owner account)
alter table public.owners enable row level security;

create table if not exists public.ent (                              -- rights per signed-in user
  uid uuid primary key, campus boolean default false, web_until timestamptz,
  code text, redeemed_at timestamptz default now());
alter table public.ent enable row level security;
drop policy if exists ent_self on public.ent;
create policy ent_self on public.ent for select using (uid = auth.uid());

create table if not exists public.used_codes (                      -- audit log of redemptions
  code text, uid uuid, at timestamptz default now());
alter table public.used_codes enable row level security;

-- FNV-1a 32-bit over salt|body → 4 chars of the 32-char alphabet (same as the app)
create or replace function public.nh_check(p_body text)
returns text language plpgsql stable security definer set search_path = public as $$
declare
  al constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  s text := (select v from public.app_secret where k = 'code_salt') || '|' || p_body;
  h bigint := 2166136261; o text := ''; i int;
begin
  for i in 1..char_length(s) loop
    h := (h # ascii(substr(s, i, 1))) & 4294967295;
    h := (h * 16777619) % 4294967296;
  end loop;
  for i in 1..4 loop o := o || substr(al, (h % 32)::int + 1, 1); h := h / 32; end loop;
  return o;
end $$;
revoke all on function public.nh_check(text) from public, anon, authenticated;

create or replace function public.is_owner()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.owners where uid = auth.uid());
$$;

create or replace function public.redeem_code(p_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare c text := upper(regexp_replace(coalesce(p_code, ''), '\s', '', 'g'));
        m text[]; v_until timestamptz;
begin
  m := regexp_match(c, '^(NHK-[A-Z2-9]{6})-([A-Z2-9]{4})$');
  if m is not null and public.nh_check(m[1]) = m[2] then
    if auth.uid() is not null then
      insert into public.ent (uid, campus, code) values (auth.uid(), true, c)
        on conflict (uid) do update set campus = true, code = c, redeemed_at = now();
    end if;
    insert into public.used_codes (code, uid) values (c, auth.uid());
    return jsonb_build_object('ok', true, 'kind', 'campus');
  end if;
  m := regexp_match(c, '^(NHW-(\d\d)(\d\d)(\d\d)[A-Z2-9]{2})-([A-Z2-9]{4})$');
  if m is not null and public.nh_check(m[1]) = m[5] then
    v_until := make_timestamptz(2000 + m[2]::int, m[3]::int, m[4]::int, 23, 59, 59, 'Asia/Ho_Chi_Minh');
    if v_until < now() then
      return jsonb_build_object('ok', false, 'err', 'expired', 'exp', v_until);
    end if;
    if auth.uid() is not null then
      insert into public.ent (uid, web_until, code) values (auth.uid(), v_until, c)
        on conflict (uid) do update set web_until = greatest(coalesce(public.ent.web_until, v_until), v_until), code = c;
    end if;
    insert into public.used_codes (code, uid) values (c, auth.uid());
    return jsonb_build_object('ok', true, 'kind', 'web', 'until', v_until);
  end if;
  return jsonb_build_object('ok', false, 'err', 'bad');
end $$;

-- Owner only: new code. Web pass always ends 30 days from today (spec §17.1).
create or replace function public.make_code(p_kind text)
returns text language plpgsql security definer set search_path = public as $$
declare al constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; b text; i int;
begin
  if not public.is_owner() then raise exception 'not owner'; end if;
  if p_kind = 'campus' then
    b := 'NHK-';
    for i in 1..6 loop b := b || substr(al, floor(random() * 32)::int + 1, 1); end loop;
  else
    b := 'NHW-' || to_char((now() at time zone 'Asia/Ho_Chi_Minh') + interval '30 days', 'YYMMDD');
    for i in 1..2 loop b := b || substr(al, floor(random() * 32)::int + 1, 1); end loop;
  end if;
  return b || '-' || public.nh_check(b);
end $$;

grant execute on function public.redeem_code(text) to anon, authenticated;
grant execute on function public.make_code(text) to authenticated;
grant execute on function public.is_owner() to anon, authenticated;
