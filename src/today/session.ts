// Today (Brief 2, B): one session of about ten minutes that mixes everything due. Weak concepts to
// fix come first, then reviews FSRS says are due, then two or three Which trick? items from the
// student's current week. Fixed when it starts, so answering doesn't reshuffle what's left.
import type { Problem } from "../content/problems";
import type { CurriculumProblem } from "../curriculum/curriculum";
import { drillable, drillQuestion, type DrillQuestion } from "../drill/pick";
import type { ConceptId } from "../knowledge/concepts";
import { type Evidence, workedProblems } from "../knowledge/evidence";
import type { ConceptState } from "../knowledge/model";
import { conceptsOf } from "../map/KnowledgeMap";
import { reviewQuestion, type ReviewQuestion } from "../review/questions";
import { dueForReview } from "../review/queue";

export type TodayItem =
  | { kind: "fix"; q: ReviewQuestion; focus?: boolean }
  | { kind: "review"; q: ReviewQuestion }
  | { kind: "drill"; q: DrillQuestion };

export const SESSION_ITEMS = 10;
const MAX_FIXES = 3;
const DRILLS = 3;

/** Concepts with a named misconception or repeated misses, most recently missed first. */
export function weakConcepts(states: Map<ConceptId, ConceptState>): ConceptState[] {
  return [...states.values()].filter((s) => s.state === "shaky").sort((a, b) => (b.evidence[0]?.at ?? 0) - (a.evidence[0]?.at ?? 0));
}

/** Which trick? problems from the current week, ones not yet drilled first, then earlier weeks. */
export function weekDrills(all: CurriculumProblem[], log: Evidence[], week: number, n = DRILLS): CurriculumProblem[] {
  const drilled = new Set(log.filter((e) => e.task === "drill").map((e) => e.problem));
  const pool = drillable(all).filter((p) => p.week <= week);
  const rank = (p: CurriculumProblem) => (p.week === week ? 0 : 2) + (drilled.has(p.slug) ? 1 : 0);
  return [...pool].sort((a, b) => rank(a) - rank(b) || b.week - a.week).slice(0, n);
}

/** How many things are due: what decides whether Today is a session or a pointer to the next lesson. */
export const dueCount = (states: Map<ConceptId, ConceptState>, focus: ConceptId[] = []) => {
  const weak = new Set([...focus, ...weakConcepts(states).map((s) => s.id)]);
  return Math.min(MAX_FIXES, weak.size) + dueForReview(states).filter((s) => !weak.has(s.id)).length;
};

export function buildToday(
  log: Evidence[], states: Map<ConceptId, ConceptState>, week: number,
  problems: Problem[], curriculum: CurriculumProblem[], sourceOf: (p: Problem) => string,
  focus: ConceptId[] = [],
): TodayItem[] {
  const learned = workedProblems(log);
  const ask = (s: ConceptState) => reviewQuestion(s.id, s.memory?.reviews ?? 0, problems.filter((p) => conceptsOf(p).includes(s.id)), problems, sourceOf, learned);
  // What the student chose to work on (from a mock interview) comes first, then weak concepts.
  const chosen = focus.map((id) => states.get(id)).filter((s): s is ConceptState => !!s);
  const weak = weakConcepts(states).filter((s) => !focus.includes(s.id));
  const fixes = [...chosen.map((s): TodayItem => ({ kind: "fix", q: ask(s), focus: true })), ...weak.map((s): TodayItem => ({ kind: "fix", q: ask(s) }))].slice(0, MAX_FIXES);
  const fixed = new Set(fixes.map((f) => (f.kind === "fix" ? f.q.concept : "")));
  const reviews = dueForReview(states, SESSION_ITEMS - fixes.length - 2).filter((s) => !fixed.has(s.id)).map((s): TodayItem => ({ kind: "review", q: ask(s) }));
  if (!fixes.length && !reviews.length) return [];
  const room = Math.max(2, Math.min(DRILLS, SESSION_ITEMS - fixes.length - reviews.length));
  const drills = weekDrills(curriculum, log, week, room).map((p): TodayItem => ({ kind: "drill", q: drillQuestion(p, curriculum, String(log.length)) }));
  return [...fixes, ...reviews, ...drills];
}
