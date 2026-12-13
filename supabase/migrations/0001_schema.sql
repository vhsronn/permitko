-- PK-03: PermitKo database schema, from the Class Diagram.
-- User, BusinessOwner, BPLOAdmin and ReviewingOfficeStaff share one
-- profiles table (one row per Supabase auth user) with a role column.

create type public.user_role as enum ('business_owner', 'bplo_admin', 'office_staff');
create type public.app_type as enum ('new', 'renewal');
create type public.app_status as enum (
  'draft', 'submitted', 'under_document_review', 'for_office_review',
  'returned', 'approved', 'for_payment', 'paid', 'released'
);
create type public.doc_status as enum ('pending', 'accepted', 'rejected');
create type public.review_result as enum ('pending', 'approved', 'returned');
create type public.permit_status as enum ('active', 'expired');
create type public.fee_type as enum ('fixed', 'percent_of_capital', 'percent_of_gross_sales', 'percent_of_fees');

create table public.reviewing_offices (
  id uuid primary key default gen_random_uuid(),
  office_name text not null unique,
  business_types text[] not null default '{}',   -- empty means every business type
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null default 'business_owner',
  full_name text,
  contact_number text,
  -- business owner details
  address text,
  valid_id_type text,
  valid_id_number text,
  -- staff details
  position text,
  office_id uuid references public.reviewing_offices (id),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint office_staff_has_office check (role <> 'office_staff' or office_id is not null)
);

create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  business_name text not null,
  trade_name text,
  business_type text not null,
  line_of_business text,
  address text not null,
  barangay text not null,
  tin text,
  dti_sec_number text,
  capital_investment numeric(14, 2) check (capital_investment >= 0),
  gross_sales numeric(14, 2) check (gross_sales >= 0),
  floor_area numeric(10, 2) check (floor_area >= 0),
  number_of_employees integer check (number_of_employees >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.requirements (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  applies_to public.app_type[] not null default '{new,renewal}',
  business_types text[] not null default '{}',   -- empty means every business type
  is_required boolean not null default true,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.fee_rates (
  id uuid primary key default gen_random_uuid(),
  fee_name text not null,
  fee_type public.fee_type not null,
  business_type text,                            -- null means every business type
  rate_value numeric(14, 4) not null check (rate_value >= 0),  -- an amount for fixed fees, a percent otherwise
  min_amount numeric(14, 2),
  max_amount numeric(14, 2),
  effective_year integer not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.permits (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id),
  application_id uuid unique,                    -- foreign key added after applications exists
  permit_no text not null unique,
  reference_no text not null unique,
  issue_date date not null default current_date,
  expiry_date date not null,
  status public.permit_status not null default 'active',
  created_at timestamptz not null default now()
);

create table public.applications (
  id uuid primary key default gen_random_uuid(),
  application_no text unique,                    -- set on first submit, kept on resubmit
  business_id uuid not null references public.businesses (id) on delete cascade,
  applicant_id uuid not null references public.profiles (id),
  application_type public.app_type not null,
  status public.app_status not null default 'draft',
  previous_permit_id uuid references public.permits (id),
  gross_sales_declared numeric(14, 2) check (gross_sales_declared >= 0),
  remarks text,
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint renewal_needs_previous_permit check (application_type = 'new' or previous_permit_id is not null)
);

alter table public.permits
  add constraint permits_application_id_fkey foreign key (application_id) references public.applications (id);

create table public.application_documents (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications (id) on delete cascade,
  requirement_id uuid not null references public.requirements (id),
  file_name text not null,
  file_path text not null,                       -- path in the "documents" storage bucket
  file_type text not null check (file_type in ('application/pdf', 'image/jpeg', 'image/png')),
  uploaded_at timestamptz not null default now(),
  verification_status public.doc_status not null default 'pending',
  verifier_remarks text,
  verified_by uuid references public.profiles (id),
  unique (application_id, requirement_id)
);

create table public.office_reviews (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications (id) on delete cascade,
  office_id uuid not null references public.reviewing_offices (id),
  reviewer_id uuid references public.profiles (id),
  result public.review_result not null default 'pending',
  remarks text,
  inspection_date date,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (application_id, office_id)
);

create table public.assessments (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null unique references public.applications (id) on delete cascade,
  breakdown jsonb not null default '[]',         -- [{ "fee": "...", "amount": 0 }]
  total_amount numeric(14, 2) not null check (total_amount >= 0),
  computed_at timestamptz not null default now()
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null unique references public.applications (id),
  amount_paid numeric(14, 2) not null check (amount_paid > 0),
  payment_channel text not null default 'City Treasurer''s Office',
  or_number text not null unique,
  payment_date date not null,
  recorded_by uuid not null references public.profiles (id),
  recorded_at timestamptz not null default now()
);

create table public.receipts (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null unique references public.payments (id),
  receipt_no text not null unique,
  issued_at timestamptz not null default now()
);

create table public.status_history (
  id bigint generated always as identity primary key,
  application_id uuid not null references public.applications (id) on delete cascade,
  old_status public.app_status,
  new_status public.app_status not null,
  changed_by uuid references public.profiles (id),
  remarks text,
  changed_at timestamptz not null default now()
);

create table public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  application_id uuid references public.applications (id) on delete cascade,
  message text not null,
  channel text not null default 'in_app' check (channel in ('in_app', 'email')),
  is_read boolean not null default false,
  sent_at timestamptz not null default now()
);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  user_id uuid references public.profiles (id) on delete set null,
  action text not null,
  entity text not null,
  entity_id text,
  details jsonb,
  created_at timestamptz not null default now()
);

create index on public.businesses (owner_id);
create index on public.applications (applicant_id);
create index on public.applications (business_id);
create index on public.applications (status);
create index on public.application_documents (application_id);
create index on public.office_reviews (office_id);
create index on public.status_history (application_id);
create index on public.notifications (user_id, is_read);
create index on public.audit_logs (created_at desc);

create sequence public.application_no_seq;
create sequence public.permit_no_seq;
create sequence public.receipt_no_seq;
