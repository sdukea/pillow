// Where a run pauses to ask its question: the first moment the question's line has just run, and
// its condition (if any) holds. Pure, so tests can check every lesson's questions find their moment.
import { evaluate, ExprError } from "../../engine/interpreter/expr";
import { scopeAt } from "../../engine/interpreter/moments";
import type { Prepared } from "../../engine/interpreter/viewmodel";
import type { Prediction } from "../content/lesson";

export function predictionMoment(prepared: Prepared, p: Prediction): number {
  for (const m of prepared.moments) {
    if (m.executed?.line !== p.line) continue;
    if (!p.when) return m.index;
    try {
      if (evaluate(p.when, scopeAt(m, prepared.trace.steps[m.stepIndex]))) return m.index;
    } catch (e) {
      if (!(e instanceof ExprError)) throw e;
    }
  }
  return -1;
}
