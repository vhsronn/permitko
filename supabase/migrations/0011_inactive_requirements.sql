-- Fix for PK-15 and PK-18: a requirement the BPLO turns off (PK-28) is no
-- longer on anyone's checklist, so its documents must not block forwarding or
-- resubmission. Before this fix, an owner whose rejected document belonged to
-- a turned-off requirement could not resubmit, and could not see why.

create or replace function public.forwarding_blocker(app uuid) returns text
language plpgsql stable security definer set search_path = public as $$
declare
  missing text;
  unchecked int;
begin
  if auth.uid() is not null and not public.is_bplo_admin() then
    raise exception 'Only a BPLO admin can check forwarding.' using errcode = '42501';
  end if;
  select string_agg(m, ', ') into missing from public.missing_requirements(app) as m;
  if missing is not null then
    return 'Required documents are missing: ' || missing || '.';
  end if;
  select count(*) into unchecked
  from public.application_documents d
  join public.requirements r on r.id = d.requirement_id
  where d.application_id = app and r.is_active and d.verification_status <> 'accepted';
  if unchecked > 0 then
    return 'Accept every document before forwarding. ' || unchecked || ' still '
      || case when unchecked = 1 then 'needs' else 'need' end || ' a decision or must be replaced by the owner.';
  end if;
  if not exists (select 1 from public.applicable_offices(app)) then
    return 'No active reviewing office covers this business type. Add one under Reviewing offices.';
  end if;
  return null;
end $$;

create or replace function public.check_resubmission() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  rejected text;
begin
  if old.status = 'returned' and new.status = 'submitted' then
    select string_agg(r.name, ', ' order by r.name) into rejected
    from public.application_documents d
    join public.requirements r on r.id = d.requirement_id
    where d.application_id = new.id and d.verification_status = 'rejected' and r.is_active;
    if rejected is not null then
      raise exception 'Replace the rejected documents before resubmitting: %.', rejected using errcode = '23514';
    end if;
  end if;
  return new;
end $$;
