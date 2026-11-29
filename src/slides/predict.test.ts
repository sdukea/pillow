import { describe, expect, it } from "vitest";
import { prepare } from "../../engine/interpreter/viewmodel";
import { fixtureSource, traceCPython } from "../../engine/testing/trace";
import { PROBLEMS } from "../content/problems";
import { POINTER_ONLY } from "../content/validateLesson";
import { predictionMoment } from "./predict";

describe("questions asked during runs", () => {
  for (const p of PROBLEMS.filter((x) => x.lesson)) {
    for (const a of p.approaches) {
      it(`${p.slug} / ${a.name}: the question finds its moment, before the end of the run`, () => {
        const q = p.lesson!.approaches[a.id].predict!;
        const prepared = prepare(traceCPython({ source: fixtureSource(a.solution), entry: a.entry, args: p.example }), a.spec);
        const at = predictionMoment(prepared, q);
        expect(at, q.ask).toBeGreaterThanOrEqual(0);
        expect(at).toBeLessThan(prepared.moments.length - 1);
      });
    }
  }

  it("rejects prompts that only ask where a pointer goes", () => {
    expect(POINTER_ONLY.test("Where does j point next?")).toBe(true);
    expect(POINTER_ONLY.test("Which index will mid move to?")).toBe(true);
    expect(POINTER_ONLY.test("8 is next. What does it look up, and is it there?")).toBe(false);
    expect(POINTER_ONLY.test("Where must the window’s left edge go?")).toBe(false);
  });
});
