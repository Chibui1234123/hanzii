-- NowHanzi – points counted on the server (plan roles-backend phase A2, plan row 22.2).
-- Run AFTER 005_roles.sql. Safe to run twice. Deletes no data.
-- Before: the browser wrote total_points / week_points itself (anyone could set 999.999).
-- After:  the app calls award(key, base, mul); the server checks the key against
--         award_rules (spec §14.2), pays each key once, and updates hv.

-- ---------------------------------------------------------------------------
-- 1. Tables
-- ---------------------------------------------------------------------------
create table if not exists public.points_ledger (
  uid uuid not null references auth.users on delete cascade,
  key text not null,
  base int not null,
  mul smallint not null default 1,
  amount int not null,
  wk text,                                  -- ISO week (Vietnam time) when given
  at timestamptz not null default now(),
  void boolean not null default false,      -- cancelled by an admin (phase C)
  primary key (uid, key)
);
create index if not exists points_ledger_uid_at on public.points_ledger (uid, at);
alter table public.points_ledger enable row level security;
revoke all on public.points_ledger from anon, authenticated;
grant select on public.points_ledger to authenticated;
drop policy if exists ledger_read on public.points_ledger;
create policy ledger_read on public.points_ledger for select using (uid = auth.uid() or public.is_admin());

create table if not exists public.award_rules (
  pattern text primary key,                 -- regex for the whole key
  max int not null,                         -- most points for one key (before x2)
  kind text not null check (kind in ('once', 'daily')),  -- daily: key holds today's date
  day_cap int,                              -- most keys of this rule per day
  min_gap int,                              -- seconds between two keys of this rule
  note text
);
alter table public.award_rules enable row level security;
revoke all on public.award_rules from anon, authenticated;
grant select on public.award_rules to authenticated;
drop policy if exists rules_read on public.award_rules;
create policy rules_read on public.award_rules for select to authenticated using (true);

-- ---------------------------------------------------------------------------
-- 2. Award rules (spec §14.2). D = date, N = lesson 1–55, S = one key part.
-- ---------------------------------------------------------------------------
delete from public.award_rules;
insert into public.award_rules (pattern, max, kind, day_cap, min_gap, note)
select replace(replace(replace(p, 'D', '[0-9]{4}-[0-9]{2}-[0-9]{2}'), 'N', '([1-9]|[1-4][0-9]|5[0-5])'), 'S', '[^:]{1,40}'),
       mx, k, cap, gap, nt
from (values
  ('checkin:D', 5, 'daily', null, null, 'điểm danh'),
  ('lotus:D', 2, 'daily', null, null, 'bia Hồ sen'),
  ('fb:D', 3, 'daily', null, null, 'nhắn Fanpage'),
  ('nv:rev:D', 3, 'daily', null, null, 'ôn từ cũ 3 phút'),
  ('nv:chat:D', 3, 'daily', null, null, 'trò chuyện Thầy Vương'),
  ('nv:fin:D', 10, 'daily', null, null, 'xong Mục tiêu hôm nay'),
  ('ai:D:[0-4]', 1, 'daily', null, null, 'đố vui (≤ 5/ngày)'),
  ('blitz:D', 10, 'daily', null, null, 'thử thách 60 giây Hồ sơ'),
  ('read:D', 2, 'daily', null, null, 'đọc thư viện'),
  ('dl:S', 2, 'once', 1, null, 'tải tài liệu (1/ngày)'),
  ('rv:S:D', 5, 'daily', null, null, 'bàn ôn thư viện'),
  ('say:S:D', 3, 'daily', 40, null, 'luyện nói'),
  ('send:S:D', 5, 'daily', 20, null, 'gửi bài đọc'),
  ('pq:S:D', 1, 'daily', 50, null, 'phát âm đạt'),
  ('pa:S:D', 1, 'daily', 50, null, 'kiểm tra tai đạt'),
  ('game:(match|build|order|tone|balloon|whack):D', 5, 'daily', null, null, 'chơi trò Khu vui chơi'),
  ('arcbest:g[1-6]:D', 3, 'daily', null, null, 'kỷ lục cá nhân'),
  ('td:win:S:D:.{1,40}', 8, 'daily', 10, null, 'thắng thách đấu'),
  ('cdq:[0-9]{1,15}', 8, 'once', null, 45, 'ván Nhà sinh hoạt'),
  ('rp:N:[0-9]{1,2}:S:D', 4, 'daily', null, null, 'nhập vai'),
  ('duo:N:[0-9]{1,2}:D', 18, 'daily', null, null, 'xong Thử thách một buổi'),
  ('gt:b:N:[0-9]{1,2}', 5, 'once', null, null, 'xong buổi lần đầu'),
  ('gt:words:N:[0-9]{1,2}', 10, 'once', null, null, 'nghe đủ từ mới'),
  ('gt:listen:N', 5, 'once', null, null, 'nghe chọn đúng 3 câu'),
  ('gt:done:N', 20, 'once', null, null, 'học xong cả bài'),
  ('gt:q:N:[0-9]{1,3}', 2, 'once', null, null, 'câu luyện tập đúng'),
  ('gt:combo:N:[0-9]{1,3}', 1, 'once', null, null, 'combo luyện tập'),
  ('gt:write:N:.{1,4}', 3, 'once', null, null, 'viết đúng chữ Hán'),
  ('ms:S', 15, 'once', null, null, 'xong Nhiệm vụ lần đầu'),
  ('ms:S:D', 5, 'daily', null, null, 'chơi lại Nhiệm vụ'),
  ('gate:[0-9]{1,2}', 30, 'once', null, null, 'thắng trận Thầy Vương'),
  ('chao:S', 2, 'once', 20, null, 'chào bạn mới'),
  ('duocchao:.{1,40}:D', 1, 'daily', 20, null, 'được bạn chào'),
  ('gp:vao:S', 3, 'once', 2, null, 'vào nhóm học'),
  ('gp:tao:S', 5, 'once', 2, null, 'lập nhóm học'),
  ('tuan:[0-9]{4}-W[0-9]{2}', 20, 'once', null, null, 'cả trường đạt thử thách tuần'),
  ('badge:(first|streak3|streak7|words50|quiz|ai10|read5|classes|greet|match|build|order|tone|p100|p500)', 10, 'once', null, null, 'huy hiệu mới'),
  ('bm:(viet|noi):.{1,8}:D', 2, 'daily', 60, null, 'bộ thủ: viết / nối'),
  ('bm:tu:.{1,8}:D', 3, 'daily', 60, null, 'bộ thủ: từ'),
  ('bm:on:[0-9]{1,2}:D', 25, 'daily', null, null, 'ôn tập cuối buổi'),
  ('warm:D:[0-9]{1,2}:[0-9]{1,3}', 2, 'daily', 30, null, 'khởi động (ẩn)'),
  ('quiz:[0-9]{1,2}:D', 20, 'daily', null, null, 'kiểm tra nhanh HSK (ẩn)'),
  ('learn:[0-9]{1,2}:D', 10, 'daily', null, null, 'nghe đủ nhóm từ HSK (ẩn)'),
  ('learn:[0-9]{1,2}:g[0-9]{1,3}', 10, 'once', null, null, 'nghe đủ nhóm từ HSK (ẩn)')
) as r(p, mx, k, cap, gap, nt);

-- ---------------------------------------------------------------------------
-- 3. award(key, base, mul) — the only way points are added
-- ---------------------------------------------------------------------------
create or replace function public.vn_today() returns date language sql stable as $$
  select (now() at time zone 'Asia/Ho_Chi_Minh')::date;
$$;
create or replace function public.iso_week(d date) returns text language sql immutable as $$
  select to_char(d, 'IYYY-"W"IW');
$$;

create or replace function public.award(p_key text, p_base int, p_mul int default 1)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_today date := public.vn_today();
  v_wk text := public.iso_week(public.vn_today());
  r public.award_rules%rowtype;
  v_base int; v_mul int; v_amt int; v_d date; v_n int; v_tot int; v_wp int;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'err', 'login'); end if;
  if p_key is null or length(p_key) > 120 then return jsonb_build_object('ok', false, 'err', 'rule'); end if;

  select * into r from public.award_rules
   where p_key ~ ('^(' || pattern || ')$') order by length(pattern) desc limit 1;
  if not found then return jsonb_build_object('ok', false, 'err', 'rule'); end if;

  -- already paid → report the current totals (another device may have sent it)
  if exists (select 1 from public.points_ledger where uid = v_uid and key = p_key) then
    select total_points, week_points into v_tot, v_wp from public.hv where id = v_uid;
    return jsonb_build_object('ok', true, 'dup', true, 'total', coalesce(v_tot, 0), 'week_points', coalesce(v_wp, 0));
  end if;

  v_base := least(greatest(coalesce(p_base, 0), 0), r.max);
  if v_base <= 0 then return jsonb_build_object('ok', false, 'err', 'amount'); end if;

  if r.kind = 'daily' then
    v_d := substring(p_key from '[0-9]{4}-[0-9]{2}-[0-9]{2}')::date;
    if v_d is null or abs(v_d - v_today) > 1 then return jsonb_build_object('ok', false, 'err', 'date'); end if;
  end if;

  if (select count(*) from public.points_ledger where uid = v_uid and at > now() - interval '1 minute') >= 60 then
    return jsonb_build_object('ok', false, 'err', 'rate');
  end if;
  if r.day_cap is not null and (select count(*) from public.points_ledger
       where uid = v_uid and key ~ ('^(' || r.pattern || ')$')
         and (at at time zone 'Asia/Ho_Chi_Minh')::date = v_today) >= r.day_cap then
    return jsonb_build_object('ok', false, 'err', 'cap');
  end if;
  if r.min_gap is not null and exists (select 1 from public.points_ledger
       where uid = v_uid and key ~ ('^(' || r.pattern || ')$') and at > now() - make_interval(secs => r.min_gap)) then
    return jsonb_build_object('ok', false, 'err', 'gap');
  end if;
  -- school weekly challenge: only for the current week, only when the school really reached 1.000
  if p_key like 'tuan:%' and (substring(p_key from 6) <> v_wk
      or (select coalesce(sum(week_points), 0) from public.hv where week = v_wk) < 1000) then
    return jsonb_build_object('ok', false, 'err', 'rule');
  end if;

  -- study hour x2 (spec §14.1), checked with Vietnam time
  v_mul := case when p_mul = 2 and extract(hour from now() at time zone 'Asia/Ho_Chi_Minh') = 20 then 2 else 1 end;
  v_amt := v_base * v_mul;

  insert into public.points_ledger (uid, key, base, mul, amount, wk)
  values (v_uid, p_key, v_base, v_mul, v_amt, v_wk) on conflict do nothing;
  get diagnostics v_n = row_count;
  if v_n = 0 then   -- a parallel call won the race
    select total_points, week_points into v_tot, v_wp from public.hv where id = v_uid;
    return jsonb_build_object('ok', true, 'dup', true, 'total', coalesce(v_tot, 0), 'week_points', coalesce(v_wp, 0));
  end if;

  insert into public.hv (id, week, week_points, total_points) values (v_uid, v_wk, 0, 0) on conflict (id) do nothing;
  update public.hv set
      lw = case when week is not null and week <> v_wk then jsonb_build_object('wk', week, 'wp', week_points) else lw end,
      week_points = case when week = v_wk then week_points else 0 end + v_amt,
      week = v_wk,
      total_points = least(total_points + v_amt, 1000000)
    where id = v_uid
    returning total_points, week_points into v_tot, v_wp;
  return jsonb_build_object('ok', true, 'amount', v_amt, 'total', v_tot, 'week_points', v_wp);
end $$;
revoke execute on function public.award(text, int, int) from public, anon;
grant execute on function public.award(text, int, int) to authenticated;

-- ---------------------------------------------------------------------------
-- 4. Point columns of hv: server only. The app may still write its other fields.
-- ---------------------------------------------------------------------------
revoke insert, update on public.hv from anon, authenticated;
grant insert (id, hsk_level, color, last_seen, group_code, group_name, is_group_owner,
              kicked_members, joined_at, group_is_public, ab) on public.hv to authenticated;
grant update (hsk_level, color, last_seen, group_code, group_name, is_group_owner,
              kicked_members, joined_at, group_is_public, ab) on public.hv to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Carry over today's points into the ledger (history only, totals unchanged)
-- ---------------------------------------------------------------------------
insert into public.points_ledger (uid, key, base, mul, amount, wk)
select h.id, 'legacy:before', h.total_points - h.week_points, 1, h.total_points - h.week_points, null
  from public.hv h where h.total_points - h.week_points > 0
     and exists (select 1 from auth.users u where u.id = h.id)
     and not exists (select 1 from public.points_ledger l where l.uid = h.id)   -- only once per account
on conflict do nothing;
insert into public.points_ledger (uid, key, base, mul, amount, wk)
select h.id, 'legacy:' || h.week, h.week_points, 1, h.week_points, h.week
  from public.hv h where h.week_points > 0 and h.week is not null
     and exists (select 1 from auth.users u where u.id = h.id)
     and not exists (select 1 from public.points_ledger l where l.uid = h.id and l.key not like 'legacy:%')
     and not exists (select 1 from public.points_ledger l where l.uid = h.id and l.key = 'legacy:' || h.week)
on conflict do nothing;

-- Report: biggest totals now (check them once before the prize week)
select h.nickname, h.total_points, h.week, h.week_points
  from public.hv h order by h.total_points desc limit 10;
