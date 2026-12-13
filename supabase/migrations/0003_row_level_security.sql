-- PK-03: Row Level Security. Business owners see only their own records,
-- reviewing office staff see only applications assigned to their office,
-- and BPLO admins see everything.

alter table public.profiles enable row level security;
alter table public.reviewing_offices enable row level security;
alter table public.businesses enable row level security;
alter table public.requirements enable row level security;
alter table public.fee_rates enable row level security;
alter table public.applications enable row level security;
alter table public.application_documents enable row level security;
alter table public.office_reviews enable row level security;
alter table public.assessments enable row level security;
alter table public.payments enable row level security;
alter table public.receipts enable row level security;
alter table public.permits enable row level security;
alter table public.status_history enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_logs enable row level security;

grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on all functions in schema public to authenticated;

-- profiles
create policy "read own profile" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_bplo_admin());
create policy "office staff read applicant profiles" on public.profiles for select to authenticated
  using (exists (
    select 1 from public.applications a
    where a.applicant_id = profiles.id and public.assigned_to_my_office(a.id)
  ));
create policy "update own profile" on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_bplo_admin())
  with check (id = auth.uid() or public.is_bplo_admin());

-- settings readable by every signed-in user, changed only by BPLO admins
create policy "read offices" on public.reviewing_offices for select to authenticated using (true);
create policy "admins manage offices" on public.reviewing_offices for all to authenticated
  using (public.is_bplo_admin()) with check (public.is_bplo_admin());
create policy "read requirements" on public.requirements for select to authenticated using (true);
create policy "admins manage requirements" on public.requirements for all to authenticated
  using (public.is_bplo_admin()) with check (public.is_bplo_admin());
create policy "read fee rates" on public.fee_rates for select to authenticated using (true);
create policy "admins manage fee rates" on public.fee_rates for all to authenticated
  using (public.is_bplo_admin()) with check (public.is_bplo_admin());

-- businesses
create policy "owners manage own businesses" on public.businesses for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "admins read businesses" on public.businesses for select to authenticated
  using (public.is_bplo_admin());
create policy "office staff read assigned businesses" on public.businesses for select to authenticated
  using (exists (
    select 1 from public.applications a
    where a.business_id = businesses.id and public.assigned_to_my_office(a.id)
  ));

-- applications
create policy "owners read own applications" on public.applications for select to authenticated
  using (applicant_id = auth.uid());
create policy "owners create applications for own businesses" on public.applications for insert to authenticated
  with check (
    applicant_id = auth.uid()
    and exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid())
  );
create policy "owners edit own drafts and returned applications" on public.applications for update to authenticated
  using (applicant_id = auth.uid() and status in ('draft', 'returned'))
  with check (applicant_id = auth.uid());
create policy "owners delete own drafts" on public.applications for delete to authenticated
  using (applicant_id = auth.uid() and status = 'draft');
create policy "admins manage applications" on public.applications for all to authenticated
  using (public.is_bplo_admin()) with check (public.is_bplo_admin());
create policy "office staff read assigned applications" on public.applications for select to authenticated
  using (public.assigned_to_my_office(id));

-- application documents
create policy "owners read own documents" on public.application_documents for select to authenticated
  using (public.owns_application(application_id));
create policy "owners add documents while editing" on public.application_documents for insert to authenticated
  with check (exists (
    select 1 from public.applications a
    where a.id = application_id and a.applicant_id = auth.uid() and a.status in ('draft', 'returned')
  ));
create policy "owners replace documents while editing" on public.application_documents for delete to authenticated
  using (exists (
    select 1 from public.applications a
    where a.id = application_id and a.applicant_id = auth.uid() and a.status in ('draft', 'returned')
  ));
create policy "admins manage documents" on public.application_documents for all to authenticated
  using (public.is_bplo_admin()) with check (public.is_bplo_admin());
create policy "office staff read assigned documents" on public.application_documents for select to authenticated
  using (public.assigned_to_my_office(application_id));

-- office reviews
create policy "owners read reviews of own applications" on public.office_reviews for select to authenticated
  using (public.owns_application(application_id));
create policy "admins manage reviews" on public.office_reviews for all to authenticated
  using (public.is_bplo_admin()) with check (public.is_bplo_admin());
create policy "office staff read own office reviews" on public.office_reviews for select to authenticated
  using (office_id = public.current_office_id());
create policy "office staff record own office results" on public.office_reviews for update to authenticated
  using (office_id = public.current_office_id())
  with check (office_id = public.current_office_id() and reviewer_id = auth.uid());

-- fees, payments, receipts, permits
create policy "owners read own assessments" on public.assessments for select to authenticated
  using (public.owns_application(application_id));
create policy "admins manage assessments" on public.assessments for all to authenticated
  using (public.is_bplo_admin()) with check (public.is_bplo_admin());
create policy "owners read own payments" on public.payments for select to authenticated
  using (public.owns_application(application_id));
create policy "admins manage payments" on public.payments for all to authenticated
  using (public.is_bplo_admin()) with check (public.is_bplo_admin());
create policy "owners read own receipts" on public.receipts for select to authenticated
  using (exists (select 1 from public.payments p where p.id = payment_id and public.owns_application(p.application_id)));
create policy "admins manage receipts" on public.receipts for all to authenticated
  using (public.is_bplo_admin()) with check (public.is_bplo_admin());
create policy "owners read own permits" on public.permits for select to authenticated
  using (exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid()));
create policy "admins manage permits" on public.permits for all to authenticated
  using (public.is_bplo_admin()) with check (public.is_bplo_admin());

-- history, notifications and the audit log are written by triggers only
create policy "read history of visible applications" on public.status_history for select to authenticated
  using (public.owns_application(application_id) or public.is_bplo_admin() or public.assigned_to_my_office(application_id));
create policy "read own notifications" on public.notifications for select to authenticated
  using (user_id = auth.uid());
create policy "mark own notifications read" on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "admins read audit log" on public.audit_logs for select to authenticated
  using (public.is_bplo_admin());
revoke insert, update, delete on public.status_history, public.audit_logs from authenticated;
revoke insert, delete on public.notifications from authenticated;
