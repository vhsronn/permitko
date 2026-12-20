-- PK-27: user account and role management by the BPLO admin (FR-19).

-- Every account with its email and last sign-in, which live in auth.users and
-- are not readable from the app otherwise. BPLO admins only.
create function public.admin_users()
returns table (
  id uuid, email text, full_name text, role public.user_role, office_id uuid, office_name text,
  "position" text, contact_number text, is_active boolean, created_at timestamptz, last_sign_in_at timestamptz,
  email_confirmed boolean
)
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_bplo_admin() then
    raise exception 'Only a BPLO admin can manage user accounts.' using errcode = '42501';
  end if;
  return query
  select p.id, u.email::text, p.full_name, p.role, p.office_id, o.office_name, p.position, p.contact_number,
         p.is_active, p.created_at, u.last_sign_in_at, u.email_confirmed_at is not null
  from public.profiles p
  join auth.users u on u.id = p.id
  left join public.reviewing_offices o on o.id = p.office_id
  order by p.is_active desc, p.role, p.full_name;
end $$;

-- The account id for an email, so an admin can make an existing account staff.
create function public.admin_user_id(account_email text) returns uuid
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_bplo_admin() then
    raise exception 'Only a BPLO admin can manage user accounts.' using errcode = '42501';
  end if;
  return (select id from auth.users where lower(email) = lower(btrim(account_email)));
end $$;

-- Safety rules for role changes: an admin cannot lock themselves out, the
-- BPLO always keeps an active admin, and only office staff have an office.
create function public.check_role_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.role <> 'office_staff' then
    new.office_id := null;
  end if;
  if auth.uid() is null then
    return new;
  end if;
  if new.id = auth.uid() and (new.role <> 'bplo_admin' or not new.is_active) and old.role = 'bplo_admin' then
    raise exception 'You cannot remove your own admin access or deactivate your own account.' using errcode = '23514';
  end if;
  if old.role = 'bplo_admin' and old.is_active and (new.role <> 'bplo_admin' or not new.is_active)
     and not exists (select 1 from public.profiles where role = 'bplo_admin' and is_active and id <> new.id) then
    raise exception 'Keep at least one active BPLO admin.' using errcode = '23514';
  end if;
  if new.role = 'office_staff' and new.office_id is null then
    raise exception 'Choose the office this staff member belongs to.' using errcode = '23514';
  end if;
  return new;
end $$;

-- Named with a "z_" prefix so it runs after protect_profile_fields.
create trigger z_check_role_change
  before update on public.profiles
  for each row execute function public.check_role_change();

revoke execute on function public.admin_users(), public.admin_user_id(text) from public, anon;
grant execute on function public.admin_users(), public.admin_user_id(text) to authenticated;
