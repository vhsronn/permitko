-- PK-03: private storage bucket for uploaded requirement documents.
-- Owners upload into a folder named after their user id:
--   documents/<user id>/<application id>/<file name>

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documents', 'documents', false, 10485760, array['application/pdf', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

create policy "owners upload own documents" on storage.objects for insert to authenticated
  with check (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "owners read own documents" on storage.objects for select to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "owners delete own documents" on storage.objects for delete to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "admins read all documents" on storage.objects for select to authenticated
  using (bucket_id = 'documents' and public.is_bplo_admin());
create policy "office staff read assigned documents" on storage.objects for select to authenticated
  using (
    bucket_id = 'documents'
    and exists (
      select 1 from public.application_documents d
      where d.file_path = storage.objects.name and public.assigned_to_my_office(d.application_id)
    )
  );
