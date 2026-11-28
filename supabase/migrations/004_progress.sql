-- NowHanzi – learning progress per account, so the same account continues on
-- another computer or phone (requested 24/11). Run AFTER 001–003.
-- One row per account; only the owner can read or write it.

create table if not exists public.progress (
  uid uuid primary key default auth.uid() references auth.users on delete cascade,
  data jsonb not null default '{}'::jsonb,   -- the saved keys (nh:pts, nh:ledger, nh:gt, …)
  updated_at timestamptz not null default now(),
  constraint progress_size check (pg_column_size(data) < 2000000)   -- keep rows under ~2 MB
);

alter table public.progress enable row level security;

drop policy if exists progress_select on public.progress;

drop policy if exists progress_insert on public.progress;

drop policy if exists progress_update on public.progress;

create policy progress_select on public.progress for
select using (uid = auth.uid ());

create policy progress_insert on public.progress for
insert
with
    check (uid = auth.uid ());

create policy progress_update on public.progress for
update using (uid = auth.uid ())
with
    check (uid = auth.uid ());
-- no delete policy