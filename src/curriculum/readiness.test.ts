import { describe, expect, it } from "vitest";
import type { Evidence } from "../knowledge/evidence";
import { assess } from "../knowledge/model";
import { readiness } from "./readiness";

const H = 3_600_000;
const ev = (over: Partial<Evidence>): Evidence => ({ at: 0, task: "predict", problem: "two-sum", concepts: ["hash-map"], correct: true, detail: "x", ...over });

describe("interview readiness", () => {
  it("counts the core patterns, in roadmap order, and starts a new student at none", () => {
    const r = readiness(assess([]), [], new Set());
    expect(r.patterns.length).toBeGreaterThanOrEqual(16);
    expect(r.canSolve).toBe(0);
    expect(r).toMatchObject({ week: 1, learned: 0, total: 205 });
    expect(r.patterns[0].week).toBe(1);
    for (const p of r.patterns) expect(p.problems.every((x) => x.tier === "core" && x.primary === p.concept)).toBe(true);
  });

  it("counts a pattern once its concept is understood, and a problem once its lesson is finished", () => {
    const log = [ev({ at: 0 }), ev({ at: 9 * H, task: "recall" }), ev({ at: 10 * H, task: "implement", correct: true })];
    const r = readiness(assess(log, 11 * H), log, new Set(["two-sum"]));
    expect(r.patterns.find((p) => p.concept === "hash-map")!.state).toBe("understood");
    expect(r.canSolve).toBe(1);
    expect(r.learned).toBe(1);
  });
});
