-- PK-04: starting data for reviewing offices, requirements and fee rates.
-- Safe to run more than once.

insert into public.reviewing_offices (office_name) values
  ('Zoning'), ('Fire (BFP)'), ('Sanitary / Health'), ('Barangay')
on conflict (office_name) do nothing;

insert into public.requirements (name, description, applies_to)
select v.name, v.description, v.applies_to::public.app_type[]
from (values
  ('DTI business name registration', 'Certificate of business name registration from DTI (or SEC or CDA registration for corporations and cooperatives).', '{new}'),
  ('Barangay business clearance', 'Clearance from the barangay where the business is located.', '{new,renewal}'),
  ('Contract of lease or land title', 'Proof of the right to use the business location.', '{new}'),
  ('Community tax certificate (cedula)', 'Cedula for the current year.', '{new,renewal}'),
  ('Fire extinguisher service certificate', 'Service certificate dated within the last 12 months.', '{new,renewal}'),
  ('Previous business permit', 'The permit from the previous year.', '{renewal}'),
  ('Declaration of gross sales', 'Gross sales or receipts for the previous year, used to compute the business tax.', '{renewal}')
) as v (name, description, applies_to)
where not exists (select 1 from public.requirements r where r.name = v.name);

insert into public.fee_rates (fee_name, fee_type, business_type, rate_value, effective_year)
select v.fee_name, v.fee_type::public.fee_type, v.business_type, v.rate_value, 2026
from (values
  ('Mayor''s permit fee', 'fixed', null, 1500.00),
  ('Business tax', 'percent_of_capital', 'Services', 0.70),
  ('Business tax', 'percent_of_gross_sales', 'Retail', 1.00),
  ('Garbage fee', 'fixed', null, 300.00),
  ('Sanitary inspection fee', 'fixed', null, 200.00),
  ('Barangay clearance fee', 'fixed', null, 500.00),
  ('Fire safety inspection fee', 'percent_of_fees', null, 15.00)
) as v (fee_name, fee_type, business_type, rate_value)
where not exists (
  select 1 from public.fee_rates f
  where f.fee_name = v.fee_name and f.business_type is not distinct from v.business_type and f.effective_year = 2026
);
