// Things a student chose to work on (Brief 2, D): the one thing to fix from a mock interview, added
// to Today. Each comes up in Today until it's answered right there. Kept in this browser.
import { useSyncExternalStore } from "react";
import type { ConceptId } from "../knowledge/concepts";

const KEY = "pillow.focus";
export interface Focus { concept: ConceptId; why: string; at: number }

const listeners = new Set<() => void>();
let cache: Focus[] | null = null;

export function focusList(): Focus[] {
  if (cache) return cache;
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    cache = Array.isArray(v) ? v.filter((f) => f && typeof f.concept === "string") : [];
  } catch {
    cache = [];
  }
  return cache!;
}

function write(list: Focus[]) {
  cache = list;
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* lasts this visit */ }
  listeners.forEach((l) => l());
}

export function addFocus(concept: ConceptId, why: string) {
  write([...focusList().filter((f) => f.concept !== concept), { concept, why, at: Date.now() }]);
}

export function removeFocus(concept: ConceptId) {
  write(focusList().filter((f) => f.concept !== concept));
}

export function useFocus(): Focus[] {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, focusList, () => []);
}
