import { describe, expect, it } from "vitest";
import { CURRICULUM } from "../curriculum/curriculum";
import { parseSolved } from "./parse";
import { buildPlan, nextInPlan, touched } from "./plan";

const pair = (slug: string, status: string | null) => ({ stat: { question__title_slug: slug, question__title: slug }, status });
const list = (pairs: unknown[], user_name = "someone") => JSON.stringify({ user_name, stat_status_pairs: pairs });
const read = (t: string) => parseSolved(t, CURRICULUM);
const message = (t: string) => { const r = read(t); return r.ok ? "" : r.message; };

describe("reading a LeetCode list", () => {
  it("takes only accepted problems, and counts the ones off the roadmap too", () => {
    expect(read(list([pair("two-sum", "ac"), pair("3sum", "notac"), pair("coin-change", null), pair("some-obscure-problem", "ac")])))
      .toEqual({ ok: true, solved: ["two-sum"], total: 2 });
  });

  it("takes names, numbered names, table rows and links", () => {
    const r = read("1. Two Sum\nValid Parentheses\n15. 3Sum\tMed.\t38%\n242. Valid Anagram   Easy  66%\nhttps://leetcode.com/problems/coin-change/description/");
    expect(r.ok && [...r.solved].sort()).toEqual(["3sum", "coin-change", "two-sum", "valid-anagram", "valid-parentheses"]);
  });

  it("says what's wrong: signed out, cut off, the wrong page, a username, nothing", () => {
    expect(message(list([pair("two-sum", null)], ""))).toContain("Sign in");
    expect(message(list([pair("two-sum", null)]))).toContain("No solved problems");
    expect(message(list([pair("two-sum", "ac")]).slice(0, -20))).toContain("cut off");
    expect(message('{"a":1}')).toContain("isn’t the problem list");
    for (const u of ["some_user", "https://leetcode.com/u/some_user/"]) expect(message(u)).toContain("username");
    expect(message("  ")).toContain("Paste");
    expect(message("hello there, this is not a list")).toContain("No problems found");
    expect(message('{"stat_status_pairs":[null,{"status":"ac"}]}')).toBeTruthy();
  });
});

describe("the plan", () => {
  const solved = new Set(["two-sum", "contains-duplicate", "3sum", "merge-intervals"]);

  it("refresh: one problem for each pattern touched, in roadmap order, lessons first", () => {
    const plan = buildPlan("refresh", solved, new Set(), CURRICULUM);
    expect(plan.map((i) => i.problem.primary)).toEqual(touched(solved, CURRICULUM));
    expect(new Set(plan.map((i) => i.problem.primary))).toEqual(new Set(["hash-map", "hash-set", "two-pointers", "intervals"]));
    expect(plan.find((i) => i.problem.primary === "hash-map")).toMatchObject({ problem: { slug: "two-sum" }, again: true });
    // A pattern met only in a non-lesson problem gets its lesson, if there is one.
    expect(buildPlan("refresh", new Set(["min-stack", "asteroid-collision"]), new Set(), CURRICULUM).some((i) => i.problem.slug === "valid-parentheses" && !i.again)).toBe(true);
  });

  it("continue: core problems not solved yet, gaps first, never one already solved", () => {
    const plan = buildPlan("continue", solved, new Set(), CURRICULUM);
    expect(plan.every((i) => i.problem.tier === "core" && !solved.has(i.problem.slug))).toBe(true);
    expect(plan.map((i) => i.problem.week)).toEqual([...plan.map((i) => i.problem.week)].sort((a, b) => a - b));
    expect(plan[0].problem.week).toBe(1);
  });

  it("moves on once a problem is done, and ends", () => {
    const first = nextInPlan(buildPlan("refresh", solved, new Set(), CURRICULUM))!;
    expect(nextInPlan(buildPlan("refresh", solved, new Set([first.slug]), CURRICULUM))!.slug).not.toBe(first.slug);
    expect(nextInPlan(buildPlan("refresh", solved, new Set(CURRICULUM.map((p) => p.slug)), CURRICULUM))).toBeNull();
  });
});
