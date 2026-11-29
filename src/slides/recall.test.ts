import { describe, expect, it } from "vitest";
import { PROBLEMS } from "../content/problems";
import { gradeRecall } from "./recall";

const lesson = (slug: string) => PROBLEMS.find((p) => p.slug === slug)!.lesson!;

describe("grading a typed key line", () => {
  it("accepts every lesson's own answer", () => {
    for (const p of PROBLEMS.filter((x) => x.lesson)) expect(gradeRecall(p.lesson!.recall!, p.lesson!.recall!.answer).ok, p.slug).toBe(true);
  });

  it("accepts equivalent forms, by evaluating rather than matching text", () => {
    const r = lesson("two-sum").recall!;
    for (const typed of ["target - x", "target-x", "-x + target", "(target) - (x)"]) expect(gradeRecall(r, typed).ok, typed).toBe(true);
    expect(gradeRecall(lesson("maximum-depth-of-binary-tree").recall!, "max(right, left) + 1").ok).toBe(true);
  });

  it("rejects near misses, and says what's wrong with a typo", () => {
    expect(gradeRecall(lesson("two-sum").recall!, "x - target")).toEqual({ ok: false, reason: "wrong" });
    expect(gradeRecall(lesson("binary-search").recall!, "mid")).toEqual({ ok: false, reason: "wrong" });
    expect(gradeRecall(lesson("reverse-linked-list").recall!, "nxt")).toEqual({ ok: false, reason: "wrong" });
    expect(gradeRecall(lesson("two-sum").recall!, "targt - x")).toMatchObject({ ok: false, reason: "unknown" });
    expect(gradeRecall(lesson("two-sum").recall!, "target -")).toMatchObject({ ok: false, reason: "syntax" });
    expect(gradeRecall(lesson("two-sum").recall!, "  ")).toMatchObject({ ok: false, reason: "syntax" });
  });
});
