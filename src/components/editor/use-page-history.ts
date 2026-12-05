"use client";

import { useCallback, useState } from "react";
import type { TextAnnotation } from "@/lib/pdf/annotations";

export type PageHistorySnapshot = { file: File; annotations: TextAnnotation[] };
type HistoryState = { past: PageHistorySnapshot[]; future: PageHistorySnapshot[] };
const HISTORY_LIMIT = 30;

export function usePageHistory() {
  const [history, setHistory] = useState<HistoryState>({ past: [], future: [] });
  const record = useCallback((snapshot: PageHistorySnapshot) => {
    setHistory((current) => ({ past: [...current.past, snapshot].slice(-HISTORY_LIMIT), future: [] }));
  }, []);
  const undo = useCallback((current: PageHistorySnapshot) => {
    const previous = history.past.at(-1);
    if (!previous) return null;
    setHistory({ past: history.past.slice(0, -1), future: [current, ...history.future].slice(0, HISTORY_LIMIT) });
    return previous;
  }, [history]);
  const redo = useCallback((current: PageHistorySnapshot) => {
    const next = history.future[0];
    if (!next) return null;
    setHistory({ past: [...history.past, current].slice(-HISTORY_LIMIT), future: history.future.slice(1) });
    return next;
  }, [history]);
  const clear = useCallback(() => setHistory({ past: [], future: [] }), []);
  return { canUndo: history.past.length > 0, canRedo: history.future.length > 0, record, undo, redo, clear };
}
