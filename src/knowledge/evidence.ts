// The evidence log: every graded thing a student does, append-only. It's the only input to the
// student model, so the knowledge map can always say *why* it shows what it shows. Stored in this
// browser for now; the shape is meant to sync to a server later, unchanged.

import { useSyncExternalStore } from "react";
import type { ConceptId } from "./concepts";

export type Task =
  | "exposure"    // watched an approach run to the end: seen, not understood
  | "predict"     // predicted the next state of a real run
  | "complexity"  // said how the work grows, graded against measured growth
  | "recall"      // picked the right trick for a problem from memory
  | "reason"      // answered a Socratic question on the way to the trick
  | "implement"   // wrote a solution that passes every case (correct = as fast as the trick)
  | "diagnostic"  // answered a placement-check question right (only right answers are recorded)
  | "reconstruct" // picked the next line of a solution in a review
  | "interview"   // a stage of a mock interview, on a problem never seen before
  | "drill";      // "Which trick?": named the technique for a problem from its statement alone

export interface Evidence {
  at: number;
  task: Task;
  problem: string;
  approach?: string;
  concepts: ConceptId[];
  /** Absent for exposure, which is never graded. */
  correct?: boolean;
  /** Whether a hint was used. A hinted answer is weaker evidence. */
  hinted?: boolean;
  /** For a wrong answer: the misconception it revealed. */
  misconception?: string;
  /** For diagnostic answers: which dimension the question tested, and the week it placed. */
  facet?: "recognition" | "explanation";
  week?: number;
  /** How long the answer took, from the question appearing (for the guess-rate measure). */
  ms?: number;
  /** Answered in a scheduled review session. */
  review?: boolean;
  /** For interview evidence: which stage it came from. */
  stage?: "clarify" | "approach" | "implement" | "complexity" | "follow-up";
  /** What was asked and answered, in a few words, for the map's explanation. */
  detail: string;
}

/** Whether a piece of evidence shows the concept used in a real problem: placement answers and
 *  questions about the concept itself ("review") don't count as using it somewhere else. */
export const inAProblem = (e: Evidence) => e.task !== "diagnostic" && e.problem !== "review";

/** Tasks that happen inside a lesson. Drills, placement, reviews and interviews are elsewhere. */
const LESSON_TASKS = new Set<Task>(["exposure", "predict", "complexity", "recall", "reason", "implement"]);

/**
 * The problems a student has worked on: evidence from inside the lesson, not a review of it.
 * (Finishing the lesson, which makes a problem "learned", is its saved note: see curriculum/roadmap.) Reading a statement in the drill or answering a placement question doesn't count.
 */
export function workedProblems(log: Evidence[]): Set<string> {
  return new Set(log.filter((e) => LESSON_TASKS.has(e.task) && !e.review && e.problem !== "review").map((e) => e.problem));
}

const KEY = "pillow.evidence";
const MAX = 5000;
const listeners = new Set<() => void>();
let cache: Evidence[] | null = null;

function read(): Evidence[] {
  if (cache) return cache;
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    cache = Array.isArray(v) ? v.filter((e) => e && typeof e.at === "number" && Array.isArray(e.concepts)) : [];
  } catch {
    cache = [];
  }
  return cache!;
}

export function record(e: Omit<Evidence, "at"> & { at?: number }) {
  const next = [...read(), { ...e, at: e.at ?? Date.now() }].slice(-MAX);
  cache = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage unavailable: lasts this visit */ }
  listeners.forEach((l) => l());
}

export function useEvidence(): Evidence[] {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, read, () => []);
}

export function allEvidence(): Evidence[] {
  return read();
}
