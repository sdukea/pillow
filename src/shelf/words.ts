// The student's own words for each problem: the key line they typed, and their one-line explanation
// of the trick with how close they rated it (Brief 2, C). Shown on their shelf card, because a note in your own words sticks.
// Kept in this browser, like the evidence.
import { useSyncExternalStore } from "react";

const KEY = "pillow.words";
export interface Words { keyLine?: string; explanation?: string; /** How close they rated their explanation to the trick. */ rating?: "same" | "partly" | "missed" }

const listeners = new Set<() => void>();
let cache: Record<string, Words> | null = null;

function read(): Record<string, Words> {
  if (cache) return cache;
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    cache = v && typeof v === "object" && !Array.isArray(v) ? v : {};
  } catch {
    cache = {};
  }
  return cache!;
}

export function saveWords(slug: string, words: Words) {
  const clean = Object.fromEntries(Object.entries(words).filter(([, v]) => typeof v === "string" && v.trim()).map(([k, v]) => [k, (v as string).trim().slice(0, 280)]));
  cache = { ...read(), [slug]: { ...read()[slug], ...clean } };
  try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch { /* storage unavailable: lasts this visit */ }
  listeners.forEach((l) => l());
}

export function useWords(): Record<string, Words> {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, read, () => ({}));
}
