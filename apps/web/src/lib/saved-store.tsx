"use client";

import * as React from "react";

interface SavedContextValue {
  savedIds: string[];
  toggleSaved: (id: string) => void;
  isSaved: (id: string) => boolean;
}

const SavedContext = React.createContext<SavedContextValue>({
  savedIds: [],
  toggleSaved: () => {},
  isSaved: () => false,
});

const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedParsed: string[] = ["lst-1001", "lst-1005"];

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot(): string[] {
  if (typeof window === "undefined") return cachedParsed;
  const raw = window.localStorage.getItem("ps_saved_ids");
  if (raw === null) return cachedParsed;
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    try {
      const parsed = JSON.parse(raw);
      cachedParsed = Array.isArray(parsed) ? parsed : [];
    } catch {
      cachedParsed = [];
    }
  }
  return cachedParsed;
}

function getServerSnapshot(): string[] {
  return cachedParsed;
}

export function SavedProvider({ children }: { children: React.ReactNode }) {
  const savedIds = React.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const toggleSaved = React.useCallback((id: string) => {
    const current = getSnapshot();
    const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
    const serialized = JSON.stringify(next);
    cachedRaw = serialized;
    cachedParsed = next;
    window.localStorage.setItem("ps_saved_ids", serialized);
    listeners.forEach((l) => l());
  }, []);

  const isSaved = React.useCallback((id: string) => savedIds.includes(id), [savedIds]);

  return (
    <SavedContext.Provider value={{ savedIds, toggleSaved, isSaved }}>
      {children}
    </SavedContext.Provider>
  );
}

export function useSaved() {
  return React.useContext(SavedContext);
}
