-- PK-18: resubmitting a returned application (FR-12). The owner must replace
-- every rejected document first. The application keeps its number
-- (check_status_change), and offices that returned it review it again when
-- it is forwarded (forward_to_offices).

create function public.check_resubmission() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  rejected text;
begin
  if old.status = 'returned' and new.status = 'submitted' then
    select string_agg(r.name, ', ' order by r.name) into rejected
    from public.application_documents d
    join public.requirements r on r.id = d.requirement_id
    where d.application_id = new.id and d.verification_status = 'rejected';
    if rejected is not null then
      raise exception 'Replace the rejected documents before resubmitting: %.', rejected using errcode = '23514';
    end if;
  end if;
  return new;
end $$;

-- Named so it runs after check_status_change, which checks the step itself.
create trigger d_check_resubmission
  before update of status on public.applications
  for each row execute function public.check_resubmission();
