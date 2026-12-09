"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { TextAnnotation } from "@/lib/pdf/annotations";
import type { Collaborator, InviteRole, SharedComment, SharedDocument } from "./types";

function throwIfError(error: { message: string } | null): void {
  if (error) throw new Error(error.message);
}

export async function createSharedDocument(client: SupabaseClient, file: File, annotations: TextAnnotation[]) {
  if (file.size > 250 * 1024 * 1024) throw new Error("Cloud documents are limited to 250 MB.");
  const { data: authData, error: authError } = await client.auth.getUser();
  if (authError || !authData.user) throw new Error("Your Supabase session has expired. Sign in again, then retry saving to cloud.");
  const id = crypto.randomUUID();
  const storagePath = `${id}/document.pdf`;
  const title = file.name.slice(0, 240);
  const { error } = await client.from("shared_documents").insert({
    id,
    owner_id: authData.user.id,
    title,
    storage_path: storagePath,
    annotations,
  });
  if (error) {
    if (error.code === "42501" || /row-level security/i.test(error.message)) {
      throw new Error("Supabase blocked this cloud save. In Supabase SQL Editor, run supabase/fixes/20261209_shared_documents_insert_rls.sql, then retry the save.");
    }
    throwIfError(error);
  }
  const now = new Date().toISOString();
  const row: SharedDocument = { id, owner_id: authData.user.id, title, storage_path: storagePath, annotations, created_at: now, updated_at: now };
  try {
    const { error: uploadError } = await client.storage.from("shared-pdfs").upload(storagePath, file, { contentType: "application/pdf", upsert: false });
    throwIfError(uploadError);
    return row;
  } catch (reason) {
    await client.from("shared_documents").delete().eq("id", row.id);
    throw reason;
  }
}

export async function listSharedDocuments(client: SupabaseClient) {
  const { data, error } = await client.from("shared_documents").select("id,owner_id,title,storage_path,annotations,created_at,updated_at").order("updated_at", { ascending: false });
  throwIfError(error);
  return (data ?? []) as SharedDocument[];
}

export async function loadSharedDocument(client: SupabaseClient, documentId: string) {
  const { data, error } = await client.from("shared_documents").select("id,owner_id,title,storage_path,annotations,created_at,updated_at").eq("id", documentId).single();
  throwIfError(error);
  const document = data as SharedDocument;
  const { data: blob, error: downloadError } = await client.storage.from("shared-pdfs").download(document.storage_path);
  throwIfError(downloadError);
  if (!blob) throw new Error("The shared PDF could not be downloaded.");
  return { document, file: new File([blob], document.title, { type: "application/pdf", lastModified: Date.now() }) };
}

export async function syncAnnotation(client: SupabaseClient, documentId: string, annotation: TextAnnotation) {
  const { error } = await client.rpc("upsert_shared_annotation", { target_id: documentId, annotation_id: annotation.id, annotation });
  throwIfError(error);
}

export async function deleteSyncedAnnotation(client: SupabaseClient, documentId: string, annotationId: string) {
  const { error } = await client.rpc("delete_shared_annotation", { target_id: documentId, annotation_id: annotationId });
  throwIfError(error);
}

export async function getCollaborators(client: SupabaseClient, documentId: string) {
  const { data, error } = await client.rpc("list_document_members", { target_id: documentId });
  throwIfError(error);
  return (data ?? []) as Collaborator[];
}

export async function createInvite(client: SupabaseClient, documentId: string, email: string, role: InviteRole) {
  const { data, error } = await client.rpc("create_document_invite", { target_id: documentId, target_email: email, target_role: role }).single();
  throwIfError(error);
  return data as { invite_token: string; invite_expires_at: string };
}

export async function acceptInvite(client: SupabaseClient, token: string) {
  const { data, error } = await client.rpc("accept_document_invite", { invite_token: token });
  throwIfError(error);
  return data as string;
}

export async function createPublicEditLink(client: SupabaseClient, documentId: string) {
  const { data, error } = await client.rpc("create_public_edit_link", { target_id: documentId });
  throwIfError(error);
  return data as string;
}

export async function acceptPublicEditLink(client: SupabaseClient, token: string) {
  const { data, error } = await client.rpc("accept_public_edit_link", { link_token: token });
  throwIfError(error);
  return data as string;
}

export async function revokePublicEditLink(client: SupabaseClient, documentId: string) {
  const { error } = await client.rpc("revoke_public_edit_link", { target_id: documentId });
  throwIfError(error);
}

export async function listComments(client: SupabaseClient, documentId: string) {
  const { data, error } = await client.from("shared_document_comments").select("id,document_id,author_id,page_number,body,created_at").eq("document_id", documentId).order("created_at");
  throwIfError(error);
  return (data ?? []) as SharedComment[];
}

export async function addComment(client: SupabaseClient, documentId: string, authorId: string, body: string, pageNumber: number | null) {
  const { data, error } = await client.from("shared_document_comments").insert({ document_id: documentId, author_id: authorId, body: body.trim(), page_number: pageNumber }).select("id,document_id,author_id,page_number,body,created_at").single();
  throwIfError(error);
  return data as SharedComment;
}

export async function removeSharedDocument(client: SupabaseClient, documentId: string, storagePath: string) {
  const { error: storageError } = await client.storage.from("shared-pdfs").remove([storagePath]);
  throwIfError(storageError);
  const { error } = await client.from("shared_documents").delete().eq("id", documentId);
  throwIfError(error);
}
