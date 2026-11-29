// Every problem in the library must trace cleanly on its example and pass spec validation:
// the same checks the build runs, so a broken lesson fails the tests too.
import { describe, expect, it } from "vitest";
import { validateSpec } from "../../engine/interpreter/validate";
import { prepare } from "../../engine/interpreter/viewmodel";
import { fixtureSource, traceCPython } from "../../engine/testing/trace";
import { PROBLEMS } from "./problems";

describe("problem library", () => {
  it("has unique slugs and approach ids", () => {
    expect(new Set(PROBLEMS.map((p) => p.slug)).size).toBe(PROBLEMS.length);
    for (const p of PROBLEMS) expect(new Set(p.approaches.map((a) => a.id)).size).toBe(p.approaches.length);
  });

  for (const problem of PROBLEMS) {
    for (const approach of problem.approaches) {
      it(`${problem.title} / ${approach.name}: traces, validates, and renders every moment`, () => {
        const source = fixtureSource(approach.solution);
        const trace = traceCPython({ source, entry: approach.entry, args: problem.example });
        expect(trace.ok).toBe(true);
        expect(validateSpec(approach.spec, source, [trace])).toEqual([]);
        const p = prepare(trace, approach.spec);
        for (let i = 0; i < p.moments.length; i++) expect(() => p.view(i)).not.toThrow();
        expect(p.view(p.moments.length - 1).final).toBe(true);
      });
    }
  }

  it("Two Sum's example makes brute force do visibly more work than the hash map", () => {
    const two = PROBLEMS.find((p) => p.slug === "two-sum")!;
    const steps = two.approaches.map((a) => traceCPython({ source: fixtureSource(a.solution), entry: a.entry, args: two.example }).steps.length);
    expect(steps[0]).toBeGreaterThan(steps[1]);
  });
});

// ------------------------------------------------------------------ lessons
import { measureLesson } from "./measure";
import { validateLesson } from "./validateLesson";

describe("lessons", () => {
  for (const problem of PROBLEMS.filter((p) => p.lesson)) {
    it(`${problem.title}: every line is explained and narrated, checks are valid, and complexity matches measurement`, async () => {
      const measured = await measureLesson(problem, fixtureSource, traceCPython);
      expect(validateLesson(problem, measured)).toEqual([]);
    });
  }

  it("the validator rejects a complexity claim that doesn't match reality", async () => {
    const two = PROBLEMS.find((p) => p.slug === "two-sum")!;
    const measured = await measureLesson(two, fixtureSource, traceCPython);
    const lying = { ...two, lesson: { ...two.lesson!, approaches: { ...two.lesson!.approaches, "brute-force": { ...two.lesson!.approaches["brute-force"], complexity: { ...two.lesson!.approaches["brute-force"].complexity, time: "n" as const } } } } };
    expect(validateLesson(lying, measured).join("\n")).toMatch(/claims O\(n\) time, but measured growth looks like O\(n²\)/);
  });

  it("the validator rejects a lesson with an unexplained line", async () => {
    const rev = PROBLEMS.find((p) => p.slug === "reverse-linked-list")!;
    const measured = await measureLesson(rev, fixtureSource, traceCPython);
    const notes = { ...rev.lesson!.approaches["in-place"].notes };
    delete notes[6];
    const missing = { ...rev, lesson: { ...rev.lesson!, approaches: { ...rev.lesson!.approaches, "in-place": { ...rev.lesson!.approaches["in-place"], notes } } } };
    expect(validateLesson(missing, measured).join("\n")).toMatch(/line 6 runs but has no explanation/);
  });
});

describe("slow-run explanations don't answer the growth question that follows", () => {
  it("never name the slow way's Big-O before it's asked", async () => {
    const { PROBLEMS } = await import("./problems");
    for (const p of PROBLEMS.filter((x) => x.lesson)) {
      const slow = p.lesson!.approaches[p.approaches[0].id];
      expect(slow.predict!.why, p.slug).not.toMatch(/O\([^)]*\)/);
    }
  });
});

describe("edge cases respect the problem's own guarantees", () => {
  it("every edge case satisfies the problem's precondition and input rules (PILLOW_BRIEF 4.3)", async () => {
    const { PROBLEMS } = await import("./problems");
    const { RULES } = await import("./inputs");
    const { traceCPython } = await import("../../engine/testing/trace");
    for (const p of PROBLEMS.filter((x) => x.lesson)) {
      for (const args of p.lesson!.edgeCases) {
        const shown = JSON.stringify(args.map((a) => (a.kind === "value" ? a.value : a.values)));
        if (p.precondition) {
          const t = traceCPython({ source: p.precondition, entry: "valid", args, countOnly: true });
          expect(t.result, `${p.slug} ${shown} breaks the precondition`).toBe(true);
        }
        p.inputs.forEach((f, i) => {
          if (!f.rule) return;
          const a = args[i];
          expect(RULES[f.rule](a.kind === "value" ? a.value : a.values), `${p.slug} ${shown}: ${f.name}`).toBeNull();
        });
      }
    }
  });
});
