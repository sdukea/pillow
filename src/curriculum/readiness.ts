// Where a student stands against the interview goal (PILLOW_BRIEF 3.3): the core patterns they can
// solve, their roadmap week, and the problems solved. A pattern is the main technique of at least one
// core problem; it counts as solvable once its concept is understood, by evidence.
import type { ConceptId } from "../knowledge/concepts";
import type { Evidence } from "../knowledge/evidence";
import type { ConceptState, State } from "../knowledge/model";
import { CURRICULUM, type CurriculumProblem } from "./curriculum";
import { currentWeek } from "./progress";
import { progressOf } from "./roadmap";

export interface Pattern { concept: ConceptId; state: State; problems: CurriculumProblem[]; week: number }

export function readiness(states: Map<ConceptId, ConceptState>, log: Evidence[], finished: ReadonlySet<string>) {
  const core = CURRICULUM.filter((p) => p.tier === "core");
  const byConcept = new Map<ConceptId, CurriculumProblem[]>();
  for (const p of core) byConcept.set(p.primary, [...(byConcept.get(p.primary) ?? []), p]);
  const patterns: Pattern[] = [...byConcept.entries()]
    .map(([concept, problems]) => ({ concept, problems, state: states.get(concept)?.state ?? "unseen", week: Math.min(...problems.map((p) => p.week)) }))
    .sort((a, b) => a.week - b.week || a.concept.localeCompare(b.concept));
  return {
    patterns,
    canSolve: patterns.filter((p) => p.state === "understood").length,
    week: currentWeek(states, log),
    learned: CURRICULUM.filter((p) => progressOf(log, p.slug, finished) === "learned").length,
    total: CURRICULUM.length,
  };
}
