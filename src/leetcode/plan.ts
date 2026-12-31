// What to do next after bringing LeetCode in (ADR 0027): refresh what you've touched, or keep going.
import type { CurriculumProblem } from "../curriculum/curriculum";
import type { ConceptId } from "../knowledge/concepts";

export type Goal = "refresh" | "continue";
export interface PlanItem { problem: CurriculumProblem; /** Already solved on LeetCode: solve it again. */ again: boolean; done: boolean }

/** The patterns someone has touched: the main technique of each roadmap problem they've solved, by week. */
export function touched(solved: ReadonlySet<string>, all: CurriculumProblem[]): ConceptId[] {
  return [...new Set(all.filter((p) => solved.has(p.slug)).sort((a, b) => a.week - b.week).map((p) => p.primary))];
}

/**
 * Refresh: one problem per pattern touched, so every data structure comes back without redoing
 * everything. A full lesson is best, then a core problem; among equals, one they've solved before.
 * Continue: the core problems not yet solved, in roadmap order, so gaps are filled first.
 */
export function buildPlan(goal: Goal, solved: ReadonlySet<string>, done: ReadonlySet<string>, all: CurriculumProblem[]): PlanItem[] {
  const item = (problem: CurriculumProblem): PlanItem => ({ problem, again: solved.has(problem.slug), done: done.has(problem.slug) });
  if (goal === "continue") return all.filter((p) => p.tier === "core" && !solved.has(p.slug)).sort((a, b) => a.week - b.week).map(item);
  const rank = (p: CurriculumProblem) => (p.lesson === "built" ? 0 : p.tier === "core" ? 2 : 4) + (solved.has(p.slug) ? 0 : 1);
  return touched(solved, all).map((c) => item(all.filter((p) => p.primary === c).sort((a, b) => rank(a) - rank(b) || a.week - b.week)[0]));
}

export const nextInPlan = (plan: PlanItem[]) => plan.find((i) => !i.done)?.problem ?? null;
