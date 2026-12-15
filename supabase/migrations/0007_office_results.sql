-- PK-16: rules for the reviewing offices' results (FR-10, BR-05).
-- Office staff record Approved or Returned for their own office, with the
-- inspection date, only while the application is with the offices. A return
-- must say what to fix. The reviewer and time are recorded.

create function public.check_office_result() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- Trusted server code, and a BPLO admin resetting a result to pending when an
  -- application is forwarded again (PK-15), are not office results.
  if auth.uid() is null or (new.result = 'pending' and public.is_bplo_admin()) then
    return new;
  end if;

  if (select status from public.applications where id = new.application_id) <> 'for_office_review' then
    raise exception 'Results can only be recorded while the application is with the reviewing offices.'
      using errcode = '23514';
  end if;

  if not public.is_bplo_admin() then
    if new.result = 'pending' then
      raise exception 'Choose Approved or Returned.' using errcode = '23514';
    end if;
    if new.inspection_date is null then
      raise exception 'Enter the inspection date.' using errcode = '23514';
    end if;
    if new.inspection_date > (now() at time zone 'Asia/Manila')::date then
      raise exception 'The inspection date cannot be in the future.' using errcode = '23514';
    end if;
  end if;

  if new.result = 'returned' and coalesce(btrim(new.remarks), '') = '' then
    raise exception 'Say what the owner must fix before the office can approve.' using errcode = '23514';
  end if;

  if new.result <> 'pending' then
    new.reviewer_id := auth.uid();
    new.reviewed_at := now();
  end if;
  return new;
end $$;

-- Named with a "z_" prefix so it runs after protect_office_review.
create trigger z_check_office_result
  before update on public.office_reviews
  for each row execute function public.check_office_result();
