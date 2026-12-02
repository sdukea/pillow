import { describe, expect, it } from "vitest";
import type { Evidence } from "../knowledge/evidence";
import { assess } from "../knowledge/model";
import { WEEKS } from "./curriculum";
import { defaultStart, weekDates } from "./weeks";
import { currentWeek, nextProblem, placementWeek, progressOf } from "./roadmap";

const DAY = 86_400_000;
const NONE = new Set<string>();
const ev = (over: Partial<Evidence>): Evidence => ({ at: 0, task: "predict", problem: "two-sum", concepts: ["hash-map"], detail: "x", ...over });

/** Evidence that makes each concept understood: two clean answers from different tasks, days apart. */
function understand(concepts: string[]): Evidence[] {
  return concepts.flatMap((c) => [
    ev({ at: 0, task: "predict", problem: "a", concepts: [c as never], correct: true }),
    ev({ at: 2 * DAY, task: "recall", problem: "b", concepts: [c as never], correct: true }),
    ev({ at: 2 * DAY + 1, task: "implement", problem: "b", concepts: [c as never], correct: true }), // some are taught in code
  ]);
}

describe("the roadmap", () => {
  it("starts a new student at week 1, on the first problem with a lesson", () => {
    const states = assess([]);
    expect(currentWeek(states)).toBe(1);
    expect(nextProblem(states, [], NONE)?.slug).toBe("two-sum");
  });

  it("moves on once a week's concepts are understood, from evidence alone", () => {
    const log = understand(WEEKS[0].introduces);
    const states = assess(log, 3 * DAY);
    expect(currentWeek(states)).toBe(2);
  });

  it("one definition of progress: learned means the lesson was finished; started, recognised and new below it", () => {
    const finished = new Set(["two-sum"]);
    expect(progressOf([], "two-sum", NONE)).toBe("new");
    expect(progressOf([ev({ task: "exposure" })], "two-sum", NONE)).toBe("started");
    expect(progressOf([ev({ task: "implement", correct: true })], "two-sum", NONE)).toBe("started");
    expect(progressOf([ev({ task: "exposure" })], "two-sum", finished)).toBe("learned");
    expect(progressOf([ev({ task: "drill", correct: true })], "two-sum", NONE)).toBe("recognised");
    expect(progressOf([ev({ task: "drill", correct: false })], "two-sum", NONE)).toBe("new");
    expect(progressOf([ev({ task: "recall", review: true })], "two-sum", NONE)).toBe("new");
  });

  it("skips learned problems", () => {
    expect(nextProblem(assess([]), [], new Set(["two-sum"]))?.slug).not.toBe("two-sum");
  });

  it("defaults week 1 so that today falls in the current week", () => {
    const today = new Date(2026, 11, 2); // Wednesday 2 December 2026
    expect(defaultStart(1, today)).toBe("2026-11-30");
    expect(defaultStart(3, today)).toBe("2026-11-16");
    const { from, to } = weekDates(3, defaultStart(3, today));
    expect(from <= today && today <= to).toBe(true);
  });

  it("places from the placement check's right answers, and starts the roadmap there", () => {
    const diag = (week: number): Evidence => ev({ task: "diagnostic", problem: "diagnostic", week, facet: "recognition", concepts: ["arrays"], correct: true });
    expect(placementWeek([])).toBe(1);
    const log = [diag(1), diag(2), diag(3)];
    expect(placementWeek(log)).toBe(4);
    expect(currentWeek(assess(log), log)).toBe(4);
    expect(nextProblem(assess(log), log, NONE)?.slug).toBe("valid-parentheses");
    // A gap means the check stopped there.
    expect(placementWeek([diag(1), diag(3)])).toBe(2);
  });
});
