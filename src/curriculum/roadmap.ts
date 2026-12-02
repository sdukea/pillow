// Where a student is in the 16-week plan, worked out from evidence alone (never from self-report).
import { type Evidence, workedProblems } from "../knowledge/evidence";
import type { ConceptId } from "../knowledge/concepts";
import type { ConceptState } from "../knowledge/model";
import { CURRICULUM, type CurriculumProblem } from "./curriculum";
import { currentWeek } from "./progress";

export { currentWeek, placementWeek } from "./progress";

/**
 * Where a student is with one problem. One definition, used everywhere (Brief 2):
 * - learned: finished its lesson, which wrote the solution (or ordered its lines) and saved its card
 *   to the shelf;
 * - started: worked on the lesson without finishing it;
 * - recognised: named its trick from the statement alone (Which trick?), without the lesson;
 * - new: nothing yet.
 */
export type Progress = "new" | "recognised" | "started" | "learned";

export function progressOf(log: Evidence[], slug: string, finished: ReadonlySet<string>): Progress {
  if (finished.has(slug)) return "learned";
  if (workedProblems(log).has(slug)) return "started";
  if (log.some((e) => e.problem === slug && e.task === "drill" && e.correct)) return "recognised";
  return "new";
}

/** The next problem to work on: the first one with a lesson, from the current week on, not yet learned. */
export function nextProblem(states: Map<ConceptId, ConceptState>, log: Evidence[], finished: ReadonlySet<string>): CurriculumProblem | null {
  const week = currentWeek(states, log);
  return CURRICULUM.find((p) => p.week >= week && p.lesson === "built" && !finished.has(p.slug))
    ?? CURRICULUM.find((p) => p.lesson === "built" && !finished.has(p.slug))
    ?? null;
}
