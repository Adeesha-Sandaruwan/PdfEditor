-- Anyone with this link can join as an editor after signing in. Store only a hash.
create table if not exists public.document_public_edit_links (
  document_id uuid primary key references public.shared_documents(id) on delete cascade,
  token_hash text not null unique,
  created_at timestamptz not null default now()
);

alter table public.document_public_edit_links enable row level security;
revoke all on public.document_public_edit_links from public, anon, authenticated;

create or replace function public.create_public_edit_link(target_id uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare raw_token text;
begin
  if not exists (select 1 from public.shared_documents d where d.id = target_id and d.owner_id = (select auth.uid())) then
    raise exception 'Only the document owner can create an open edit link';
  end if;
  raw_token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into public.document_public_edit_links(document_id, token_hash)
    values (target_id, encode(extensions.digest(raw_token, 'sha256'), 'hex'))
    on conflict (document_id) do update set token_hash = excluded.token_hash, created_at = now();
  return raw_token;
end;
$$;

create or replace function public.accept_public_edit_link(link_token text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare target_id uuid;
begin
  if (select auth.uid()) is null then raise exception 'Sign in to edit this shared document'; end if;
  if link_token is null or link_token !~ '^[a-f0-9]{64}$' then raise exception 'This edit link is invalid or has been revoked'; end if;
  select l.document_id into target_id from public.document_public_edit_links l
    where l.token_hash = encode(extensions.digest(link_token, 'sha256'), 'hex');
  if target_id is null then raise exception 'This edit link is invalid or has been revoked'; end if;
  if exists (select 1 from public.shared_documents d where d.id = target_id and d.owner_id = (select auth.uid())) then
    return target_id;
  end if;
  insert into public.document_collaborators(document_id, user_id, role)
    values (target_id, (select auth.uid()), 'editor')
    on conflict (document_id, user_id) do update set role = 'editor';
  return target_id;
end;
$$;

create or replace function public.revoke_public_edit_link(target_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.shared_documents d where d.id = target_id and d.owner_id = (select auth.uid())) then
    raise exception 'Only the document owner can revoke an open edit link';
  end if;
  delete from public.document_public_edit_links where document_id = target_id;
end;
$$;

create or replace function public.has_public_edit_link(target_id uuid)
returns boolean language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.shared_documents d where d.id = target_id and d.owner_id = (select auth.uid())) then
    return false;
  end if;
  return exists (select 1 from public.document_public_edit_links l where l.document_id = target_id);
end;
$$;

revoke all on function public.create_public_edit_link(uuid) from public, anon;
revoke all on function public.accept_public_edit_link(text) from public, anon;
revoke all on function public.revoke_public_edit_link(uuid) from public, anon;
revoke all on function public.has_public_edit_link(uuid) from public, anon;
grant execute on function public.create_public_edit_link(uuid) to authenticated;
grant execute on function public.accept_public_edit_link(text) to authenticated;
grant execute on function public.revoke_public_edit_link(uuid) to authenticated;
grant execute on function public.has_public_edit_link(uuid) to authenticated;
