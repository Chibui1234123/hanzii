-- Run AFTER 001. NowHanzi v79 – read functions for boards (spec §6.4, §14.6, §16; plan 1.5–1.7)

-- School total for the Khu vui chơi rule: sum of every learner's total points
-- (one row per learner). Opens the arcade for everyone at 10.000.
create or replace function public.school_total()
returns bigint language sql stable security definer set search_path = public as $$
  select coalesce(sum(greatest(total_points, 0)), 0)::bigint from public.hv;
$$;

-- Weekly board: rows of one ISO week, best first.
create or replace function public.week_board(p_wk text)
returns table (id text, nickname text, week_points int, vip boolean, hsk_level int)
language sql stable security definer set search_path = public as $$
  select h.id::text, h.nickname, h.week_points, coalesce(h.vip, false), h.hsk_level
  from public.hv h
  where h.week = p_wk and h.week_points > 0
  order by h.week_points desc, h.updated_at asc
  limit 200;
$$;

-- Prize week standings (2026-W49), also after the week rolled over:
-- uses `lw` when the row already moved to a later week.
create or replace function public.prize_board(p_wk text default '2026-W49')
returns table (id text, nickname text, wp int, vip boolean)
language sql stable security definer set search_path = public as $$
  select h.id::text, h.nickname,
         case when h.week = p_wk then h.week_points
              when h.lw ->> 'wk' = p_wk then (h.lw ->> 'wp')::int
         end as wp,
         coalesce(h.vip, false)
  from public.hv h
  where h.week = p_wk or h.lw ->> 'wk' = p_wk
  order by wp desc nulls last
  limit 50;
$$;

grant execute on function public.school_total() to anon, authenticated;
grant execute on function public.week_board(text) to anon, authenticated;
grant execute on function public.prize_board(text) to anon, authenticated;
