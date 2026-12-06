"use client";

import { useCallback, useState } from "react";
import type { TextAnnotation } from "@/lib/pdf/annotations";

export type PageHistorySnapshot = { file: File; annotations: TextAnnotation[] };
type HistoryState = { past: PageHistorySnapshot[]; future: PageHistorySnapshot[] };
const HISTORY_LIMIT = 30;
const HISTORY_BYTE_LIMIT = 128 * 1024 * 1024;

function snapshotBytes(snapshot: PageHistorySnapshot) {
  return snapshot.file.size + new Blob([JSON.stringify(snapshot.annotations)]).size;
}

function trimHistory(past: PageHistorySnapshot[], future: PageHistorySnapshot[]) {
  const nextPast = [...past].slice(-HISTORY_LIMIT);
  const nextFuture = [...future].slice(0, HISTORY_LIMIT);
  let total = [...nextPast, ...nextFuture].reduce((sum, snapshot) => sum + snapshotBytes(snapshot), 0);
  while (total > HISTORY_BYTE_LIMIT && (nextFuture.length > 0 || nextPast.length > 1)) {
    const removed = nextFuture.length > 0 ? nextFuture.pop() : nextPast.shift();
    if (removed) total -= snapshotBytes(removed);
  }
  return { past: nextPast, future: nextFuture };
}

export function usePageHistory() {
  const [history, setHistory] = useState<HistoryState>({ past: [], future: [] });
  const record = useCallback((snapshot: PageHistorySnapshot) => {
    const bytes = snapshotBytes(snapshot);
    if (bytes > HISTORY_BYTE_LIMIT) {
      setHistory({ past: [], future: [] });
      return false;
    }
    const { past } = trimHistory([...history.past, snapshot], []);
    setHistory({ past, future: [] });
    return true;
  }, [history.past]);
  const undo = useCallback((current: PageHistorySnapshot) => {
    const previous = history.past.at(-1);
    if (!previous) return null;
    setHistory(trimHistory(history.past.slice(0, -1), [current, ...history.future]));
    return previous;
  }, [history]);
  const redo = useCallback((current: PageHistorySnapshot) => {
    const next = history.future[0];
    if (!next) return null;
    setHistory(trimHistory([...history.past, current], history.future.slice(1)));
    return next;
  }, [history]);
  const clear = useCallback(() => setHistory({ past: [], future: [] }), []);
  return { canUndo: history.past.length > 0, canRedo: history.future.length > 0, record, undo, redo, clear };
}
