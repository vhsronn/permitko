-- PK-21: fee and tax computation from the fee rates (FR-15, BR-06, BR-07,
-- BR-08, BR-13). Runs only after approval, and moves the application to
-- FOR_PAYMENT.
--
-- How each fee rate is applied, for the rates of the current year that are
-- active and either for every business type or for this one (a rate for the
-- business type replaces a general rate with the same fee name):
--   fixed                   the rate value is the amount
--   percent_of_capital,     business tax: the rate value is a percent of the
--   percent_of_gross_sales  declared capital (new) or last year's gross
--                           sales (renewal)
--   percent_of_fees         a percent of the total of all the other fees
-- min_amount and max_amount, when set, limit each fee. Amounts are rounded to
-- the centavo.

create function public.compute_assessment(app uuid) returns numeric
language plpgsql security definer set search_path = public as $$
declare
  a record;
  yr int := extract(year from now() at time zone 'Asia/Manila');
  base numeric;
  base_label text;
  r record;
  amt numeric;
  items jsonb := '[]';
  subtotal numeric := 0;
  total numeric;
begin
  if auth.uid() is not null and not public.is_bplo_admin() then
    raise exception 'Only a BPLO admin can assess fees.' using errcode = '42501';
  end if;

  select ap.id, ap.status, ap.application_type, ap.gross_sales_declared, b.business_type, b.capital_investment
    into a
  from public.applications ap join public.businesses b on b.id = ap.business_id
  where ap.id = app;
  if a.id is null then
    raise exception 'Application not found.' using errcode = '23514';
  end if;
  if a.status <> 'approved' then
    raise exception 'Fees are assessed only after the application is approved.' using errcode = '23514';
  end if;

  if a.application_type = 'new' then
    base := coalesce(a.capital_investment, 0); base_label := 'declared capital';
  else
    base := coalesce(a.gross_sales_declared, 0); base_label := 'last year''s gross sales';
  end if;

  if not exists (select 1 from public.fee_rates where effective_year = yr and is_active) then
    raise exception 'No fee rates are set for %. Add them under Fees and tax rates.', yr using errcode = '23514';
  end if;

  -- Fixed fees and business tax first; percent-of-fees after, on their total.
  for r in
    select distinct on (f.fee_name) f.*
    from public.fee_rates f
    where f.effective_year = yr and f.is_active
      and (f.business_type is null or f.business_type = a.business_type)
      and f.fee_type <> 'percent_of_fees'
    order by f.fee_name, (f.business_type is null), f.created_at desc
  loop
    if r.fee_type = 'fixed' then
      amt := r.rate_value;
    else
      amt := base * r.rate_value / 100;
    end if;
    amt := round(least(greatest(amt, coalesce(r.min_amount, amt)), coalesce(r.max_amount, amt)), 2);
    subtotal := subtotal + amt;
    items := items || jsonb_build_object(
      'fee', r.fee_name, 'amount', amt,
      'basis', case when r.fee_type = 'fixed' then 'Fixed'
                    else trim(to_char(r.rate_value, 'FM999990.00')) || '% of ' || base_label || ' (PHP ' || to_char(base, 'FM999,999,999,990.00') || ')' end);
  end loop;

  total := subtotal;
  for r in
    select distinct on (f.fee_name) f.*
    from public.fee_rates f
    where f.effective_year = yr and f.is_active
      and (f.business_type is null or f.business_type = a.business_type)
      and f.fee_type = 'percent_of_fees'
    order by f.fee_name, (f.business_type is null), f.created_at desc
  loop
    amt := subtotal * r.rate_value / 100;
    amt := round(least(greatest(amt, coalesce(r.min_amount, amt)), coalesce(r.max_amount, amt)), 2);
    total := total + amt;
    items := items || jsonb_build_object('fee', r.fee_name, 'amount', amt,
      'basis', trim(to_char(r.rate_value, 'FM999990.00')) || '% of the fees above');
  end loop;

  insert into public.assessments (application_id, breakdown, total_amount, computed_at)
  values (app, items, total, now())
  on conflict (application_id) do update
    set breakdown = excluded.breakdown, total_amount = excluded.total_amount, computed_at = excluded.computed_at;

  update public.applications set status = 'for_payment' where id = app;
  return total;
end $$;

-- The database refuses FOR_PAYMENT without an assessment, however it is done.
create function public.check_for_payment() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'for_payment' and old.status is distinct from 'for_payment'
     and not exists (select 1 from public.assessments where application_id = new.id) then
    raise exception 'Assess the fees before asking the owner to pay.' using errcode = '23514';
  end if;
  return new;
end $$;

create trigger d_check_for_payment
  before update of status on public.applications
  for each row execute function public.check_for_payment();

revoke execute on function public.compute_assessment(uuid) from public, anon;
grant execute on function public.compute_assessment(uuid) to authenticated;
