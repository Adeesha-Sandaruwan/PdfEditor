"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Check, Copy, FileText, LoaderCircle, LogOut, MessageCircle, Save, Share2, Users, X } from "lucide-react";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { TextAnnotation } from "@/lib/pdf/annotations";
import { isSupabaseConfigured, getSupabaseBrowserClient } from "@/lib/supabase/client";
import { acceptInvite, acceptPublicEditLink, addComment, createInvite, createPublicEditLink, createSharedDocument, deleteSyncedAnnotation, getCollaborators, listComments, listSharedDocuments, loadSharedDocument, removeSharedDocument, revokePublicEditLink, syncAnnotation } from "@/lib/collaboration/documents";
import type { Collaborator, InviteRole, SharedComment, SharedDocument } from "@/lib/collaboration/types";
import { AuthDialog } from "./auth-dialog";

type Props = {
  file: File | null;
  annotations: TextAnnotation[];
  pageNumber: number;
  onOpenDocument: (file: File, annotations: TextAnnotation[]) => Promise<void> | void;
  onRemoteAnnotations: (annotations: TextAnnotation[]) => void;
  onReadOnlyChange: (readOnly: boolean) => void;
  onDocumentsChange: (documents: SharedDocument[]) => void;
  onSignedInChange: (signedIn: boolean) => void;
  onCloudDocumentChange: (context: { id: string; isOwner: boolean } | null) => void;
  onCloseWorkspace: () => void;
  onDeleteCloudLocalCopy: () => Promise<void>;
};

function mergeRemoteAnnotations(base: TextAnnotation[], local: TextAnnotation[], remote: TextAnnotation[]) {
  const original = new Map(base.map((item) => [item.id, item]));
  const localMap = new Map(local.map((item) => [item.id, item]));
  const remoteMap = new Map(remote.map((item) => [item.id, item]));
  const changedLocal = new Set<string>();
  for (const item of base) if (!localMap.has(item.id) || JSON.stringify(item) !== JSON.stringify(localMap.get(item.id))) changedLocal.add(item.id);
  for (const item of local) if (!original.has(item.id)) changedLocal.add(item.id);
  const changedRemote = new Set<string>();
  for (const item of base) if (!remoteMap.has(item.id) || JSON.stringify(item) !== JSON.stringify(remoteMap.get(item.id))) changedRemote.add(item.id);
  for (const item of remote) if (!original.has(item.id)) changedRemote.add(item.id);
  const result = new Map(remote.map((item) => [item.id, item]));
  for (const id of changedLocal) {
    if (changedRemote.has(id)) continue;
    const item = localMap.get(id);
    if (item) result.set(id, item); else result.delete(id);
  }
  return [...result.values()];
}

function readPendingInvite() {
  if (typeof window === "undefined") return null;
  const url = new URL(window.location.href);
  const token = url.searchParams.get("invite") ?? window.sessionStorage.getItem("egotech-pdf-pending-invite");
  if (!token) return null;
  window.sessionStorage.setItem("egotech-pdf-pending-invite", token);
  url.searchParams.delete("invite");
  window.history.replaceState({}, "", url.toString());
  return token;
}

function readPendingPublicEditLink() {
  if (typeof window === "undefined") return null;
  const url = new URL(window.location.href);
  const token = url.searchParams.get("edit") ?? window.sessionStorage.getItem("egotech-pdf-pending-edit");
  if (!token) return null;
  window.sessionStorage.setItem("egotech-pdf-pending-edit", token);
  url.searchParams.delete("edit");
  window.history.replaceState({}, "", url.toString());
  return token;
}

export function CollaborationHub({ file, annotations, pageNumber, onOpenDocument, onRemoteAnnotations, onReadOnlyChange, onDocumentsChange, onSignedInChange, onCloudDocumentChange, onCloseWorkspace, onDeleteCloudLocalCopy }: Props) {
  const client = useMemo(() => getSupabaseBrowserClient(), []);
  const [isOpen, setIsOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [sharedDocument, setSharedDocument] = useState<SharedDocument | null>(null);
  const [documents, setDocuments] = useState<SharedDocument[]>([]);
  const [collaborators, setCollaborators] = useState<Collaborator[]>([]);
  const [comments, setComments] = useState<SharedComment[]>([]);
  const [presence, setPresence] = useState<string[]>([]);
  const [commentText, setCommentText] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<InviteRole>("editor");
  const [inviteLink, setInviteLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [problem, setProblem] = useState("");
  const [pendingInviteToken, setPendingInviteToken] = useState<string | null>(null);
  const [pendingPublicEditToken, setPendingPublicEditToken] = useState<string | null>(null);
  const [publicEditEnabled, setPublicEditEnabled] = useState(false);
  const [publicEditLink, setPublicEditLink] = useState("");
  const [syncState, setSyncState] = useState<"offline" | "connecting" | "live" | "saving" | "error">("offline");
  const [networkOnline, setNetworkOnline] = useState(true);
  const [retryCount, setRetryCount] = useState(0);
  const annotationsRef = useRef(annotations);
  const syncedAnnotationsRef = useRef<TextAnnotation[]>([]);
  const syncQueue = useRef<Promise<void>>(Promise.resolve());
  const suppressedSync = useRef(false);
  const activeFile = useRef<File | null>(null);
  const processingInvite = useRef<string | null>(null);

  useEffect(() => { annotationsRef.current = annotations; }, [annotations]);

  useEffect(() => { setPendingInviteToken(readPendingInvite()); setPendingPublicEditToken(readPendingPublicEditLink()); }, []);

  useEffect(() => {
    setPublicEditLink("");
    if (!client || !user || !sharedDocument) { setPublicEditEnabled(false); return; }
    let active = true;
    void client.rpc("has_public_edit_link", { target_id: sharedDocument.id }).then(({ data, error }) => {
      if (active && !error) setPublicEditEnabled(Boolean(data));
    });
    return () => { active = false; };
  }, [client, sharedDocument?.id, user]);

  useEffect(() => {
    const updateOnline = () => {
      const online = navigator.onLine;
      setNetworkOnline(online);
      if (!online && sharedDocument) setSyncState("offline");
      if (online && sharedDocument) setSyncState("connecting");
    };
    updateOnline();
    window.addEventListener("online", updateOnline);
    window.addEventListener("offline", updateOnline);
    return () => { window.removeEventListener("online", updateOnline); window.removeEventListener("offline", updateOnline); };
  }, [sharedDocument]);

  useEffect(() => {
    const canEdit = !sharedDocument || sharedDocument.owner_id === user?.id || collaborators.some((member) => member.user_id === user?.id && member.role === "editor");
    onReadOnlyChange(!canEdit);
  }, [collaborators, onReadOnlyChange, sharedDocument, user?.id]);

  useEffect(() => {
    onCloudDocumentChange(sharedDocument ? { id: sharedDocument.id, isOwner: sharedDocument.owner_id === user?.id } : null);
  }, [onCloudDocumentChange, sharedDocument, user?.id]);

  useEffect(() => {
    if (activeFile.current && file && activeFile.current !== file) {
      setSharedDocument(null);
      activeFile.current = null;
      syncedAnnotationsRef.current = [];
    }
  }, [file]);

  useEffect(() => {
    if (!client) { setSessionReady(true); return; }
    let mounted = true;
    void client.auth.getSession().then(({ data }) => { if (mounted) { const signedIn = Boolean(data.session?.user); setUser(data.session?.user ?? null); onSignedInChange(signedIn); setSessionReady(true); } });
    const { data: listener } = client.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      onSignedInChange(Boolean(session?.user));
      if (!session) { setSharedDocument(null); setDocuments([]); onDocumentsChange([]); setCollaborators([]); setComments([]); setPresence([]); }
    });
    return () => { mounted = false; listener.subscription.unsubscribe(); };
  }, [client, onDocumentsChange, onSignedInChange]);

  const refreshDocuments = useCallback(async () => {
    if (!client || !user) return;
    setProblem("");
    try { const rows = await listSharedDocuments(client); setDocuments(rows); onDocumentsChange(rows); }
    catch (reason) { setProblem(reason instanceof Error ? reason.message : "Could not load cloud documents."); }
  }, [client, onDocumentsChange, user]);

  useEffect(() => { if (user) void refreshDocuments(); }, [user, refreshDocuments]);

  const loadCloudDocument = useCallback(async (doc: SharedDocument) => {
    if (!client) return;
    setBusy(true); setProblem(""); setNotice("");
    try {
      const loaded = await loadSharedDocument(client, doc.id);
      syncedAnnotationsRef.current = loaded.document.annotations;
      suppressedSync.current = true;
      await onOpenDocument(loaded.file, loaded.document.annotations);
      activeFile.current = loaded.file;
      setSharedDocument(loaded.document);
      setNotice("Cloud document opened. Edits sync while you are online.");
    } catch (reason) { setProblem(reason instanceof Error ? reason.message : "Could not open this cloud document."); }
    finally { setBusy(false); }
  }, [client, onOpenDocument]);

  useEffect(() => {
    const handleOpenRecent = (event: Event) => {
      const documentId = (event as CustomEvent<string>).detail;
      const document = documents.find((entry) => entry.id === documentId);
      if (document) void loadCloudDocument(document);
    };
    window.addEventListener("egotech:open-cloud-document", handleOpenRecent);
    return () => window.removeEventListener("egotech:open-cloud-document", handleOpenRecent);
  }, [documents, loadCloudDocument]);

  useEffect(() => {
    const handleDeleteCloudDocument = (event: Event) => {
      const documentId = (event as CustomEvent<string>).detail;
      if (!sharedDocument || sharedDocument.id !== documentId || !user) return;
      if (busy) return;
      if (sharedDocument.owner_id !== user.id) {
        if (!window.confirm("You do not own this cloud document. Close it from your workspace? The owner’s shared document will stay available to collaborators.")) return;
        setSharedDocument(null);
        setIsOpen(false);
        onCloseWorkspace();
        return;
      }
      if (!window.confirm(`Permanently delete “${sharedDocument.title}” from your cloud workspace and close it? This removes access for all collaborators.`)) return;
      setBusy(true); setProblem("");
      void (async () => {
        try {
          await removeSharedDocument(client!, sharedDocument.id, sharedDocument.storage_path);
          const nextDocuments = documents.filter((document) => document.id !== sharedDocument.id);
          setDocuments(nextDocuments); onDocumentsChange(nextDocuments);
          let localCopyWarning = "";
          try { await onDeleteCloudLocalCopy(); }
          catch { localCopyWarning = " The device recovery copy could not be cleared."; }
          setSharedDocument(null); setComments([]); setCollaborators([]); setPresence([]); setIsOpen(false);
          onCloseWorkspace();
          setNotice(`Cloud document deleted and closed.${localCopyWarning}`);
        } catch (reason) { setProblem(reason instanceof Error ? reason.message : "The shared document could not be deleted."); }
        finally { setBusy(false); }
      })();
    };
    window.addEventListener("egotech:delete-cloud-document", handleDeleteCloudDocument);
    return () => window.removeEventListener("egotech:delete-cloud-document", handleDeleteCloudDocument);
  }, [busy, client, documents, onCloseWorkspace, onDeleteCloudLocalCopy, onDocumentsChange, sharedDocument, user]);

  useEffect(() => {
    if (!client || !user || !sharedDocument) return;
    let active = true;
    setSyncState("connecting");
    void Promise.all([getCollaborators(client, sharedDocument.id), listComments(client, sharedDocument.id)]).then(([members, entries]) => {
      if (active) { setCollaborators(members); setComments(entries); }
    }).catch((reason) => { if (active) setProblem(reason instanceof Error ? reason.message : "Could not load collaboration details."); });
    const channel = client.channel(`document:${sharedDocument.id}`, { config: { private: true, presence: { key: user.id } } });
    channel.on("presence", { event: "sync" }, () => {
      const state = channel.presenceState<{ user_id?: string; email?: string }>();
      const names = Object.values(state).flat().map((member) => member.email ?? member.user_id ?? "Collaborator");
      if (active) setPresence([...new Set(names)]);
    });
    channel.on("postgres_changes", { event: "UPDATE", schema: "public", table: "shared_documents", filter: `id=eq.${sharedDocument.id}` }, (payload) => {
      const remote = (payload.new as SharedDocument).annotations ?? [];
      const merged = mergeRemoteAnnotations(syncedAnnotationsRef.current, annotationsRef.current, remote);
      syncedAnnotationsRef.current = remote;
      setSharedDocument((previous) => previous ? { ...previous, annotations: remote, updated_at: (payload.new as SharedDocument).updated_at } : previous);
      if (JSON.stringify(merged) !== JSON.stringify(annotationsRef.current)) {
        onRemoteAnnotations(merged);
      }
    });
    channel.on("postgres_changes", { event: "INSERT", schema: "public", table: "shared_document_comments", filter: `document_id=eq.${sharedDocument.id}` }, (payload) => {
      const comment = payload.new as SharedComment;
      setComments((current) => current.some((entry) => entry.id === comment.id) ? current : [...current, comment].sort((a, b) => a.created_at.localeCompare(b.created_at)));
    });
    channel.on("postgres_changes", { event: "INSERT", schema: "public", table: "document_collaborators", filter: `document_id=eq.${sharedDocument.id}` }, () => {
      void getCollaborators(client, sharedDocument.id).then(setCollaborators).catch(() => undefined);
    });
    channel.subscribe(async (status) => {
      if (!active) return;
      if (status === "SUBSCRIBED") {
        setSyncState("live");
        const { error: presenceError } = await channel.track({ user_id: user.id, email: user.email, online_at: new Date().toISOString() });
        if (presenceError) setProblem(`Live presence could not start: ${presenceError.message}`);
      } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") setSyncState(navigator.onLine ? "error" : "offline");
    });
    return () => { active = false; void client.removeChannel(channel); setPresence([]); };
  }, [client, onRemoteAnnotations, sharedDocument?.id, user]);

  useEffect(() => {
    if (!client || !user || !sharedDocument || !file || !networkOnline || suppressedSync.current) { suppressedSync.current = false; return; }
    const timer = window.setTimeout(() => {
      const current = annotationsRef.current;
      syncQueue.current = syncQueue.current.then(async () => {
        const baseline = syncedAnnotationsRef.current;
        const before = new Map(baseline.map((item) => [item.id, item]));
        const after = new Map(current.map((item) => [item.id, item]));
        const changed = [...current].filter((item) => JSON.stringify(before.get(item.id)) !== JSON.stringify(item));
        const removed = baseline.filter((item) => !after.has(item.id));
        if (!changed.length && !removed.length) return;
        setSyncState("saving");
        try {
          await Promise.all([...changed.map((item) => syncAnnotation(client, sharedDocument.id, item)), ...removed.map((item) => deleteSyncedAnnotation(client, sharedDocument.id, item.id))]);
          syncedAnnotationsRef.current = current;
          setSharedDocument((previous) => previous ? { ...previous, annotations: current, updated_at: new Date().toISOString() } : previous);
          setSyncState("live");
        } catch (reason) {
          setSyncState("error");
          setProblem(reason instanceof Error ? reason.message : "Your edit could not be synced. Keep this tab open and retry.");
        }
      }).catch(() => setSyncState("error"));
    }, 350);
    return () => window.clearTimeout(timer);
  }, [annotations, client, file, networkOnline, retryCount, sharedDocument, user]);

  useEffect(() => {
    if (!pendingInviteToken || !client) return;
    if (!user) { setNotice("Sign in with the invited email account to accept this document invitation."); setAuthOpen(true); return; }
    let active = true;
    const token = pendingInviteToken;
    if (processingInvite.current === token) return;
    processingInvite.current = token;
    void (async () => {
      try {
        const documentId = await acceptInvite(client, token);
        window.sessionStorage.removeItem("egotech-pdf-pending-invite");
        const docs = await listSharedDocuments(client);
        if (!active) return;
        setDocuments(docs); onDocumentsChange(docs);
        const doc = docs.find((entry) => entry.id === documentId);
        if (doc) await loadCloudDocument(doc);
        setPendingInviteToken(null);
        setNotice("Invitation accepted. You now have access to the shared document.");
      } catch (reason) {
        if (active) { window.sessionStorage.removeItem("egotech-pdf-pending-invite"); setPendingInviteToken(null); setProblem(reason instanceof Error ? reason.message : "This invitation could not be accepted."); }
      }
    })();
    return () => { active = false; };
  }, [client, loadCloudDocument, onDocumentsChange, pendingInviteToken, user]);

  useEffect(() => {
    if (!pendingPublicEditToken || !client) return;
    if (!user) { setNotice("Sign in or create a free account to edit this shared PDF."); setAuthOpen(true); return; }
    let active = true;
    const token = pendingPublicEditToken;
    if (processingInvite.current === `edit:${token}`) return;
    processingInvite.current = `edit:${token}`;
    void (async () => {
      try {
        const documentId = await acceptPublicEditLink(client, token);
        window.sessionStorage.removeItem("egotech-pdf-pending-edit");
        const docs = await listSharedDocuments(client);
        if (!active) return;
        setDocuments(docs); onDocumentsChange(docs);
        const doc = docs.find((entry) => entry.id === documentId);
        if (doc) { await loadCloudDocument(doc); setIsOpen(true); }
        setPendingPublicEditToken(null);
        setNotice("You joined this document as an editor. Your changes sync live while online.");
      } catch (reason) {
        if (active) { window.sessionStorage.removeItem("egotech-pdf-pending-edit"); setPendingPublicEditToken(null); setProblem(reason instanceof Error ? reason.message : "This edit link is invalid or has been revoked."); setIsOpen(true); }
      }
    })();
    return () => { active = false; };
  }, [client, loadCloudDocument, onDocumentsChange, pendingPublicEditToken, user]);

  const saveToCloud = async () => {
    if (!client || !user || !file) return;
    setBusy(true); setProblem("");
    try {
      const doc = await createSharedDocument(client, file, annotations);
      activeFile.current = file;
      syncedAnnotationsRef.current = annotations;
      const nextDocuments = [doc, ...documents.filter((entry) => entry.id !== doc.id)];
      setSharedDocument(doc);
      setDocuments(nextDocuments);
      onDocumentsChange(nextDocuments);
      setNotice("Saved to your cloud workspace. Invite teammates to collaborate.");
    } catch (reason) { setProblem(reason instanceof Error ? reason.message : "The document could not be saved to cloud."); }
    finally { setBusy(false); }
  };

  const invite = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!client || !sharedDocument) return;
    setBusy(true); setProblem(""); setInviteLink("");
    try {
      const result = await createInvite(client, sharedDocument.id, inviteEmail, inviteRole);
      const link = new URL(window.location.href); link.searchParams.set("invite", result.invite_token);
      setInviteLink(link.toString()); setInviteEmail(""); setNotice(`Invite link ready for ${inviteEmail}. It is email-matched and expires in 7 days.`);
    } catch (reason) { setProblem(reason instanceof Error ? reason.message : "Could not create an invitation."); }
    finally { setBusy(false); }
  };

  const copyInviteLink = async () => {
    if (!inviteLink) return;
    try { await navigator.clipboard.writeText(inviteLink); setNotice("Invite link copied. Send it to the invited person."); }
    catch { setProblem("Clipboard access was blocked. Select and copy the invitation link manually."); }
  };

  const enablePublicEditLink = async () => {
    if (!client || !sharedDocument) return;
    setBusy(true); setProblem("");
    try {
      const token = await createPublicEditLink(client, sharedDocument.id);
      const link = new URL(window.location.href); link.search = ""; link.searchParams.set("edit", token);
      setPublicEditLink(link.toString()); setPublicEditEnabled(true);
      setNotice("Anyone with this link can edit after signing in. You can revoke access here.");
    } catch (reason) { setProblem(reason instanceof Error ? reason.message : "Could not create a public edit link."); }
    finally { setBusy(false); }
  };

  const disablePublicEditLink = async () => {
    if (!client || !sharedDocument) return;
    setBusy(true); setProblem("");
    try { await revokePublicEditLink(client, sharedDocument.id); setPublicEditEnabled(false); setPublicEditLink(""); setNotice("The public edit link was revoked. Existing collaborators keep their access."); }
    catch (reason) { setProblem(reason instanceof Error ? reason.message : "Could not revoke the public edit link."); }
    finally { setBusy(false); }
  };

  const copyPublicEditLink = async () => {
    if (!publicEditLink) return;
    try { await navigator.clipboard.writeText(publicEditLink); setNotice("Editable link copied. Anyone with it can edit after signing in."); }
    catch { setProblem("Clipboard access was blocked. Select and copy the editable link manually."); }
  };

  const sendComment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!client || !user || !sharedDocument || !commentText.trim()) return;
    setBusy(true);
    try {
      const comment = await addComment(client, sharedDocument.id, user.id, commentText, pageNumber);
      setComments((current) => current.some((entry) => entry.id === comment.id) ? current : [...current, comment]);
      setCommentText("");
    } catch (reason) { setProblem(reason instanceof Error ? reason.message : "Comment could not be posted."); }
    finally { setBusy(false); }
  };

  return <>
    <button onClick={() => { setIsOpen(true); setProblem(""); }} className="focus-ring topbar-project-button" aria-label="Open cloud collaboration"><Share2 size={15}/><span className="hidden md:inline">{sharedDocument ? "Share" : user ? "Cloud" : "Sign in"}</span>{sharedDocument && <span className={`collab-live-dot ${syncState === "error" ? "is-error" : ""}`} title={syncState === "live" ? "Live collaboration connected" : `Collaboration: ${syncState}`}/>}</button>
    {isOpen && <div className="collab-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setIsOpen(false); }}>
      <section className="collab-drawer" role="dialog" aria-modal="true" aria-labelledby="collab-title">
        <header className="collab-dialog-head"><div><p className="collab-eyebrow">Cloud workspace · {client ? "optional" : "not configured"}</p><h2 id="collab-title">Collaborate on a PDF</h2><p>{user?.email ?? "Sign in to save documents and invite collaborators."}</p></div><button className="collab-icon-button" onClick={() => setIsOpen(false)} aria-label="Close"><X size={18}/></button></header>
        {!client && <div className="collab-callout"><strong>Cloud features are not configured yet.</strong><p>Add the Supabase URL and publishable key to <code>.env.local</code>, then apply the collaboration migration and <code>supabase/migrations/202612090002_public_edit_links.sql</code>. Your offline PDF tools continue to work.</p></div>}
        {client && !sessionReady && <div className="collab-loading"><LoaderCircle size={18} className="animate-spin"/> Checking account…</div>}
        {client && sessionReady && !user && <><div className="collab-callout"><strong>Your PDF stays local until you choose to save it.</strong><p>Cloud saving uploads a private copy so you can reopen it on another device and share it with named collaborators.</p></div><button className="collab-primary" onClick={() => setAuthOpen(true)}>Sign in or create account</button></>}
        {client && user && <>
          <div className="collab-toolbar"><div className="collab-status"><span className={`collab-live-dot ${syncState === "error" ? "is-error" : ""}`}/>{sharedDocument ? syncState === "live" ? "Live and synced" : syncState === "saving" ? "Saving edits…" : syncState === "error" ? "Sync needs attention" : syncState === "offline" ? "Offline · local recovery active" : "Connecting…" : "Online account"}</div><button className="collab-text-button" onClick={async () => { await client.auth.signOut(); setSharedDocument(null); setDocuments([]); onDocumentsChange([]); }}> <LogOut size={14}/> Sign out</button></div>
          {sharedDocument && syncState === "error" && <div className="collab-callout"><strong>Your local edits are still on this device.</strong><p>Reconnect to the internet, then retry. Keep this tab open until the status returns to live.</p><button className="collab-secondary" onClick={() => { setProblem(""); setRetryCount((count) => count + 1); }}>Retry sync</button></div>}
          {sharedDocument && !networkOnline && <div className="collab-callout"><strong>Offline editing continues locally.</strong><p>Cloud edits and comments resume after the connection returns. This editor does not queue server updates while disconnected, so keep the tab open and retry sync after reconnecting.</p></div>}
          {file && !sharedDocument && <button className="collab-primary" disabled={busy} onClick={() => void saveToCloud()}>{busy ? <LoaderCircle className="animate-spin" size={16}/> : <Save size={16}/>} Save current PDF to cloud</button>}
          {sharedDocument && <div className="collab-active-doc"><FileText size={17}/><div><strong>{sharedDocument.title}</strong><span>{presence.length} active · {sharedDocument.annotations.length} shared edits</span></div><Users size={17}/></div>}
          <div className="collab-section-title"><h3>Your shared PDFs</h3><button className="collab-text-button" onClick={() => void refreshDocuments()}>Refresh</button></div>
          <div className="collab-document-list">{documents.length === 0 ? <p className="collab-muted">No cloud documents yet. Save the open PDF to start collaborating.</p> : documents.map((doc) => <button key={doc.id} className={`collab-document ${sharedDocument?.id === doc.id ? "is-active" : ""}`} onClick={() => void loadCloudDocument(doc)} disabled={busy}><FileText size={17}/><span><strong>{doc.title}</strong><small>Updated {new Date(doc.updated_at).toLocaleDateString()}</small></span>{busy && sharedDocument?.id !== doc.id ? null : <span className="collab-open-label">{sharedDocument?.id === doc.id ? "Open" : "Open"}</span>}</button>)}</div>
          {sharedDocument && <>
            <div className="collab-section-title"><h3>People with access</h3><span className="collab-muted">{presence.length} active now</span></div>
            <div className="collab-access-list">
              {collaborators.map((member) => <div key={member.user_id} className="collab-access-person"><span className="collab-avatar">{member.email.slice(0, 1).toUpperCase()}</span><span className="collab-access-email">{member.email}{member.user_id === user.id ? " · You" : ""}</span><span className="collab-role-pill">{member.role === "owner" ? "Owner" : member.role === "editor" ? "Can edit" : member.role === "commenter" ? "Can comment" : "Can view"}</span></div>)}
            </div>
            {sharedDocument.owner_id === user.id && <form className="collab-invite-form" onSubmit={(event) => void invite(event)}>
              <label>Add people<input required type="email" value={inviteEmail} onChange={(event) => setInviteEmail(event.target.value)} placeholder="Search by email · e.g. teammate@gmail.com" /></label>
              <div className="collab-section-title"><span className="collab-muted">Invite access</span><span className="collab-access-lock">Email invite · expires in 7 days</span></div>
              <div className="collab-invite-controls"><select value={inviteRole} onChange={(event) => setInviteRole(event.target.value as InviteRole)} aria-label="Access level"><option value="editor">Can edit</option><option value="commenter">Can comment</option><option value="viewer">Can view</option></select><button disabled={busy || !inviteEmail.trim()} className="collab-secondary"><Share2 size={14}/> Create invite</button></div>
            </form>}
            {inviteLink && <div className="collab-invite-result"><p>This invite is locked to the email you entered and expires in 7 days.</p><div><input readOnly value={inviteLink} aria-label="Invitation link"/><button onClick={() => void copyInviteLink()} aria-label="Copy invite link"><Copy size={15}/></button></div><button className="collab-copy-link" onClick={() => void copyInviteLink()}><Copy size={16}/> Copy invite link</button></div>}
            {sharedDocument.owner_id === user.id && <div className="collab-public-access"><div><strong>Anyone with the link</strong><p>{publicEditEnabled ? "Can edit this PDF after signing in." : "Only people you invite can access this PDF."}</p></div><button className={publicEditEnabled ? "collab-secondary" : "collab-copy-link"} disabled={busy} onClick={() => publicEditEnabled ? void disablePublicEditLink() : void enablePublicEditLink()}>{busy ? <LoaderCircle size={14} className="animate-spin"/> : publicEditEnabled ? <X size={14}/> : <Share2 size={14}/>} {publicEditEnabled ? "Revoke link" : "Create edit link"}</button>{publicEditLink && <><div className="collab-invite-result"><p>Anyone who receives this link can edit and sync changes. Sign-in is required.</p><div><input readOnly value={publicEditLink} aria-label="Public editable link"/><button onClick={() => void copyPublicEditLink()} aria-label="Copy public edit link"><Copy size={15}/></button></div><button className="collab-copy-link" onClick={() => void copyPublicEditLink()}><Copy size={16}/> Copy editable link</button></div></>}</div>}
            <div className="collab-section-title"><h3>Comments</h3><span className="collab-muted">Page {pageNumber}</span></div>
            <div className="collab-comments">{comments.length ? comments.map((comment) => <article key={comment.id}><div><MessageCircle size={14}/><span>{comment.author_id === user.id ? "You" : collaborators.find((member) => member.user_id === comment.author_id)?.email ?? "Collaborator"}{comment.page_number ? ` · Page ${comment.page_number}` : ""}</span><time>{new Date(comment.created_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time></div><p>{comment.body}</p></article>) : <p className="collab-muted">Comments from your team will appear here.</p>}</div>
            <form className="collab-comment-form" onSubmit={(event) => void sendComment(event)}><textarea value={commentText} onChange={(event) => setCommentText(event.target.value)} placeholder={`Comment on page ${pageNumber}…`} maxLength={5000} rows={2}/><button className="collab-primary" disabled={busy || !commentText.trim()}>{busy ? <LoaderCircle className="animate-spin" size={15}/> : <Check size={15}/>} Post comment</button></form>
          </>}
        </>}
        {notice && <p className="collab-success" role="status">{notice}</p>}{problem && <p className="collab-error" role="alert">{problem}</p>}
        <p className="collab-small-print">Offline edits remain on your device. Public edit links let anyone holding the link join as an editor after signing in. The owner can revoke the link at any time.</p>
      </section>
    </div>}
    {authOpen && client && <AuthDialog client={client} onClose={() => setAuthOpen(false)} onDone={() => { setAuthOpen(false); setNotice("Signed in. Your documents are ready to share."); }} />}
  </>;
}
