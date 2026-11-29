import { describe, expect, it } from "vitest";
import { fixtureSource, traceCPython } from "../../engine/testing/trace";
import { plainResult } from "../../engine/analysis/result";
import { PROBLEMS } from "../content/problems";
import { diagnose } from "./diagnose";

const twoSum = PROBLEMS.find((p) => p.slug === "two-sum")!;
const v = (value: unknown) => ({ kind: "value" as const, value });

describe("diagnosing common bugs", () => {
  it("spots Two Sum's classic bug: storing x before looking up its partner", () => {
    const buggy = "def two_sum(nums, target):\n    seen = {}\n    for i, x in enumerate(nums):\n        seen[x] = i\n        if target - x in seen:\n            return [seen[target - x], i]\n    return []\n";
    const args = [v([3, 2, 4]), v(6)];
    const got = plainResult(traceCPython({ source: buggy, entry: "two_sum", args, countOnly: true }));
    const expected = plainResult(traceCPython({ source: fixtureSource("two_sum_hash"), entry: "two_sum", args, countOnly: true }));
    expect(got).toEqual([0, 0]);
    expect(diagnose(twoSum.lesson!.diagnoses, ["nums", "target"], args, got, expected)).toMatch(/found itself/);
  });

  it("says nothing when no symptom matches, or when there was no answer at all", () => {
    expect(diagnose(twoSum.lesson!.diagnoses, ["nums", "target"], [v([2, 7]), v(9)], [1, 0], [0, 1])).toBeNull();
    expect(diagnose(twoSum.lesson!.diagnoses, ["nums", "target"], [v([2, 7]), v(9)], undefined, [0, 1])).toBeNull();
  });

  it("every lesson's diagnoses evaluate without errors on a real case", () => {
    for (const p of PROBLEMS.filter((x) => x.lesson?.diagnoses)) {
      const best = p.approaches.at(-1)!;
      const expected = plainResult(traceCPython({ source: fixtureSource(best.solution), entry: best.entry, args: p.example, countOnly: true }));
      // The right answer matches no bug.
      expect(diagnose(p.lesson!.diagnoses, p.inputs.map((f) => f.name), p.example, expected, expected), p.slug).toBeNull();
    }
  });
});
