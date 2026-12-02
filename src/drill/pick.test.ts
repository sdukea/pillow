import { describe, expect, it } from "vitest";
import { CURRICULUM } from "../curriculum/curriculum";
import sources from "../curriculum/sources.json";
import type { Evidence } from "../knowledge/evidence";
import { assess } from "../knowledge/model";
import { confused, displayName } from "../knowledge/concepts";
import { TRICKS } from "./tricks";
import { introWeek } from "../curriculum/weeks";
import { ALSO_FAIR } from "./fair";
import { drillable, drillQuestion, pickDrills, titleGivesAway } from "./pick";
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
      for (const c of q.choices.filter((x) => !x.correct)) {
        expect(p.concepts, p.slug).not.toContain(c.concept);
        expect(ALSO_FAIR[p.slug] ?? [], p.slug).not.toContain(c.concept);
        expect(["arrays", "strings", "loops"], p.slug).not.toContain(c.concept);
      }
      expect(new Set(q.choices.map((c) => c.label)).size).toBe(4);
      expect(q.why).toContain("Reach for it when:");
    }
  });

  it("offers wrong options a student could really confuse: a known mix-up or the same week, at least 80% of the time", () => {
    let near = 0, total = 0;
    for (const p of drillable(CURRICULUM)) {
      for (const c of drillQuestion(p, CURRICULUM).choices.filter((x) => !x.correct)) {
        total++;
        if (confused(p.primary, c.concept) || introWeek.get(c.concept) === p.week) near++;
      }
    }
    expect(near / total).toBeGreaterThanOrEqual(0.8);
  });

  it("lists fair alternatives only for real roadmap problems, never the main technique itself", () => {
    for (const [slug, cs] of Object.entries(ALSO_FAIR)) {
      const p = CURRICULUM.find((x) => x.slug === slug);
      expect(p, slug).toBeTruthy();
      expect(cs, slug).not.toContain(p!.primary);
    }
  });

  it("has a one-sentence trick for every core problem: the insight, not the technique's name", () => {
    const slugs = new Set(sources.problems.map((p) => p.slug));
    for (const [slug, t] of Object.entries(TRICKS)) {
      expect(slugs.has(slug), slug).toBe(true);
      expect(t.length, slug).toBeGreaterThanOrEqual(40);
      expect(t.length, slug).toBeLessThanOrEqual(160);
      expect(t.endsWith("."), slug).toBe(true);
      const p = CURRICULUM.find((x) => x.slug === slug)!;
      expect(t.toLowerCase(), slug).not.toBe(displayName(p.primary).toLowerCase());
    }
    for (const p of CURRICULUM.filter((x) => x.tier === "core")) expect(TRICKS[p.slug] || p.lesson === "built", p.slug).toBeTruthy();
  });

  it("never drills a problem whose name is its technique", () => {
    const bs = CURRICULUM.find((p) => p.slug === "binary-search")!;
    expect(titleGivesAway(bs)).toBe(true);
    expect(drillable(CURRICULUM).map((p) => p.slug)).not.toContain("binary-search");
    expect(titleGivesAway(CURRICULUM.find((p) => p.slug === "two-sum")!)).toBe(false);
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
