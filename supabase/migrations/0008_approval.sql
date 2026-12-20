-- PK-17: the BPLO's final decision (FR-11). An application is approved only
-- when every reviewing office has approved it. Returning it needs remarks
-- (already enforced by check_status_change).

create function public.check_approval() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  waiting int;
  returned int;
begin
  if new.status = 'approved' and old.status is distinct from 'approved' then
    select count(*) filter (where result = 'pending'), count(*) filter (where result = 'returned')
      into waiting, returned
    from public.office_reviews where application_id = new.id;
    if not exists (select 1 from public.office_reviews where application_id = new.id) then
      raise exception 'Forward the application to the reviewing offices before approving it.' using errcode = '23514';
    end if;
    if returned > 0 then
      raise exception 'An office returned this application. Return it to the owner with remarks instead.' using errcode = '23514';
    end if;
    if waiting > 0 then
      raise exception 'Wait until every reviewing office has recorded its result. % still %.',
        waiting, case when waiting = 1 then 'has not' else 'have not' end using errcode = '23514';
    end if;
  end if;
  return new;
end $$;

-- Named so it runs after check_status_change, which checks the step itself.
create trigger d_check_approval
  before update of status on public.applications
  for each row execute function public.check_approval();
