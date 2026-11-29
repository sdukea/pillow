// Matching a failing case to a common bug (PILLOW_BRIEF 4.2): the first diagnosis whose symptom
// holds for this input, what came back and what was expected. Same safe expression language.
import { evaluate } from "../../engine/interpreter/expr";
import type { Arg } from "../../engine/tracer/types";
import type { Lesson } from "../content/lesson";
import { toScope } from "./recall";

const plain = (a: Arg) => (a.kind === "value" ? a.value : a.values);

export function diagnose(diagnoses: Lesson["diagnoses"], params: string[], args: Arg[], got: unknown, expected: unknown): string | null {
  if (!diagnoses?.length || got === undefined) return null;
  const vars: Record<string, unknown> = { got, expected };
  params.forEach((name, i) => { vars[name] = plain(args[i]); });
  for (const d of diagnoses) {
    try { if (evaluate(d.when, toScope(vars)) === true) return d.say; } catch { /* a symptom that doesn't apply to this shape */ }
  }
  return null;
}
