import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PROBLEMS, type Problem } from "../content/problems";
import { CURRICULUM } from "../curriculum/curriculum";
import type { Evidence } from "../knowledge/evidence";
import { assess } from "../knowledge/model";
import { buildToday, dueCount, SESSION_ITEMS, weekDrills } from "./session";

const D = 86_400_000;
const sourceOf = (p: Problem) => readFileSync(`engine/tracer/fixtures/${p.approaches.at(-1)!.solution}.py`, "utf8");
const ev = (over: Partial<Evidence>): Evidence => ({ at: 0, task: "predict", problem: "two-sum", concepts: ["complement"], correct: true, detail: "x", ...over });

describe("Today", () => {
  it("is empty for a new student, so the home points to the next lesson instead", () => {
    const states = assess([]);
    expect(dueCount(states)).toBe(0);
    expect(buildToday([], states, 1, PROBLEMS, CURRICULUM, sourceOf)).toEqual([]);
  });

  it("mixes weak concepts first, then due reviews, then two or three Which trick? items from this week", () => {
    const log: Evidence[] = [
      // Learned 20 days ago: due for review.
      ev({ at: 0, task: "predict" }), ev({ at: 1, task: "recall" }),
      // A named misconception: weak.
      ev({ at: 20 * D, task: "reason", concepts: ["hash-lookup"], correct: false, misconception: "lookup-scans" }),
    ];
    const states = assess(log, 20 * D + 1);
    const items = buildToday(log, states, 1, PROBLEMS, CURRICULUM, sourceOf);
    const kinds = items.map((i) => i.kind);
    expect(kinds[0]).toBe("fix");
    expect(kinds).toContain("review");
    const drills = items.filter((i) => i.kind === "drill");
    expect(drills.length).toBeGreaterThanOrEqual(2);
    expect(drills.length).toBeLessThanOrEqual(3);
    // Kinds stay in order: fixes, then reviews, then drills.
    expect([...kinds].sort((a, b) => ["fix", "review", "drill"].indexOf(a) - ["fix", "review", "drill"].indexOf(b))).toEqual(kinds);
    expect(items.length).toBeLessThanOrEqual(SESSION_ITEMS);
  });

  it("puts what the student chose to fix (from a mock interview) first, and counts it as due", () => {
    const states = assess([]);
    expect(dueCount(states, ["binary-search"])).toBe(1);
    const items = buildToday([], states, 1, PROBLEMS, CURRICULUM, sourceOf, ["binary-search"]);
    expect(items[0]).toMatchObject({ kind: "fix", focus: true, q: { concept: "binary-search" } });
    expect(items.filter((i) => i.kind === "drill").length).toBeGreaterThanOrEqual(2);
  });

  it("drills the current week first, never a week the student hasn't reached", () => {
    const picks = weekDrills(CURRICULUM, [], 2);
    expect(picks.length).toBe(3);
    expect(picks.every((p) => p.week <= 2)).toBe(true);
    expect(picks[0].week).toBe(2);
    // Once drilled, a problem moves behind this week's undrilled ones.
    const again = weekDrills(CURRICULUM, [ev({ task: "drill", problem: picks[0].slug })], 2, 10).map((p) => p.slug);
    expect(again.indexOf(picks[0].slug)).toBeGreaterThan(0);
  });
});
