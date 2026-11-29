-- NowHanzi – admin step 1 (NowHanzi-admin-analysis-2026-11-29.md). Run AFTER 007. Safe twice, deletes nothing.
-- 1. Admins are not players: no points, left out of every board.
-- 2. Admin-only functions (check is_admin(), Vietnam time, admins left out): learners, prize review, statistics.

-- ---------------------------------------------------------------------------
-- 1. Admins earn no points, and boards / school total skip them
-- ---------------------------------------------------------------------------
create or replace function public.is_admin_uid(p_uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where uid = p_uid);
$$;
revoke execute on function public.is_admin_uid(uuid) from public, anon, authenticated;

-- a ledger row for an admin is not saved → award() treats it as already paid
create or replace function public.ledger_skip_admin()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin_uid(new.uid) then return null; end if;
  return new;
end $$;
drop trigger if exists ledger_skip_admin on public.points_ledger;
create trigger ledger_skip_admin before insert on public.points_ledger
  for each row execute function public.ledger_skip_admin();

create or replace function public.school_total()
returns bigint language sql stable security definer set search_path = public as $$
  select coalesce(sum(greatest(h.total_points, 0)), 0)::bigint
    from public.hv h where not public.is_admin_uid(h.id);
$$;

create or replace function public.week_board(p_wk text)
returns table (id text, nickname text, week_points int, vip boolean, hsk_level int)
language sql stable security definer set search_path = public as $$
  select h.id::text, h.nickname, h.week_points, coalesce(h.vip, false), h.hsk_level
  from public.hv h
  where h.week = p_wk and h.week_points > 0 and not public.is_admin_uid(h.id)
  order by h.week_points desc, h.updated_at asc
  limit 200;
$$;

create or replace function public.prize_board(p_wk text default '2026-W49')
returns table (id text, nickname text, wp int, vip boolean)
language sql stable security definer set search_path = public as $$
  select h.id::text, h.nickname,
         case when h.week = p_wk then h.week_points
              when h.lw ->> 'wk' = p_wk then (h.lw ->> 'wp')::int
         end as wp,
         coalesce(h.vip, false)
  from public.hv h
  where (h.week = p_wk or h.lw ->> 'wk' = p_wk) and not public.is_admin_uid(h.id)
  order by wp desc nulls last
  limit 50;
$$;

-- ---------------------------------------------------------------------------
-- 2. Learners list and detail (read-only)
-- ---------------------------------------------------------------------------
create or replace function public.vn_date(p_t timestamptz)
returns date language sql immutable as $$ select (p_t at time zone 'Asia/Ho_Chi_Minh')::date $$;

create or replace function public.admin_users(p_q text default '', p_limit int default 50, p_offset int default 0)
returns table (uid uuid, username text, email text, created_at timestamptz, last_sign_in_at timestamptz,
               total_points int, week_points int, week text, card boolean, web_until timestamptz,
               is_admin boolean, pay_ref text, total_count bigint)
language plpgsql stable security definer set search_path = public as $$
declare q text := lower(trim(coalesce(p_q, '')));
begin
  if not public.is_admin() then raise exception 'not admin'; end if;
  return query
    with u as (
      select au.id, p.username, au.email::text as email, au.created_at, au.last_sign_in_at
        from auth.users au left join public.profiles p on p.id = au.id
       where q = '' or lower(coalesce(p.username, '')) like '%' || q || '%'
          or lower(coalesce(au.email::text, '')) like '%' || q || '%'
          or public.ref_of(au.id) = upper(q)
    )
    select u.id, u.username, u.email, u.created_at, u.last_sign_in_at,
           coalesce(h.total_points, 0), coalesce(h.week_points, 0), h.week,
           coalesce(e.campus, false), e.web_until, public.is_admin_uid(u.id), public.ref_of(u.id),
           count(*) over ()
      from u left join public.hv h on h.id = u.id left join public.ent e on e.uid = u.id
     order by u.created_at desc
     limit least(greatest(p_limit, 1), 200) offset greatest(p_offset, 0);
end $$;
revoke execute on function public.admin_users(text, int, int) from public, anon;
grant execute on function public.admin_users(text, int, int) to authenticated;

create or replace function public.admin_user(p_uid uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  if not public.is_admin() then raise exception 'not admin'; end if;
  select jsonb_build_object(
    'uid', au.id, 'username', p.username, 'email', au.email, 'created_at', au.created_at,
    'last_sign_in_at', au.last_sign_in_at, 'pay_ref', public.ref_of(au.id), 'is_admin', public.is_admin_uid(au.id),
    'total_points', coalesce(h.total_points, 0), 'week', h.week, 'week_points', coalesce(h.week_points, 0),
    'last_week', h.lw, 'group_code', h.group_code, 'last_seen', h.last_seen,
    'card', coalesce(e.campus, false), 'card_code', e.code, 'card_at', e.redeemed_at, 'web_until', e.web_until,
    'awards', (select count(*) from public.points_ledger l where l.uid = au.id),
    'active_days', (select count(distinct public.vn_date(l.at)) from public.points_ledger l where l.uid = au.id),
    'last_award_at', (select max(l.at) from public.points_ledger l where l.uid = au.id),
    'progress_at', (select pr.updated_at from public.progress pr where pr.uid = au.id))
  into r
  from auth.users au left join public.profiles p on p.id = au.id
       left join public.hv h on h.id = au.id left join public.ent e on e.uid = au.id
  where au.id = p_uid;
  return r;
end $$;
revoke execute on function public.admin_user(uuid) from public, anon;
grant execute on function public.admin_user(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Prize review: top learners of a week with warning flags
-- ---------------------------------------------------------------------------
create or replace function public.admin_prize_review(p_wk text, p_limit int default 10)
returns table (uid uuid, username text, wp int, awards bigint, best_day date, best_day_points bigint,
               max_per_minute bigint, flag_day boolean, flag_burst boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not admin'; end if;
  return query
    with top as (
      select b.id::uuid as id, b.nickname, b.wp from public.prize_board(p_wk) b where b.wp > 0 limit least(greatest(p_limit, 1), 50)
    ), days as (
      select l.uid, public.vn_date(l.at) as d, sum(l.amount) as pts
        from public.points_ledger l join top on top.id = l.uid
       where l.wk = p_wk and not l.void group by l.uid, public.vn_date(l.at)
    ), mins as (
      select l.uid, count(*) as n
        from public.points_ledger l join top on top.id = l.uid
       where l.wk = p_wk group by l.uid, date_trunc('minute', l.at)
    )
    select top.id, top.nickname, top.wp,
           (select count(*) from public.points_ledger l where l.uid = top.id and l.wk = p_wk),
           (select d from days where days.uid = top.id order by pts desc, d limit 1),
           coalesce((select max(pts) from days where days.uid = top.id), 0),
           coalesce((select max(n) from mins where mins.uid = top.id), 0),
           coalesce((select max(pts) from days where days.uid = top.id), 0) > 300,
           coalesce((select max(n) from mins where mins.uid = top.id), 0) > 20
      from top order by top.wp desc;
end $$;
revoke execute on function public.admin_prize_review(text, int) from public, anon;
grant execute on function public.admin_prize_review(text, int) to authenticated;

-- ---------------------------------------------------------------------------
-- 4. Statistics (admins left out)
-- ---------------------------------------------------------------------------
create or replace function public.admin_stats_overview()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare d date := public.vn_date(now()); r jsonb;
begin
  if not public.is_admin() then raise exception 'not admin'; end if;
  with users as (select au.id, public.vn_date(au.created_at) as joined from auth.users au where not public.is_admin_uid(au.id)),
       act as (select distinct l.uid, public.vn_date(l.at) as day from public.points_ledger l where not public.is_admin_uid(l.uid)),
       paid as (select p.amount, public.vn_date(p.decided_at) as day from public.payments p where p.status = 'confirmed')
  select jsonb_build_object(
    'accounts', (select count(*) from users),
    'new_7d', (select count(*) from users where joined > d - 7),
    'new_prev_7d', (select count(*) from users where joined > d - 14 and joined <= d - 7),
    'new_today', (select count(*) from users where joined = d),
    'active_today', (select count(*) from act where day = d),
    'active_yesterday', (select count(*) from act where day = d - 1),
    'active_7d', (select count(distinct uid) from act where day > d - 7),
    'card_holders', (select count(*) from public.ent e where e.campus and not public.is_admin_uid(e.uid)),
    'revenue_7d', (select coalesce(sum(amount), 0) from paid where day > d - 7),
    'revenue_prev_7d', (select coalesce(sum(amount), 0) from paid where day > d - 14 and day <= d - 7),
    'revenue_total', (select coalesce(sum(amount), 0) from paid),
    'payments_waiting', (select count(*) from public.payments p where p.status = 'pending'))
  into r;
  return r;
end $$;
revoke execute on function public.admin_stats_overview() from public, anon;
grant execute on function public.admin_stats_overview() to authenticated;

-- One value per day for the last p_days days (Vietnam time), zeros included.
create or replace function public.admin_stats_series(p_metric text, p_days int default 30)
returns table (day date, value bigint)
language plpgsql stable security definer set search_path = public as $$
declare d date := public.vn_date(now()); n int := least(greatest(coalesce(p_days, 30), 1), 365);
begin
  if not public.is_admin() then raise exception 'not admin'; end if;
  if p_metric not in ('signups', 'active', 'revenue') then raise exception 'bad metric'; end if;
  return query
    select g.day::date,
      case p_metric
        when 'signups' then (select count(*) from auth.users au where public.vn_date(au.created_at) = g.day and not public.is_admin_uid(au.id))
        when 'active' then (select count(distinct l.uid) from public.points_ledger l where public.vn_date(l.at) = g.day and not public.is_admin_uid(l.uid))
        else (select coalesce(sum(p.amount), 0) from public.payments p where p.status = 'confirmed' and public.vn_date(p.decided_at) = g.day)
      end::bigint
    from generate_series(d - (n - 1), d, interval '1 day') as g(day)
    order by 1;
end $$;
revoke execute on function public.admin_stats_series(text, int) from public, anon;
grant execute on function public.admin_stats_series(text, int) to authenticated;

create index if not exists points_ledger_at on public.points_ledger (at);
-- Report
select (select count(*) from public.admins) as admins,
       (select count(*) from public.hv h where public.is_admin_uid(h.id)) as admin_rows_now_hidden_from_boards;
