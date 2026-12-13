-- PK-03: business rules enforced in the database, so every screen and every
-- API call follows them.

-- ---------- Who is asking ----------
-- security definer so policies can call them without recursing into RLS.

create function public.current_user_role() returns public.user_role
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid() and is_active
$$;

create function public.is_bplo_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.current_user_role() = 'bplo_admin', false)
$$;

create function public.current_office_id() returns uuid
language sql stable security definer set search_path = public as $$
  select office_id from public.profiles where id = auth.uid() and role = 'office_staff' and is_active
$$;

create function public.owns_application(app uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.applications where id = app and applicant_id = auth.uid())
$$;

create function public.assigned_to_my_office(app uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.office_reviews
    where application_id = app and office_id = public.current_office_id()
  )
$$;

-- ---------- New accounts ----------
-- Every sign-up becomes a business owner. Staff roles are given by a BPLO admin.

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, contact_number)
  values (new.id, new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'contact_number');
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Users can edit their own name and contact details, but only a BPLO admin
-- can change a role, an office assignment, or deactivate an account.
create function public.protect_profile_fields() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_bplo_admin() and (
    new.role is distinct from old.role
    or new.office_id is distinct from old.office_id
    or new.is_active is distinct from old.is_active
  ) then
    raise exception 'Only a BPLO admin can change roles, office assignments or account status.'
      using errcode = '42501';
  end if;
  return new;
end $$;

create trigger protect_profile_fields
  before update on public.profiles
  for each row execute function public.protect_profile_fields();

-- ---------- Timestamps ----------

create function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger touch_businesses before update on public.businesses
  for each row execute function public.touch_updated_at();
create trigger touch_applications before update on public.applications
  for each row execute function public.touch_updated_at();

-- ---------- Application status lifecycle ----------
-- DRAFT > SUBMITTED > UNDER_DOCUMENT_REVIEW > FOR_OFFICE_REVIEW > APPROVED
--   > FOR_PAYMENT > PAID > RELEASED, with RETURNED from either check and
-- RETURNED > SUBMITTED when the owner resubmits.

create function public.missing_requirements(app uuid) returns setof text
language sql stable security definer set search_path = public as $$
  select r.name
  from public.applications a
  join public.businesses b on b.id = a.business_id
  join public.requirements r
    on r.is_active and r.is_required
   and a.application_type = any (r.applies_to)
   and (cardinality(r.business_types) = 0 or b.business_type = any (r.business_types))
  where a.id = app
    and not exists (
      select 1 from public.application_documents d
      where d.application_id = a.id and d.requirement_id = r.id
    )
  order by r.name
$$;

create function public.check_status_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  step text := old.status::text || '>' || new.status::text;
  actor public.user_role := public.current_user_role();
  missing text;
begin
  if new.status = old.status then
    return new;
  end if;

  if step not in (
    'draft>submitted', 'returned>submitted',
    'submitted>under_document_review',
    'under_document_review>returned', 'under_document_review>for_office_review',
    'for_office_review>returned', 'for_office_review>approved',
    'approved>for_payment', 'for_payment>paid', 'paid>released'
  ) then
    raise exception 'An application cannot go from % to %.', old.status, new.status using errcode = '23514';
  end if;

  -- auth.uid() is null for trusted server code (service role or SQL editor).
  if auth.uid() is not null then
    if step in ('draft>submitted', 'returned>submitted') then
      if old.applicant_id <> auth.uid() then
        raise exception 'Only the applicant can submit this application.' using errcode = '42501';
      end if;
    elsif actor is distinct from 'bplo_admin' then
      raise exception 'Only a BPLO admin can move an application from % to %.', old.status, new.status
        using errcode = '42501';
    end if;
  end if;

  if new.status = 'submitted' then
    select string_agg(m, ', ') into missing from public.missing_requirements(new.id) as m;
    if missing is not null then
      raise exception 'Upload every required document before submitting. Missing: %.', missing
        using errcode = '23514';
    end if;
    new.submitted_at := now();
    if new.application_no is null then
      new.application_no := 'BPLO-' || to_char(now(), 'YYYY') || '-'
        || lpad(nextval('public.application_no_seq')::text, 5, '0');
    end if;
  end if;

  if new.status = 'returned' and coalesce(btrim(new.remarks), '') = '' then
    raise exception 'Add remarks that tell the owner what to fix.' using errcode = '23514';
  end if;

  return new;
end $$;

create trigger check_status_change
  before update of status on public.applications
  for each row execute function public.check_status_change();

-- New applications always start as drafts.
create function public.force_draft_on_insert() returns trigger
language plpgsql as $$
begin
  new.status := 'draft';
  new.application_no := null;
  new.submitted_at := null;
  return new;
end $$;

create trigger force_draft_on_insert
  before insert on public.applications
  for each row execute function public.force_draft_on_insert();

-- Log every status change and notify the applicant (BR-14, FR-13, FR-14).
create function public.status_label(s public.app_status) returns text
language sql immutable as $$
  select case s
    when 'draft' then 'Draft'
    when 'submitted' then 'Submitted'
    when 'under_document_review' then 'Under document review'
    when 'for_office_review' then 'For office review'
    when 'returned' then 'Returned'
    when 'approved' then 'Approved'
    when 'for_payment' then 'For payment'
    when 'paid' then 'Paid'
    when 'released' then 'Released'
  end
$$;

create function public.log_status_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.status_history (application_id, old_status, new_status, changed_by, remarks)
  values (new.id, old.status, new.status, auth.uid(),
          case when new.status = 'returned' then new.remarks end);

  insert into public.notifications (user_id, application_id, message)
  values (
    new.applicant_id, new.id,
    case new.status
      when 'returned' then 'Application ' || new.application_no || ' was returned: ' || new.remarks
      when 'for_payment' then 'Application ' || new.application_no || ' is approved. Your fees are ready to pay.'
      when 'released' then 'Your permit for application ' || new.application_no || ' is ready to download.'
      else 'Application ' || new.application_no || ' is now ' || lower(public.status_label(new.status)) || '.'
    end
  );
  return new;
end $$;

create trigger log_status_change
  after update of status on public.applications
  for each row when (old.status is distinct from new.status)
  execute function public.log_status_change();

-- ---------- Audit log (FR-21) ----------

create function public.audit_row() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  rec jsonb := to_jsonb(coalesce(new, old));
begin
  insert into public.audit_logs (user_id, action, entity, entity_id, details)
  values (auth.uid(), lower(tg_op), tg_table_name, rec ->> 'id', rec);
  return coalesce(new, old);
end $$;

create trigger audit_fee_rates after insert or update or delete on public.fee_rates
  for each row execute function public.audit_row();
create trigger audit_requirements after insert or update or delete on public.requirements
  for each row execute function public.audit_row();
create trigger audit_reviewing_offices after insert or update or delete on public.reviewing_offices
  for each row execute function public.audit_row();
create trigger audit_payments after insert or update or delete on public.payments
  for each row execute function public.audit_row();
create trigger audit_permits after insert or update or delete on public.permits
  for each row execute function public.audit_row();
create trigger audit_profiles after update of role, office_id, is_active on public.profiles
  for each row execute function public.audit_row();

-- Lets the app record events with no table change of their own, such as a login.
create function public.log_event(event text, details jsonb default null) returns void
language sql security definer set search_path = public as $$
  insert into public.audit_logs (user_id, action, entity, details)
  select auth.uid(), event, 'session', details
  where auth.uid() is not null
$$;

-- ---------- Fields only staff may set ----------
-- Named with an "a_" prefix so it runs before check_status_change.

create function public.protect_application_fields() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_bplo_admin() then
    new.application_no := old.application_no;
    new.submitted_at := old.submitted_at;
    new.applicant_id := old.applicant_id;
    new.business_id := old.business_id;
    new.remarks := old.remarks;
  end if;
  return new;
end $$;

create trigger a_protect_application_fields
  before update on public.applications
  for each row execute function public.protect_application_fields();

-- Owners upload documents; only a BPLO admin marks them accepted or rejected.
create function public.protect_document_review() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_bplo_admin() then
    if tg_op = 'INSERT' then
      new.verification_status := 'pending';
      new.verifier_remarks := null;
      new.verified_by := null;
    else
      new.verification_status := old.verification_status;
      new.verifier_remarks := old.verifier_remarks;
      new.verified_by := old.verified_by;
    end if;
  end if;
  return new;
end $$;

create trigger protect_document_review
  before insert or update on public.application_documents
  for each row execute function public.protect_document_review();

-- Office staff record their result but cannot move a review to another
-- application or office.
create function public.protect_office_review() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_bplo_admin() then
    new.application_id := old.application_id;
    new.office_id := old.office_id;
  end if;
  return new;
end $$;

create trigger protect_office_review
  before update on public.office_reviews
  for each row execute function public.protect_office_review();
