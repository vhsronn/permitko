-- PK-20: email copies of the in-app notifications (FR-14). Every status
-- change already creates an in-app notification (log_status_change). After a
-- change, the app claims the notifications not yet emailed and sends them,
-- when an email server is configured.

alter table public.notifications add column emailed_at timestamptz;

-- Returns the application's notifications that have not been emailed, with
-- the owner's email address, and marks them emailed. Only the BPLO admin or
-- the application's owner (the people who change its status) can call it.
create function public.claim_email_notifications(app uuid)
returns table (id bigint, email text, full_name text, message text, application_id uuid)
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not (public.is_bplo_admin() or public.owns_application(app)) then
    raise exception 'Not allowed.' using errcode = '42501';
  end if;
  return query
  with claimed as (
    update public.notifications n set emailed_at = now()
    where n.application_id = app and n.emailed_at is null and n.channel = 'in_app'
    returning n.id, n.user_id, n.message, n.application_id
  )
  select c.id, u.email::text, p.full_name, c.message, c.application_id
  from claimed c
  join auth.users u on u.id = c.user_id
  left join public.profiles p on p.id = c.user_id
  order by c.id;
end $$;

revoke execute on function public.claim_email_notifications(uuid) from public, anon;
grant execute on function public.claim_email_notifications(uuid) to authenticated;
