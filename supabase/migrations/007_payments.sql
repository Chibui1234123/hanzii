-- NowHanzi – payment confirmation (plan roles-backend phase B, plan row 22.5).
-- Run AFTER 006_points.sql. Safe to run twice. Deletes no data.
-- Flow: the transfer note carries the account's payment code (pay_ref, 6 chars);
-- the learner presses "Tôi đã chuyển khoản" (request_payment); an admin confirms
-- on the admin page (admin_confirm / admin_confirm_ref) → card given at once.

create table if not exists public.payments (
  id bigserial primary key,
  uid uuid not null references auth.users on delete cascade,
  kind text not null default 'campus' check (kind in ('campus')),
  amount int not null check (amount between 0 and 10000000),
  ref text not null,
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'rejected')),
  note text,
  created_at timestamptz not null default now(),
  decided_by uuid,
  decided_at timestamptz
);
create index if not exists payments_ref on public.payments (ref);
create index if not exists payments_status on public.payments (status, created_at);
alter table public.payments enable row level security;
revoke all on public.payments from anon, authenticated;
grant select on public.payments to authenticated;
drop policy if exists payments_read on public.payments;
create policy payments_read on public.payments for select using (uid = auth.uid() or public.is_admin());

-- Fixed 6-character payment code of an account (letters/digits without I, O, 0, 1).
create or replace function public.ref_of(p_uid uuid)
returns text language plpgsql stable security definer set search_path = public, extensions as $$
declare al constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        h bytea := extensions.digest(p_uid::text || '|' || (select v from public.app_secret where k = 'code_salt'), 'sha256');
        o text := ''; i int;
begin
  for i in 0..5 loop o := o || substr(al, (get_byte(h, i) % 32) + 1, 1); end loop;
  return o;
end $$;
revoke execute on function public.ref_of(uuid) from public, anon, authenticated;

create or replace function public.pay_ref()
returns text language sql stable security definer set search_path = public as $$
  select case when auth.uid() is null then null else public.ref_of(auth.uid()) end;
$$;
revoke execute on function public.pay_ref() from public, anon;
grant execute on function public.pay_ref() to authenticated;

-- Learner: "Tôi đã chuyển khoản". One open request per account; max 5 per day.
create or replace function public.request_payment(p_amount int)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); p public.payments%rowtype;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'err', 'login'); end if;
  if exists (select 1 from public.ent where uid = v_uid and campus) then
    return jsonb_build_object('ok', false, 'err', 'owned');
  end if;
  select * into p from public.payments where uid = v_uid and status = 'pending' order by id desc limit 1;
  if found then return jsonb_build_object('ok', true, 'id', p.id, 'ref', p.ref, 'status', p.status); end if;
  if (select count(*) from public.payments where uid = v_uid and created_at > now() - interval '1 day') >= 5 then
    return jsonb_build_object('ok', false, 'err', 'many');
  end if;
  insert into public.payments (uid, amount, ref) values (v_uid, greatest(coalesce(p_amount, 0), 0), public.ref_of(v_uid))
    returning * into p;
  return jsonb_build_object('ok', true, 'id', p.id, 'ref', p.ref, 'status', p.status);
end $$;
revoke execute on function public.request_payment(int) from public, anon;
grant execute on function public.request_payment(int) to authenticated;

-- Admin: list payments (pending first), with username and email.
create or replace function public.admin_payments(p_status text default null)
returns table (id bigint, uid uuid, username text, email text, amount int, ref text, status text,
               note text, created_at timestamptz, decided_at timestamptz, has_card boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not admin'; end if;
  return query
    select p.id, p.uid, pr.username, u.email::text, p.amount, p.ref, p.status, p.note, p.created_at, p.decided_at,
           exists (select 1 from public.ent e where e.uid = p.uid and e.campus)
      from public.payments p
      left join public.profiles pr on pr.id = p.uid
      left join auth.users u on u.id = p.uid
     where p_status is null or p.status = p_status
     order by (p.status = 'pending') desc, p.created_at desc
     limit 200;
end $$;
revoke execute on function public.admin_payments(text) from public, anon;
grant execute on function public.admin_payments(text) to authenticated;

-- Admin: give the card to a payment's account.
create or replace function public.admin_confirm(p_id bigint)
returns jsonb language plpgsql security definer set search_path = public as $$
declare p public.payments%rowtype;
begin
  if not public.is_admin() then raise exception 'not admin'; end if;
  select * into p from public.payments where id = p_id for update;
  if not found then return jsonb_build_object('ok', false, 'err', 'missing'); end if;
  insert into public.ent (uid, campus, code) values (p.uid, true, 'PAY-' || p.ref)
    on conflict (uid) do update set campus = true, redeemed_at = now();
  update public.payments set status = 'confirmed', decided_by = auth.uid(), decided_at = now() where id = p_id;
  perform public.admin_note('confirm_payment', p.uid, jsonb_build_object('payment', p_id, 'ref', p.ref, 'amount', p.amount));
  return jsonb_build_object('ok', true, 'uid', p.uid);
end $$;
revoke execute on function public.admin_confirm(bigint) from public, anon;
grant execute on function public.admin_confirm(bigint) to authenticated;

-- Admin: the learner did not press the button, but the bank shows their code.
create or replace function public.admin_confirm_ref(p_ref text, p_amount int)
returns jsonb language plpgsql security definer set search_path = public as $$
declare c text := upper(trim(coalesce(p_ref, ''))); v_uid uuid; n int; v_id bigint;
begin
  if not public.is_admin() then raise exception 'not admin'; end if;
  select count(*) into n from auth.users u where public.ref_of(u.id) = c;
  if n = 0 then return jsonb_build_object('ok', false, 'err', 'missing'); end if;
  if n > 1 then return jsonb_build_object('ok', false, 'err', 'ambiguous'); end if;
  select u.id into v_uid from auth.users u where public.ref_of(u.id) = c;
  select id into v_id from public.payments where uid = v_uid and status = 'pending' order by id desc limit 1;
  if v_id is null then
    insert into public.payments (uid, amount, ref) values (v_uid, greatest(coalesce(p_amount, 0), 0), c) returning id into v_id;
  end if;
  return public.admin_confirm(v_id);
end $$;
revoke execute on function public.admin_confirm_ref(text, int) from public, anon;
grant execute on function public.admin_confirm_ref(text, int) to authenticated;

-- Admin: refuse (e.g. no money arrived). The learner sees the note.
create or replace function public.admin_reject(p_id bigint, p_note text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare p public.payments%rowtype;
begin
  if not public.is_admin() then raise exception 'not admin'; end if;
  update public.payments set status = 'rejected', note = left(coalesce(p_note, ''), 200),
         decided_by = auth.uid(), decided_at = now()
   where id = p_id and status = 'pending' returning * into p;
  if not found then return jsonb_build_object('ok', false, 'err', 'missing'); end if;
  perform public.admin_note('reject_payment', p.uid, jsonb_build_object('payment', p_id, 'note', p.note));
  return jsonb_build_object('ok', true);
end $$;
revoke execute on function public.admin_reject(bigint, text) from public, anon;
grant execute on function public.admin_reject(bigint, text) to authenticated;

-- Report
select count(*) as payments, count(*) filter (where status = 'pending') as pending from public.payments;
