-- PK-29: fee and tax rate settings (FR-19, BR-13). Validation for every rate,
-- however it is entered, and copying a year's rates to the next year.

create function public.check_fee_rate() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.fee_name := btrim(new.fee_name);
  if new.fee_name = '' then
    raise exception 'Enter the fee name.' using errcode = '23514';
  end if;
  if new.fee_type <> 'fixed' and new.rate_value > 100 then
    raise exception 'A percent rate cannot be more than 100%%.' using errcode = '23514';
  end if;
  if new.min_amount is not null and new.max_amount is not null and new.min_amount > new.max_amount then
    raise exception 'The minimum amount cannot be more than the maximum.' using errcode = '23514';
  end if;
  if coalesce(new.min_amount, 0) < 0 or coalesce(new.max_amount, 0) < 0 then
    raise exception 'Amounts cannot be negative.' using errcode = '23514';
  end if;
  if new.effective_year < 2000 or new.effective_year > 2100 then
    raise exception 'Enter a year between 2000 and 2100.' using errcode = '23514';
  end if;
  -- One active rate per fee, business type and year, so an assessment never
  -- has two rates to choose from.
  if new.is_active and exists (
    select 1 from public.fee_rates f
    where f.id <> new.id and f.is_active and lower(f.fee_name) = lower(new.fee_name)
      and f.business_type is not distinct from new.business_type and f.effective_year = new.effective_year
  ) then
    raise exception '% already has an active rate for % in %. Edit that one, or turn it off first.',
      new.fee_name, coalesce(new.business_type, 'every business type'), new.effective_year using errcode = '23514';
  end if;
  return new;
end $$;

create trigger check_fee_rate
  before insert or update on public.fee_rates
  for each row execute function public.check_fee_rate();

-- Copies the active rates of one year to another, skipping fees the target
-- year already has. Returns how many were copied. BPLO admins only.
create function public.copy_fee_rates(from_year int, to_year int) returns int
language plpgsql security definer set search_path = public as $$
declare
  copied int;
begin
  if auth.uid() is not null and not public.is_bplo_admin() then
    raise exception 'Only a BPLO admin can change fee rates.' using errcode = '42501';
  end if;
  insert into public.fee_rates (fee_name, fee_type, business_type, rate_value, min_amount, max_amount, effective_year, is_active)
  select f.fee_name, f.fee_type, f.business_type, f.rate_value, f.min_amount, f.max_amount, to_year, true
  from public.fee_rates f
  where f.effective_year = from_year and f.is_active
    and not exists (
      select 1 from public.fee_rates t
      where t.effective_year = to_year and t.is_active and lower(t.fee_name) = lower(f.fee_name)
        and t.business_type is not distinct from f.business_type
    );
  get diagnostics copied = row_count;
  return copied;
end $$;

revoke execute on function public.copy_fee_rates(int, int) from public, anon;
grant execute on function public.copy_fee_rates(int, int) to authenticated;
