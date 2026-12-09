// Earning the mock interview (Brief 2, D): it opens once a student has finished lessons on three
// different patterns, and it only asks problems whose pattern a finished lesson has taught, so the
// problem is unseen but the idea is familiar.
import type { Problem } from "../content/problems";
import type { CurriculumProblem } from "../curriculum/curriculum";
import type { ConceptId } from "../knowledge/concepts";
import { taughtBy } from "../slides/slides";

export const UNLOCK_AT = 3;

/** The patterns learned: the main technique of each finished lesson, counted once. */
export function patternsLearned(finished: ReadonlySet<string>, curriculum: CurriculumProblem[]): ConceptId[] {
  return [...new Set(curriculum.filter((p) => finished.has(p.slug) && p.lesson === "built").map((p) => p.primary))];
}

/** Every concept a finished lesson taught: an interview is offered only if its pattern is here. */
export function familiarConcepts(finished: ReadonlySet<string>, problems: Problem[]): Set<ConceptId> {
  return new Set(problems.filter((p) => finished.has(p.slug) && p.lesson).flatMap((p) => taughtBy(p)));
}
