"use client";

import { useCallback, useReducer } from "react";
import type { TextAnnotation } from "@/lib/pdf/annotations";

type State = {
  annotations: TextAnnotation[];
  undoStack: TextAnnotation[][];
  redoStack: TextAnnotation[][];
  transactionStart: TextAnnotation[] | null;
};

type Action =
  | { type: "add"; annotation: TextAnnotation }
  | { type: "update"; id: string; changes: Partial<Omit<TextAnnotation, "id" | "pageIndex">> }
  | { type: "remove"; id: string }
  | { type: "replaceAll"; annotations: TextAnnotation[] }
  | { type: "load"; annotations: TextAnnotation[] }
  | { type: "begin" }
  | { type: "end" }
  | { type: "undo" }
  | { type: "redo" }
  | { type: "reset" };

const initialState: State = { annotations: [], undoStack: [], redoStack: [], transactionStart: null };
const HISTORY_LIMIT = 50;

function saveHistory(state: State, previous: TextAnnotation[], annotations: TextAnnotation[]): State {
  return {
    annotations,
    undoStack: [...state.undoStack, previous].slice(-HISTORY_LIMIT),
    redoStack: [],
    transactionStart: null,
  };
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "add":
      return saveHistory(state, state.transactionStart ?? state.annotations, [...state.annotations, action.annotation]);
    case "update": {
      const annotations = state.annotations.map((annotation) =>
        annotation.id === action.id ? { ...annotation, ...action.changes } : annotation,
      );
      return {
        ...state,
        annotations,
        transactionStart: state.transactionStart ?? state.annotations,
      };
    }
    case "remove": {
      const annotations = state.annotations.filter((annotation) => annotation.id !== action.id);
      if (annotations.length === state.annotations.length) return state;
      return saveHistory(state, state.transactionStart ?? state.annotations, annotations);
    }
    case "replaceAll":
      return saveHistory(state, state.annotations, action.annotations);
    case "load":
      return { ...initialState, annotations: action.annotations };
    case "begin":
      return state.transactionStart ? state : { ...state, transactionStart: state.annotations };
    case "end":
      if (!state.transactionStart) return state;
      return state.transactionStart === state.annotations
        ? { ...state, transactionStart: null }
        : saveHistory(state, state.transactionStart, state.annotations);
    case "undo": {
      if (state.transactionStart) {
        return {
          ...state,
          annotations: state.transactionStart,
          redoStack: [...state.redoStack, state.annotations].slice(-HISTORY_LIMIT),
          transactionStart: null,
        };
      }
      const past = [...state.undoStack];
      const previous = past.pop();
      if (!previous) return state;
      return {
        annotations: previous,
        undoStack: past,
        redoStack: [...state.redoStack, state.annotations].slice(-HISTORY_LIMIT),
        transactionStart: null,
      };
    }
    case "redo": {
      const future = [...state.redoStack];
      const next = future.pop();
      if (!next) return state;
      return {
        annotations: next,
        undoStack: [...state.undoStack, state.annotations].slice(-HISTORY_LIMIT),
        redoStack: future,
        transactionStart: null,
      };
    }
    case "reset":
      return initialState;
  }
}

export function useTextAnnotations() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const add = useCallback((annotation: TextAnnotation) => dispatch({ type: "add", annotation }), []);
  const update = useCallback((id: string, changes: Partial<Omit<TextAnnotation, "id" | "pageIndex">>) => dispatch({ type: "update", id, changes }), []);
  const remove = useCallback((id: string) => dispatch({ type: "remove", id }), []);
  const replaceAll = useCallback((annotations: TextAnnotation[]) => dispatch({ type: "replaceAll", annotations }), []);
  const load = useCallback((annotations: TextAnnotation[]) => dispatch({ type: "load", annotations }), []);
  const begin = useCallback(() => dispatch({ type: "begin" }), []);
  const end = useCallback(() => dispatch({ type: "end" }), []);
  const undo = useCallback(() => dispatch({ type: "undo" }), []);
  const redo = useCallback(() => dispatch({ type: "redo" }), []);
  const reset = useCallback(() => dispatch({ type: "reset" }), []);
  return {
    annotations: state.annotations,
    canUndo: state.undoStack.length > 0 || state.transactionStart !== null,
    canRedo: state.redoStack.length > 0,
    add,
    update,
    remove,
    replaceAll,
    load,
    begin,
    end,
    undo,
    redo,
    reset,
  };
}
