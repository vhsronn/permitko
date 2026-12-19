-- PK-25: permit generation and release (FR-18, BR-10, BR-11). A paid
-- application gets a permit with a unique permit number (BP-2026-00001) and a
-- unique reference number for checking that the permit is genuine. The permit
-- is valid until December 31 of the year it is issued. Releasing it moves the
-- application to RELEASED, and the business's older permits expire.

create function public.release_permit(app uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  a record;
  today date := (now() at time zone 'Asia/Manila')::date;
  yr text := to_char(today, 'YYYY');
  ref text;
  permit uuid;
begin
  if auth.uid() is not null and not public.is_bplo_admin() then
    raise exception 'Only a BPLO admin can release permits.' using errcode = '42501';
  end if;
  select id, status, business_id into a from public.applications where id = app;
  if a.status is distinct from 'paid' then
    raise exception 'A permit is released only after the fees are paid.' using errcode = '23514';
  end if;

  loop
    ref := 'REF-' || yr || '-' || upper(substr(md5(gen_random_uuid()::text), 1, 8));
    exit when not exists (select 1 from public.permits where reference_no = ref);
  end loop;

  update public.permits set status = 'expired' where business_id = a.business_id and status = 'active';

  insert into public.permits (business_id, application_id, permit_no, reference_no, issue_date, expiry_date, status)
  values (a.business_id, app, 'BP-' || yr || '-' || lpad(nextval('public.permit_no_seq')::text, 5, '0'),
          ref, today, make_date(extract(year from today)::int, 12, 31), 'active')
  returning id into permit;

  update public.applications set status = 'released' where id = app;
  return permit;
end $$;

-- The database refuses RELEASED without a permit, however it is done.
create function public.check_release() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'released' and old.status is distinct from 'released'
     and not exists (select 1 from public.permits where application_id = new.id) then
    raise exception 'Release the permit to mark the application released.' using errcode = '23514';
  end if;
  return new;
end $$;

create trigger d_check_release
  before update of status on public.applications
  for each row execute function public.check_release();

-- A permit's numbers and dates never change once it is released.
create function public.lock_permit() returns trigger
language plpgsql as $$
begin
  if auth.uid() is not null and pg_trigger_depth() = 1 and (
    new.permit_no is distinct from old.permit_no or new.reference_no is distinct from old.reference_no
    or new.issue_date is distinct from old.issue_date or new.expiry_date is distinct from old.expiry_date
    or new.business_id is distinct from old.business_id or new.application_id is distinct from old.application_id
  ) then
    raise exception 'A released permit cannot be changed.' using errcode = '42501';
  end if;
  return new;
end $$;

create trigger lock_permit
  before update on public.permits
  for each row execute function public.lock_permit();

revoke execute on function public.release_permit(uuid) from public, anon;
grant execute on function public.release_permit(uuid) to authenticated;
