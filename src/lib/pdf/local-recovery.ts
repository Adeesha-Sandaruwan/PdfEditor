import type { TextAnnotation } from "./annotations";

const DATABASE = "egotech-pdf-recovery";
const STORE = "drafts";
const KEY = "active-document";
export type RecoveryDraft = { file: File; annotations: TextAnnotation[]; activePage: number; savedAt: number };

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") return reject(new Error("Local recovery is unavailable in this browser."));
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE); };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open local recovery storage."));
  });
}

async function request<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDatabase();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const req = action(tx.objectStore(STORE));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error("Local recovery storage failed."));
      tx.onabort = () => reject(tx.error ?? new Error("Local recovery save was interrupted."));
    });
  } finally { db.close(); }
}

export const saveRecoveryDraft = (draft: RecoveryDraft) => request<IDBValidKey>("readwrite", (store) => store.put(draft, KEY));
export const readRecoveryDraft = () => request<RecoveryDraft | undefined>("readonly", (store) => store.get(KEY));
export const clearRecoveryDraft = () => request<undefined>("readwrite", (store) => store.delete(KEY));
