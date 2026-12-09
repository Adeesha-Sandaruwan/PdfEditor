-- Run once in Supabase SQL Editor if cloud document creation reports an RLS error.
-- This keeps owner-only inserts and does not grant anonymous document access.
alter table public.shared_documents enable row level security;
grant insert, select on public.shared_documents to authenticated;

drop policy if exists "users can create owned documents" on public.shared_documents;
create policy "users can create owned documents"
  on public.shared_documents
  for insert
  to authenticated
  with check (owner_id = (select auth.uid()));
