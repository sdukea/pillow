import { describe, expect, it } from "vitest";
import type { Evidence } from "../knowledge/evidence";
import type { SlideView } from "./activity";
import { dropOff, guessRate, understandingRate } from "./metrics";

const H = 3_600_000;
const ev = (over: Partial<Evidence>): Evidence => ({ at: 0, task: "reason", problem: "two-sum", concepts: ["hash-map"], correct: true, detail: "x", ...over });
const view = (problem: string, index: number, at: number, of = 8): SlideView => ({ problem, slide: `s${index}`, index, of, at });

describe("understanding rate", () => {
  it("counts only concepts answered right later (8h+) or in another problem, never in the same sitting", () => {
    const concepts = ["hash-map", "complement"];
    expect(understandingRate([], "two-sum", concepts)).toBeNull();
    const sameSitting = [ev({ at: 0 }), ev({ at: H, concepts: ["complement"] })];
    expect(understandingRate(sameSitting, "two-sum", concepts)?.rate).toBe(0);
    const later = [...sameSitting, ev({ at: 9 * H })];
    expect(understandingRate(later, "two-sum", concepts)).toEqual({ understood: 1, of: 2, rate: 0.5 });
    const elsewhere = [...later, ev({ at: 2 * H, problem: "contains-duplicate", concepts: ["complement"] })];
    expect(understandingRate(elsewhere, "two-sum", concepts)?.rate).toBe(1);
  });

  it("ignores hinted answers, placement answers and questions about the concept itself", () => {
    const log = [ev({ at: 0 }), ev({ at: 9 * H, hinted: true }), ev({ at: H, problem: "diagnostic", task: "diagnostic" }), ev({ at: H, problem: "review", task: "recall" })];
    expect(understandingRate(log, "two-sum", ["hash-map"])?.rate).toBe(0);
  });
});

describe("drop-off", () => {
  it("finds the slide each unfinished visit ended on, splitting visits after 30 minutes away", () => {
    const views = [view("a", 0, 0), view("a", 1, 1000), view("a", 2, 2000), view("a", 0, 40 * 60_000), view("a", 7, 41 * 60_000), view("b", 0, 0), view("b", 3, 5000)];
    expect(dropOff(views)).toEqual({ left: { s2: 1, s3: 1 }, finished: 1, visits: 3 });
  });
});

describe("guess rate", () => {
  it("is the share of timed answers that were right within 2 seconds", () => {
    const log = [ev({ ms: 900 }), ev({ ms: 1900, correct: false }), ev({ ms: 6000 }), ev({}), ev({ ms: 1200 })];
    expect(guessRate(log)).toEqual({ fast: 2, of: 4, rate: 0.5 });
    expect(guessRate([])).toEqual({ fast: 0, of: 0, rate: 0 });
  });
});
