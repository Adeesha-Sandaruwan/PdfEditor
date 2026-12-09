import type { TextAnnotation } from "./annotations";

const DATABASE = "egotech-pdf-recovery";
const STORE = "drafts";
const RECENT_STORE = "recent-documents";
const KEY = "active-document";
export type RecoveryDraft = { file: File; annotations: TextAnnotation[]; activePage: number; savedAt: number };
export type RecentRecoveryDraft = RecoveryDraft & { id: string };

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") return reject(new Error("Local recovery is unavailable in this browser."));
    const request = indexedDB.open(DATABASE, 2);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE);
      if (!request.result.objectStoreNames.contains(RECENT_STORE)) request.result.createObjectStore(RECENT_STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open local recovery storage."));
  });
}

async function request<T>(storeName: string, mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDatabase();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(storeName, mode);
      const req = action(tx.objectStore(storeName));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error("Local recovery storage failed."));
      tx.onabort = () => reject(tx.error ?? new Error("Local recovery save was interrupted."));
    });
  } finally { db.close(); }
}

function idForDraft(draft: RecoveryDraft) {
  return `recent:${encodeURIComponent(draft.file.name)}:${draft.file.size}:${draft.file.lastModified}`;
}

export async function saveRecoveryDraft(draft: RecoveryDraft): Promise<void> {
  const db = await openDatabase();
  const id = idForDraft(draft);
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([STORE, RECENT_STORE], "readwrite");
      const recent = tx.objectStore(RECENT_STORE);
      recent.put(draft, id);
      tx.objectStore(STORE).put({ recentId: id }, KEY);
      const allKeys = recent.getAllKeys();
      const allDrafts = recent.getAll();
      allDrafts.onsuccess = () => {
        const keys = allKeys.result;
        const values = allDrafts.result as RecoveryDraft[];
        const keep = keys.map((key, index) => ({ key, savedAt: values[index]?.savedAt ?? 0 })).sort((a, b) => b.savedAt - a.savedAt).slice(0, 12);
        const keepSet = new Set(keep.map((entry) => entry.key));
        keys.forEach((key) => { if (!keepSet.has(key)) recent.delete(key); });
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("Could not update recent documents."));
      tx.onabort = () => reject(tx.error ?? new Error("Could not update recent documents."));
    });
  } finally { db.close(); }
}

export async function readRecoveryDraft(): Promise<RecoveryDraft | undefined> {
  const active = await request<RecoveryDraft | { recentId: string } | undefined>(STORE, "readonly", (store) => store.get(KEY));
  if (active && "recentId" in active) return request<RecoveryDraft | undefined>(RECENT_STORE, "readonly", (store) => store.get(active.recentId));
  return active as RecoveryDraft | undefined;
}

export async function listRecentRecoveryDrafts(): Promise<RecentRecoveryDraft[]> {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(RECENT_STORE, "readonly");
      const keysRequest = tx.objectStore(RECENT_STORE).getAllKeys();
      const draftsRequest = tx.objectStore(RECENT_STORE).getAll();
      tx.oncomplete = () => {
        const keys = keysRequest.result;
        const drafts = draftsRequest.result as RecoveryDraft[];
        resolve(keys.map((id, index) => ({ id: String(id), ...drafts[index] })).sort((a, b) => b.savedAt - a.savedAt).slice(0, 12));
      };
      tx.onerror = () => reject(tx.error ?? new Error("Could not read recent documents."));
    });
  } finally { db.close(); }
}

export const clearActiveRecoveryDraft = () => request<undefined>(STORE, "readwrite", (store) => store.delete(KEY));

export async function deleteRecentRecoveryDraft(file: File): Promise<void> {
  const db = await openDatabase();
  const recentId = `recent:${encodeURIComponent(file.name)}:${file.size}:${file.lastModified}`;
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([STORE, RECENT_STORE], "readwrite");
      const activeStore = tx.objectStore(STORE);
      const read = activeStore.get(KEY);
      read.onsuccess = () => {
        const active = read.result as ({ recentId?: string; file?: File } | undefined);
        const activeFile = active?.file;
        const isMatchingLegacyDraft = Boolean(activeFile && activeFile.name === file.name && activeFile.size === file.size && activeFile.lastModified === file.lastModified);
        if (active?.recentId === recentId || isMatchingLegacyDraft) activeStore.delete(KEY);
        tx.objectStore(RECENT_STORE).delete(recentId);
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("Could not remove the local recent document."));
      tx.onabort = () => reject(tx.error ?? new Error("Could not remove the local recent document."));
    });
  } finally { db.close(); }
}

export async function clearRecoveryDraft(): Promise<void> {
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([STORE, RECENT_STORE], "readwrite");
      tx.objectStore(STORE).clear();
      tx.objectStore(RECENT_STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("Could not clear local documents."));
      tx.onabort = () => reject(tx.error ?? new Error("Could not clear local documents."));
    });
  } finally { db.close(); }
}
