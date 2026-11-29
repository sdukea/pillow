// The three numbers every phase of the understanding brief must improve (PILLOW_BRIEF.md, ADR 0021).
// Pure functions of data kept in this browser; nothing leaves it.
import { type Evidence, inAProblem } from "../knowledge/evidence";
import type { SlideView } from "./activity";

const SESSION_GAP = 8 * 3_600_000;

/**
 * Understanding rate for a problem: the share of its concepts the student later answered correctly
 * without hints, either in a session at least 8 hours after first meeting the problem, or in a
 * different problem. Answering right in the same sitting doesn't count: that's short-term memory.
 */
export function understandingRate(log: Evidence[], problem: string, concepts: string[]): { understood: number; of: number; rate: number } | null {
  const mine = log.filter((e) => e.problem === problem);
  if (!mine.length || !concepts.length) return null;
  const first = Math.min(...mine.map((e) => e.at));
  const lasting = (c: string) => log.some((e) =>
    e.concepts.includes(c as never) && e.correct === true && !e.hinted &&
    (e.at - first >= SESSION_GAP || (e.problem !== problem && inAProblem(e) && e.at > first)));
  const understood = concepts.filter(lasting).length;
  return { understood, of: concepts.length, rate: understood / concepts.length };
}

/** Visits to a problem, split where more than 30 minutes pass between slides. */
function visits(views: SlideView[]): SlideView[][] {
  const out: SlideView[][] = [];
  const byProblem = new Map<string, SlideView[]>();
  for (const v of [...views].sort((a, b) => a.at - b.at)) byProblem.set(v.problem, [...(byProblem.get(v.problem) ?? []), v]);
  for (const list of byProblem.values()) {
    let cur: SlideView[] = [];
    for (const v of list) {
      if (cur.length && v.at - cur[cur.length - 1].at > 30 * 60_000) { out.push(cur); cur = []; }
      cur.push(v);
    }
    if (cur.length) out.push(cur);
  }
  return out;
}

/** Drop-off: on which slide visits ended without reaching the last slide, and how many finished. */
export function dropOff(views: SlideView[]): { left: Record<string, number>; finished: number; visits: number } {
  const left: Record<string, number> = {};
  let finished = 0;
  const all = visits(views);
  for (const v of all) {
    const furthest = v.reduce((a, b) => (b.index > a.index ? b : a));
    if (furthest.index >= furthest.of - 1) finished++;
    else left[furthest.slide] = (left[furthest.slide] ?? 0) + 1;
  }
  return { left, finished, visits: all.length };
}

/** Guess rate: of timed answers, how many were right within 2 seconds of the question appearing. */
export function guessRate(log: Evidence[]): { fast: number; of: number; rate: number } {
  const timed = log.filter((e) => e.correct !== undefined && typeof e.ms === "number");
  const fast = timed.filter((e) => e.correct && e.ms! < 2000).length;
  return { fast, of: timed.length, rate: timed.length ? fast / timed.length : 0 };
}
