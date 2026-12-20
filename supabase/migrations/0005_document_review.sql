-- PK-14: rules for the BPLO admin's document check (FR-08, BR-03).
-- A document is accepted or rejected only while its application is under
-- document review, a rejection must say what is wrong, and the admin who
-- decided is recorded.

create function public.check_document_review() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  app_status public.app_status;
begin
  if new.verification_status is not distinct from old.verification_status
     and new.verifier_remarks is not distinct from old.verifier_remarks then
    return new;
  end if;

  select status into app_status from public.applications where id = new.application_id;
  if auth.uid() is not null and app_status <> 'under_document_review' then
    raise exception 'Documents can only be checked while the application is under document review.'
      using errcode = '23514';
  end if;

  if new.verification_status = 'rejected' and coalesce(btrim(new.verifier_remarks), '') = '' then
    raise exception 'Say why the document is rejected, so the owner knows what to fix.' using errcode = '23514';
  end if;
  if new.verification_status = 'accepted' then
    new.verifier_remarks := null;
  end if;
  if new.verification_status = 'pending' then
    new.verifier_remarks := null;
    new.verified_by := null;
  else
    new.verified_by := coalesce(auth.uid(), new.verified_by);
  end if;
  return new;
end $$;

-- Named with a "z_" prefix so it runs after protect_document_review, which
-- undoes any change an owner tries to make to these fields.
create trigger z_check_document_review
  before update on public.application_documents
  for each row execute function public.check_document_review();
