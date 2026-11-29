import { describe, expect, it } from "vitest";
import { CURRICULUM } from "../curriculum/curriculum";
import sources from "../curriculum/sources.json";
import type { Evidence } from "../knowledge/evidence";
import { assess } from "../knowledge/model";
import { drillable, drillQuestion, pickDrills } from "./pick";
import { STATEMENTS } from "./statements";

describe("the Which trick? drill", () => {
  it("has a statement in Pillow's own words for every core problem, and only for real roadmap problems", () => {
    const slugs = new Set(sources.problems.map((p) => p.slug));
    for (const slug of Object.keys(STATEMENTS)) expect(slugs.has(slug), slug).toBe(true);
    for (const p of CURRICULUM.filter((x) => x.tier === "core")) expect(STATEMENTS[p.slug], p.slug).toBeTruthy();
    expect(new Set(Object.values(STATEMENTS)).size).toBe(Object.keys(STATEMENTS).length);
    for (const s of Object.values(STATEMENTS)) expect(s.length).toBeLessThanOrEqual(140);
  });

  it("asks one right technique among four, never offering a fair alternative as wrong", () => {
    for (const p of drillable(CURRICULUM)) {
      const q = drillQuestion(p, CURRICULUM);
      expect(q.choices).toHaveLength(4);
      expect(q.choices.filter((c) => c.correct).map((c) => c.concept)).toEqual([p.primary]);
      for (const c of q.choices.filter((x) => !x.correct)) expect(p.concepts, p.slug).not.toContain(c.concept);
      expect(new Set(q.choices.map((c) => c.label)).size).toBe(4);
      expect(q.why).toContain("Reach for it when:");
    }
  });

  it("drills what's due first, then what the roadmap has reached, never repeating a problem", () => {
    const fresh = pickDrills(CURRICULUM, [], assess([]), 1);
    expect(fresh).toHaveLength(5);
    expect(new Set(fresh.map((p) => p.slug)).size).toBe(5);
    expect(fresh.every((p) => p.week <= 1)).toBe(true);
    const D = 86_400_000;
    const old: Evidence[] = [{ at: 0, task: "drill", problem: "number-of-islands", concepts: ["graph-traversal"], correct: true, detail: "x" }];
    const due = pickDrills(CURRICULUM, old, assess(old, 60 * D), 1);
    expect(due[0].primary).toBe("graph-traversal");
  });
});
