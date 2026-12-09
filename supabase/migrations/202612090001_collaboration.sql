-- Apply in the Supabase SQL editor or with `supabase db push`.
create extension if not exists pgcrypto;

create table if not exists public.shared_documents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 240),
  storage_path text not null unique,
  annotations jsonb not null default '[]'::jsonb check (jsonb_typeof(annotations) = 'array'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.document_collaborators (
  document_id uuid not null references public.shared_documents(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('editor', 'commenter', 'viewer')),
  added_at timestamptz not null default now(),
  primary key (document_id, user_id)
);

create table if not exists public.shared_document_comments (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.shared_documents(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  page_number integer check (page_number is null or page_number > 0),
  body text not null check (char_length(body) between 1 and 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.document_invites (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.shared_documents(id) on delete cascade,
  invited_email text not null,
  role text not null check (role in ('editor', 'commenter', 'viewer')),
  token_hash text not null unique,
  expires_at timestamptz not null default now() + interval '7 days',
  created_at timestamptz not null default now()
);

create index if not exists collaborators_user_idx on public.document_collaborators(user_id);
create index if not exists comments_document_created_idx on public.shared_document_comments(document_id, created_at);
create index if not exists invites_document_idx on public.document_invites(document_id);

create or replace function public.can_access_document(target_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.shared_documents d where d.id = target_id and d.owner_id = (select auth.uid())
    union all
    select 1 from public.document_collaborators c where c.document_id = target_id and c.user_id = (select auth.uid())
  );
$$;

create or replace function public.can_edit_document(target_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.shared_documents d where d.id = target_id and d.owner_id = (select auth.uid()))
  or exists (select 1 from public.document_collaborators c where c.document_id = target_id and c.user_id = (select auth.uid()) and c.role = 'editor');
$$;

alter table public.shared_documents enable row level security;
alter table public.document_collaborators enable row level security;
alter table public.shared_document_comments enable row level security;
alter table public.document_invites enable row level security;

create policy "document members can read shared documents" on public.shared_documents for select to authenticated using (public.can_access_document(id));
create policy "users can create owned documents" on public.shared_documents for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "owners can update shared document metadata" on public.shared_documents for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "owners can delete shared documents" on public.shared_documents for delete to authenticated using (owner_id = (select auth.uid()));

create policy "members can read collaborator list" on public.document_collaborators for select to authenticated using (public.can_access_document(document_id));
create policy "owners manage collaborators" on public.document_collaborators for all to authenticated using (exists (select 1 from public.shared_documents d where d.id = document_id and d.owner_id = (select auth.uid()))) with check (exists (select 1 from public.shared_documents d where d.id = document_id and d.owner_id = (select auth.uid())));

create policy "members can read comments" on public.shared_document_comments for select to authenticated using (public.can_access_document(document_id));
create policy "members can comment" on public.shared_document_comments for insert to authenticated with check (
  author_id = (select auth.uid())
  and public.can_access_document(document_id)
  and (exists (select 1 from public.document_collaborators c where c.document_id = document_id and c.user_id = (select auth.uid()) and c.role in ('editor', 'commenter'))
    or exists (select 1 from public.shared_documents d where d.id = document_id and d.owner_id = (select auth.uid())))
);
create policy "authors can edit or remove comments" on public.shared_document_comments for update to authenticated
  using (author_id = (select auth.uid()) and public.can_access_document(document_id))
  with check (author_id = (select auth.uid()) and public.can_access_document(document_id));
create policy "authors can delete comments" on public.shared_document_comments for delete to authenticated using (author_id = (select auth.uid()));

create policy "owners can manage invites" on public.document_invites for all to authenticated using (exists (select 1 from public.shared_documents d where d.id = document_id and d.owner_id = (select auth.uid()))) with check (exists (select 1 from public.shared_documents d where d.id = document_id and d.owner_id = (select auth.uid())));

create or replace function public.create_document_invite(target_id uuid, target_email text, target_role text default 'editor')
returns table (invite_token text, invite_expires_at timestamptz)
language plpgsql security definer set search_path = '' as $$
declare raw_token text;
begin
  if not exists (select 1 from public.shared_documents d where d.id = target_id and d.owner_id = (select auth.uid())) then
    raise exception 'Only the document owner can invite collaborators';
  end if;
  if lower(trim(target_email)) !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then raise exception 'Enter a valid email address'; end if;
  if target_role not in ('editor', 'commenter', 'viewer') then raise exception 'Invalid collaborator role'; end if;
  raw_token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into public.document_invites(document_id, invited_email, role, token_hash)
    values (target_id, lower(trim(target_email)), target_role, encode(extensions.digest(raw_token, 'sha256'), 'hex'));
  return query select raw_token, now() + interval '7 days';
end;
$$;

create or replace function public.accept_document_invite(invite_token text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare invitation public.document_invites%rowtype;
begin
  if (select auth.uid()) is null then raise exception 'Sign in to accept this invitation'; end if;
  select * into invitation from public.document_invites i
    where i.token_hash = encode(extensions.digest(invite_token, 'sha256'), 'hex')
      and i.expires_at > now()
      and i.invited_email = lower(coalesce((select auth.jwt() ->> 'email'), ''))
    for update;
  if not found then raise exception 'This invitation is expired or belongs to another email account'; end if;
  insert into public.document_collaborators(document_id, user_id, role)
    values (invitation.document_id, (select auth.uid()), invitation.role)
    on conflict (document_id, user_id) do update set role = excluded.role;
  delete from public.document_invites where id = invitation.id;
  return invitation.document_id;
end;
$$;

revoke all on function public.create_document_invite(uuid, text, text) from public, anon;
grant execute on function public.create_document_invite(uuid, text, text) to authenticated;
revoke all on function public.accept_document_invite(text) from public, anon;
grant execute on function public.accept_document_invite(text) to authenticated;

create or replace function public.upsert_shared_annotation(target_id uuid, annotation_id text, annotation jsonb)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.can_edit_document(target_id) then raise exception 'You do not have edit access to this document'; end if;
  if annotation ->> 'id' is distinct from annotation_id then raise exception 'Annotation id does not match'; end if;
  if jsonb_typeof(annotation) <> 'object' or octet_length(annotation::text) > 524288 then raise exception 'This annotation is too large to sync; reduce the image size and retry'; end if;
  if coalesce((annotation ->> 'pageIndex')::integer, -1) < 0 then raise exception 'Annotation page index is invalid'; end if;
  update public.shared_documents d
    set annotations = (select coalesce(jsonb_agg(value), '[]'::jsonb) from jsonb_array_elements(d.annotations) as rows(value) where value ->> 'id' <> annotation_id) || jsonb_build_array(annotation),
        updated_at = now()
    where d.id = target_id;
end;
$$;

create or replace function public.delete_shared_annotation(target_id uuid, annotation_id text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.can_edit_document(target_id) then raise exception 'You do not have edit access to this document'; end if;
  update public.shared_documents d
    set annotations = (select coalesce(jsonb_agg(value), '[]'::jsonb) from jsonb_array_elements(d.annotations) as rows(value) where value ->> 'id' <> annotation_id),
        updated_at = now()
    where d.id = target_id;
end;
$$;

revoke all on function public.upsert_shared_annotation(uuid, text, jsonb) from public, anon;
grant execute on function public.upsert_shared_annotation(uuid, text, jsonb) to authenticated;
revoke all on function public.delete_shared_annotation(uuid, text) from public, anon;
grant execute on function public.delete_shared_annotation(uuid, text) to authenticated;

create or replace function public.list_document_members(target_id uuid)
returns table (user_id uuid, email text, role text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.can_access_document(target_id) then raise exception 'You do not have access to this document'; end if;
  return query
    select d.owner_id, u.email::text, 'owner'::text
      from public.shared_documents d join auth.users u on u.id = d.owner_id where d.id = target_id
    union all
    select c.user_id, u.email::text, c.role
      from public.document_collaborators c join auth.users u on u.id = c.user_id where c.document_id = target_id;
end;
$$;
revoke all on function public.list_document_members(uuid) from public, anon;
grant execute on function public.list_document_members(uuid) to authenticated;

create policy "document members can broadcast presence and changes" on realtime.messages
  for all to authenticated
  using (realtime.topic() like 'document:%' and public.can_access_document(split_part(realtime.topic(), ':', 2)::uuid))
  with check (realtime.topic() like 'document:%' and public.can_access_document(split_part(realtime.topic(), ':', 2)::uuid));

grant select, insert, update, delete on public.shared_documents to authenticated;
grant select, insert, update, delete on public.document_collaborators to authenticated;
grant select, insert, update, delete on public.shared_document_comments to authenticated;
grant select, insert, update, delete on public.document_invites to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('shared-pdfs', 'shared-pdfs', false, 262144000, array['application/pdf'])
on conflict (id) do update set public = false, file_size_limit = 262144000, allowed_mime_types = array['application/pdf'];

create policy "document members read PDF objects" on storage.objects for select to authenticated using (bucket_id = 'shared-pdfs' and public.can_access_document(((storage.foldername(name))[1])::uuid));
create policy "document editors upload PDF objects" on storage.objects for insert to authenticated with check (bucket_id = 'shared-pdfs' and public.can_edit_document(((storage.foldername(name))[1])::uuid));
create policy "document editors update PDF objects" on storage.objects for update to authenticated using (bucket_id = 'shared-pdfs' and public.can_edit_document(((storage.foldername(name))[1])::uuid)) with check (bucket_id = 'shared-pdfs' and public.can_edit_document(((storage.foldername(name))[1])::uuid));
create policy "document owners remove PDF objects" on storage.objects for delete to authenticated using (bucket_id = 'shared-pdfs' and exists (select 1 from public.shared_documents d where d.id = ((storage.foldername(name))[1])::uuid and d.owner_id = (select auth.uid())));

alter publication supabase_realtime add table public.document_collaborators;
alter publication supabase_realtime add table public.shared_document_comments;
alter publication supabase_realtime add table public.shared_documents;
