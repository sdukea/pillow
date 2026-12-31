// What a student brought from LeetCode, and what they chose to do with it. Kept in this browser.
// It's a plan, not evidence: solving a problem once, somewhere else, doesn't show it's still known,
// so none of this reaches the evidence log or the map (ADR 0027).
import { useSyncExternalStore } from "react";
import type { Goal } from "./plan";

const KEY = "pillow.leetcode";
export interface LeetCode {
  /** Roadmap problems solved on LeetCode when it was read. */
  solved: string[];
  total: number;
  at: number;
  goal?: Goal;
  /** Plan problems they've since said they solved. */
  done: string[];
}

const listeners = new Set<() => void>();
let cache: LeetCode | null | undefined;
const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

export function leetcodeNow(): LeetCode | null {
  if (cache !== undefined) return cache;
  cache = null;
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (v && Array.isArray(v.solved)) {
      const solved = strings(v.solved);
      cache = { solved, total: Number(v.total) || solved.length, at: Number(v.at) || 0, done: strings(v.done), goal: v.goal === "refresh" || v.goal === "continue" ? v.goal : undefined };
    }
  } catch { /* start without it */ }
  return cache;
}

function write(next: LeetCode | null) {
  cache = next;
  try { if (next) localStorage.setItem(KEY, JSON.stringify(next)); else localStorage.removeItem(KEY); } catch { /* lasts this visit */ }
  listeners.forEach((l) => l());
}

/** A new reading replaces the solved list and keeps the plan. */
export function saveSolved(solved: string[], total: number) {
  const old = leetcodeNow();
  write({ solved, total, at: Date.now(), goal: old?.goal, done: old?.done ?? [] });
}
export function setGoal(goal: Goal | undefined) { const v = leetcodeNow(); if (v) write({ ...v, goal }); }
export function markSolved(slug: string) { const v = leetcodeNow(); if (v) write({ ...v, done: [...new Set([...v.done, slug])] }); }
export const removeLeetCode = () => write(null);

export function useLeetCode(): LeetCode | null {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, leetcodeNow, () => null);
}
