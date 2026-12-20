-- PK-32: reports for a date range (FR-20, UC-22, UC-31). One function so the
-- report page and the PDF always show the same numbers. BPLO admins only.
--   applications  received in the range (first submitted), by current status
--   businesses    those applications by business type and by barangay
--   collections   payments made in the range, by business type
--   processing    permits released in the range: days from first submission

create function public.report_summary(date_from date, date_to date) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  result jsonb;
begin
  if auth.uid() is not null and not public.is_bplo_admin() then
    raise exception 'Only a BPLO admin can see reports.' using errcode = '42501';
  end if;
  if date_from > date_to then
    raise exception 'The start date must be on or before the end date.' using errcode = '23514';
  end if;

  with received as (
    select a.id, a.status, a.application_type, b.business_type, b.barangay,
           (select min(h.changed_at) from public.status_history h where h.application_id = a.id and h.new_status = 'submitted') as first_submitted
    from public.applications a join public.businesses b on b.id = a.business_id
    where a.status <> 'draft'
  ), in_range as (
    select * from received
    where (first_submitted at time zone 'Asia/Manila')::date between date_from and date_to
  ), paid as (
    select p.amount_paid, b.business_type
    from public.payments p
    join public.applications a on a.id = p.application_id
    join public.businesses b on b.id = a.business_id
    where p.payment_date between date_from and date_to
  ), released as (
    select pm.issue_date, r.first_submitted
    from public.permits pm join received r on r.id = pm.application_id
    where pm.issue_date between date_from and date_to and r.first_submitted is not null
  ), days as (
    select greatest(pm.issue_date - (pm.first_submitted at time zone 'Asia/Manila')::date, 0) as d from released pm
  )
  select jsonb_build_object(
    'from', date_from, 'to', date_to,
    'received', (select count(*) from in_range),
    'new', (select count(*) from in_range where application_type = 'new'),
    'renewal', (select count(*) from in_range where application_type = 'renewal'),
    'by_status', coalesce((select jsonb_object_agg(status, n) from (select status, count(*) n from in_range group by status) s), '{}'),
    'by_type', coalesce((select jsonb_agg(jsonb_build_object('name', business_type, 'applications', n, 'released', rel) order by n desc, business_type)
                         from (select business_type, count(*) n, count(*) filter (where status = 'released') rel from in_range group by business_type) t), '[]'),
    'by_barangay', coalesce((select jsonb_agg(jsonb_build_object('name', barangay, 'applications', n, 'released', rel) order by n desc, barangay)
                         from (select barangay, count(*) n, count(*) filter (where status = 'released') rel from in_range group by barangay) t), '[]'),
    'collections', jsonb_build_object(
      'total', coalesce((select sum(amount_paid) from paid), 0),
      'payments', (select count(*) from paid),
      'by_type', coalesce((select jsonb_agg(jsonb_build_object('name', business_type, 'amount', amt, 'payments', n) order by amt desc)
                           from (select business_type, sum(amount_paid) amt, count(*) n from paid group by business_type) t), '[]')
    ),
    'processing', jsonb_build_object(
      'released', (select count(*) from days),
      'average_days', (select round(avg(d)::numeric, 1) from days),
      'fastest_days', (select min(d) from days),
      'slowest_days', (select max(d) from days)
    )
  ) into result;
  return result;
end $$;

revoke execute on function public.report_summary(date, date) from public, anon;
grant execute on function public.report_summary(date, date) to authenticated;
