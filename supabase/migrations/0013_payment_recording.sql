-- PK-23: recording a payment made at the City Treasurer's Office (FR-16,
-- BR-09). Only for an application that is For payment, the amount must equal
-- the assessed total, the payment date cannot be in the future, and the OR
-- number is required. The admin who recorded it is saved.

create function public.check_payment() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  app_status public.app_status;
  due numeric;
begin
  select status into app_status from public.applications where id = new.application_id;
  if app_status is distinct from 'for_payment' then
    raise exception 'A payment can only be recorded for an application that is For payment.' using errcode = '23514';
  end if;

  select total_amount into due from public.assessments where application_id = new.application_id;
  if due is null then
    raise exception 'Assess the fees before recording a payment.' using errcode = '23514';
  end if;
  if round(new.amount_paid, 2) <> round(due, 2) then
    raise exception 'The amount must equal the assessed total of PHP %.', to_char(due, 'FM999,999,999,990.00') using errcode = '23514';
  end if;

  new.or_number := upper(btrim(new.or_number));
  if new.or_number = '' then
    raise exception 'Enter the official receipt (OR) number.' using errcode = '23514';
  end if;
  if new.payment_date > (now() at time zone 'Asia/Manila')::date then
    raise exception 'The payment date cannot be in the future.' using errcode = '23514';
  end if;
  if coalesce(btrim(new.payment_channel), '') = '' then
    new.payment_channel := 'City Treasurer''s Office';
  end if;

  if auth.uid() is not null then
    new.recorded_by := auth.uid();
  end if;
  new.recorded_at := now();
  return new;
end $$;

create trigger check_payment
  before insert on public.payments
  for each row execute function public.check_payment();

-- A recorded payment is final: it is not edited or removed from the app.
create function public.lock_payment() returns trigger
language plpgsql as $$
begin
  if auth.uid() is not null then
    raise exception 'A recorded payment cannot be changed or removed.' using errcode = '42501';
  end if;
  return coalesce(new, old);
end $$;

create trigger lock_payment
  before update or delete on public.payments
  for each row execute function public.lock_payment();
