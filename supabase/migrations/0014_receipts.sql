-- PK-24: a receipt is generated for every recorded payment (FR-17), and the
-- application moves to PAID in the same step. Receipt numbers look like
-- RCPT-2026-00001 and are never reused.

create function public.issue_receipt() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.receipts (payment_id, receipt_no)
  values (new.id, 'RCPT-' || to_char(now() at time zone 'Asia/Manila', 'YYYY') || '-'
                  || lpad(nextval('public.receipt_no_seq')::text, 5, '0'));
  update public.applications set status = 'paid' where id = new.application_id;
  return new;
end $$;

create trigger issue_receipt
  after insert on public.payments
  for each row execute function public.issue_receipt();

-- Receipts are created only by the trigger above and never changed.
create function public.lock_receipt() returns trigger
language plpgsql as $$
begin
  if auth.uid() is not null then
    raise exception 'Receipts are issued by the system and cannot be changed.' using errcode = '42501';
  end if;
  return coalesce(new, old);
end $$;

create trigger lock_receipt
  before insert or update or delete on public.receipts
  for each row when (pg_trigger_depth() = 0)
  execute function public.lock_receipt();
