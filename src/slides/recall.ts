// Grading a typed key line: evaluate the student's expression on several bindings and compare with
// the lesson's answer. Uses Pillow's safe expression language, never Python eval or JavaScript eval.
import { evaluate, ExprError, parse } from "../../engine/interpreter/expr";
import type { Heap } from "../../engine/interpreter/values";
import type { Value } from "../../engine/tracer/types";
import type { Recall } from "../content/lesson";

/** Plain JSON values to the tracer's representation: lists and dicts live in a heap. */
export function toScope(vars: Record<string, unknown>): { locals: Record<string, Value>; heap: Heap } {
  const heap: Record<string, unknown> = {};
  let next = 1;
  const put = (v: unknown): Value => {
    if (Array.isArray(v)) { const ref = next++; heap[String(ref)] = { type: "list", items: v.map(put) }; return { ref } as Value; }
    if (v && typeof v === "object") { const ref = next++; heap[String(ref)] = { type: "dict", entries: Object.entries(v).map(([k, x]) => [k, put(x)]) }; return { ref } as Value; }
    return v as Value;
  };
  const locals = Object.fromEntries(Object.entries(vars).map(([k, v]) => [k, put(v)]));
  return { locals, heap: heap as Heap };
}

export type Graded = { ok: true } | { ok: false; reason: "syntax" | "unknown" | "wrong"; message?: string };

export function gradeRecall(recall: Recall, typed: string): Graded {
  const src = typed.trim();
  if (!src) return { ok: false, reason: "syntax", message: "Type an expression first." };
  try { parse(src); } catch (e) { return { ok: false, reason: "syntax", message: (e as Error).message }; }
  for (const c of recall.cases) {
    const scope = toScope(c);
    let got: Value;
    try { got = evaluate(src, scope); } catch (e) {
      if (e instanceof ExprError) return { ok: false, reason: "unknown", message: e.message };
      throw e;
    }
    if (JSON.stringify(got) !== JSON.stringify(evaluate(recall.answer, scope))) return { ok: false, reason: "wrong" };
  }
  return { ok: true };
}
