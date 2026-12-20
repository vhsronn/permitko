-- PK-15: forwarding an application to the reviewing offices (FR-09, BR-04).
-- The application goes to every active office that covers its business type
-- (an office with no business types covers all of them), and only after
-- every document is accepted.

create function public.applicable_offices(app uuid) returns setof public.reviewing_offices
language sql stable security definer set search_path = public as $$
  select o.*
  from public.reviewing_offices o
  join public.applications a on a.id = app
  join public.businesses b on b.id = a.business_id
  where o.is_active
    and (cardinality(o.business_types) = 0 or b.business_type = any (o.business_types))
    and (auth.uid() is null or public.is_bplo_admin())
  order by o.office_name
$$;

-- What still stops an application from being forwarded, or null when it is ready.
create function public.forwarding_blocker(app uuid) returns text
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
  select count(*) into unchecked from public.application_documents
  where application_id = app and verification_status <> 'accepted';
  if unchecked > 0 then
    return 'Accept every document before forwarding. ' || unchecked || ' still '
      || case when unchecked = 1 then 'needs' else 'need' end || ' a decision or must be replaced by the owner.';
  end if;
  if not exists (select 1 from public.applicable_offices(app)) then
    return 'No active reviewing office covers this business type. Add one under Reviewing offices.';
  end if;
  return null;
end $$;

-- The database checks the rule on every forward, however it is done.
create function public.check_forwarding() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  blocker text;
begin
  if new.status = 'for_office_review' and old.status is distinct from 'for_office_review' then
    blocker := public.forwarding_blocker(new.id);
    if blocker is not null then
      raise exception '%', blocker using errcode = '23514';
    end if;
    if not exists (select 1 from public.office_reviews where application_id = new.id) then
      raise exception 'Assign the application to the reviewing offices before forwarding.' using errcode = '23514';
    end if;
  end if;
  return new;
end $$;

-- Named so it runs after check_status_change, which checks the step itself.
create trigger d_check_forwarding
  before update of status on public.applications
  for each row execute function public.check_forwarding();

-- Assigns the application to every applicable office and moves it to
-- FOR_OFFICE_REVIEW in one step. On a resubmission, offices that returned it
-- review it again; offices that already approved keep their result.
create function public.forward_to_offices(app uuid) returns integer
language plpgsql security definer set search_path = public as $$
declare
  assigned integer;
begin
  if auth.uid() is not null and not public.is_bplo_admin() then
    raise exception 'Only a BPLO admin can forward applications.' using errcode = '42501';
  end if;
  if (select status from public.applications where id = app) is distinct from 'under_document_review' then
    raise exception 'Only an application under document review can be forwarded.' using errcode = '23514';
  end if;
  if public.forwarding_blocker(app) is not null then
    raise exception '%', public.forwarding_blocker(app) using errcode = '23514';
  end if;

  insert into public.office_reviews (application_id, office_id)
  select app, o.id from public.applicable_offices(app) o
  on conflict (application_id, office_id) do update
    set result = 'pending', remarks = null, inspection_date = null, reviewed_at = null, reviewer_id = null
    where public.office_reviews.result = 'returned';

  select count(*) into assigned from public.office_reviews where application_id = app;
  update public.applications set status = 'for_office_review' where id = app;
  return assigned;
end $$;

revoke execute on function public.forward_to_offices(uuid), public.forwarding_blocker(uuid), public.applicable_offices(uuid) from public, anon;
grant execute on function public.forward_to_offices(uuid), public.forwarding_blocker(uuid), public.applicable_offices(uuid) to authenticated;
