-- NowHanzi – roles: admin + user, single-use codes, ★ from the server, login-only reads
-- (plan NowHanzi-plan-roles-backend-2026-11-28.md, phase A: A1, A3, A4, A5).
-- Run AFTER 001–004 in Supabase → SQL editor. Safe to run twice. Deletes no data.

-- =========================================================================
-- A1. Admin role (replaces "owner"; the owner account becomes the first admin)
-- =========================================================================
create table if not exists public.admins (
  uid uuid primary key references auth.users on delete cascade,
  added_at timestamptz default now()
);
alter table public.admins enable row level security;               -- no policies: SQL editor only
revoke all on public.admins from anon, authenticated;

insert into public.admins (uid)
  select o.uid from public.owners o where exists (select 1 from auth.users u where u.id = o.uid)
  on conflict do nothing;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where uid = auth.uid());
$$;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- old app builds still call is_owner(): same answer as is_admin()
create or replace function public.is_owner()
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_admin();
$$;

-- every admin action is written here (read by admins, written only by admin functions)
create table if not exists public.admin_log (
  id bigserial primary key,
  admin uuid,
  action text not null,
  target uuid,
  detail jsonb default '{}'::jsonb,
  at timestamptz default now()
);
alter table public.admin_log enable row level security;
revoke insert, update, delete on public.admin_log from anon, authenticated;
drop policy if exists admin_log_read on public.admin_log;
create policy admin_log_read on public.admin_log for select using (public.is_admin());

create or replace function public.admin_note(p_action text, p_target uuid, p_detail jsonb)
returns void language sql security definer set search_path = public as $$
  insert into public.admin_log (admin, action, target, detail) values (auth.uid(), p_action, p_target, coalesce(p_detail, '{}'::jsonb));
$$;
revoke execute on function public.admin_note(text, uuid, jsonb) from public, anon, authenticated;

-- =========================================================================
-- A3. Each code works for ONE account (fixes "one code unlocks everyone")
-- =========================================================================
create table if not exists public.codes (
  code text primary key,
  kind text not null,                 -- 'campus' | 'web'
  made_by uuid,
  made_at timestamptz default now(),
  used_by uuid,                       -- first account that redeemed it
  used_at timestamptz
);
alter table public.codes enable row level security;
revoke all on public.codes from anon, authenticated;
grant select on public.codes to authenticated;
drop policy if exists codes_admin_read on public.codes;
create policy codes_admin_read on public.codes for select using (public.is_admin());

-- Claim a valid code for the signed-in account. Codes made before 005 are not
-- in `codes` yet: they count as taken if another account already redeemed them.
create or replace function public.claim_code(p_code text, p_kind text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  insert into public.codes (code, kind) values (p_code, p_kind) on conflict (code) do nothing;
  update public.codes set used_by = auth.uid(), used_at = now()
   where code = p_code and used_by is null
     and not exists (select 1 from public.used_codes u
                      where u.code = p_code and u.uid is not null and u.uid <> auth.uid());
  return exists (select 1 from public.codes where code = p_code and used_by = auth.uid());
end $$;
revoke execute on function public.claim_code(text, text) from public, anon, authenticated;

create or replace function public.redeem_code(p_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare c text := upper(regexp_replace(coalesce(p_code, ''), '\s', '', 'g'));
        m text[]; v_until timestamptz;
begin
  if auth.uid() is null then return jsonb_build_object('ok', false, 'err', 'login'); end if;
  m := regexp_match(c, '^(NHK-[A-Z2-9]{6})-([A-Z2-9]{4})$');
  if m is not null and public.nh_check(m[1]) = m[2] then
    if not public.claim_code(c, 'campus') then return jsonb_build_object('ok', false, 'err', 'used'); end if;
    insert into public.ent (uid, campus, code) values (auth.uid(), true, c)
      on conflict (uid) do update set campus = true, code = c, redeemed_at = now();
    insert into public.used_codes (code, uid) values (c, auth.uid());
    return jsonb_build_object('ok', true, 'kind', 'campus');
  end if;
  m := regexp_match(c, '^(NHW-(\d\d)(\d\d)(\d\d)[A-Z2-9]{2})-([A-Z2-9]{4})$');
  if m is not null and public.nh_check(m[1]) = m[5] then
    v_until := make_timestamptz(2000 + m[2]::int, m[3]::int, m[4]::int, 23, 59, 59, 'Asia/Ho_Chi_Minh');
    if v_until < now() then
      return jsonb_build_object('ok', false, 'err', 'expired', 'exp', v_until);
    end if;
    if not public.claim_code(c, 'web') then return jsonb_build_object('ok', false, 'err', 'used'); end if;
    insert into public.ent (uid, web_until, code) values (auth.uid(), v_until, c)
      on conflict (uid) do update set web_until = greatest(coalesce(public.ent.web_until, v_until), v_until), code = c;
    insert into public.used_codes (code, uid) values (c, auth.uid());
    return jsonb_build_object('ok', true, 'kind', 'web', 'until', v_until);
  end if;
  return jsonb_build_object('ok', false, 'err', 'bad');
end $$;
revoke execute on function public.redeem_code(text) from public, anon;
grant execute on function public.redeem_code(text) to authenticated;

-- Admin only: new code, recorded in `codes` and the admin log. Web pass ends 30 days from today.
create or replace function public.make_code(p_kind text)
returns text language plpgsql security definer set search_path = public as $$
declare al constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; b text; i int; c text;
begin
  if not public.is_admin() then raise exception 'not admin'; end if;
  if p_kind not in ('campus', 'web') then raise exception 'bad kind'; end if;
  loop
    if p_kind = 'campus' then
      b := 'NHK-';
      for i in 1..6 loop b := b || substr(al, floor(random() * 32)::int + 1, 1); end loop;
    else
      b := 'NHW-' || to_char((now() at time zone 'Asia/Ho_Chi_Minh') + interval '30 days', 'YYMMDD');
      for i in 1..2 loop b := b || substr(al, floor(random() * 32)::int + 1, 1); end loop;
    end if;
    c := b || '-' || public.nh_check(b);
    exit when not exists (select 1 from public.codes where code = c);
  end loop;
  insert into public.codes (code, kind, made_by) values (c, p_kind, auth.uid());
  perform public.admin_note('make_code', null, jsonb_build_object('code', c, 'kind', p_kind));
  return c;
end $$;
revoke execute on function public.make_code(text) from public, anon;
grant execute on function public.make_code(text) to authenticated;

-- =========================================================================
-- A4. The ★ (hv.vip) comes from the server card record, not from the app
-- =========================================================================
create or replace function public.hv_set_name()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.nickname := (select username from public.profiles where id = new.id);
  new.vip := exists (select 1 from public.ent e where e.uid = new.id and e.campus);
  new.updated_at := now();
  return new;
end $$;

-- card given or removed → refresh the ★ on the score row at once
create or replace function public.ent_touch_hv()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.hv set updated_at = now() where id = new.uid;
  return new;
end $$;
drop trigger if exists ent_touch_hv on public.ent;
create trigger ent_touch_hv after insert or update on public.ent
  for each row execute function public.ent_touch_hv();

update public.hv set updated_at = now();   -- fix every existing ★ now

-- =========================================================================
-- A5. Login required to read anything (sign-up check + username login stay open)
-- =========================================================================
revoke all on public.hv, public.profiles, public.ent, public.progress from anon;

drop policy if exists hv_select on public.hv;
create policy hv_select on public.hv for select to authenticated using (true);
drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select to authenticated using (true);

revoke execute on function public.school_total() from public, anon;
revoke execute on function public.week_board(text) from public, anon;
revoke execute on function public.prize_board(text) from public, anon;
revoke execute on function public.is_owner() from public, anon;
grant execute on function public.school_total() to authenticated;
grant execute on function public.week_board(text) to authenticated;
grant execute on function public.prize_board(text) to authenticated;
grant execute on function public.is_owner() to authenticated;
-- still open for logged-out visitors (sign-up / login screen):
grant execute on function public.username_available(text) to anon, authenticated;
grant execute on function public.login_email(text, text) to anon, authenticated;

-- =========================================================================
-- Report for the admin (shows in the SQL editor after running this file)
-- =========================================================================
select 'admins' as what, count(*)::text as value from public.admins
union all select 'codes shared by 2+ accounts before 005', count(*)::text
  from (select code from public.used_codes where uid is not null group by code having count(distinct uid) > 1) s
union all select 'score rows with ★', count(*)::text from public.hv where vip;
