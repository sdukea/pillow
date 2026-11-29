import { describe, expect, it } from "vitest";
import { prepare } from "../../engine/interpreter/viewmodel";
import { fixtureSource, traceCPython } from "../../engine/testing/trace";
import { PROBLEMS } from "../content/problems";
import { planSkips, summaryText } from "./compress";
import { predictionMoment } from "./predict";

describe("shortening long runs", () => {
  for (const p of PROBLEMS.filter((x) => x.lesson)) {
    for (const a of p.approaches) {
      const c = p.lesson!.approaches[a.id].compress;
      if (!c) continue;
      it(`${p.slug} / ${a.name}: keeps the first and last pass and the question, and skips repeats`, () => {
        const prepared = prepare(traceCPython({ source: fixtureSource(a.solution), entry: a.entry, args: p.example }), a.spec);
        const ask = predictionMoment(prepared, p.lesson!.approaches[a.id].predict!);
        const skips = planSkips(prepared, c.line, [ask]);
        expect(skips.length).toBeGreaterThan(0);
        const last = prepared.moments.length - 1;
        for (const s of skips) {
          expect(s.from).toBeGreaterThan(0);
          expect(s.to).toBeLessThan(last);
          expect(ask < s.from || ask > s.to).toBe(true);
        }
        const skipped = skips.reduce((n, s) => n + s.to - s.from + 1, 0);
        expect(skipped / prepared.moments.length).toBeGreaterThan(0.2);
        expect(summaryText(c.summary, skips[0])).toMatch(/^….*\(\d+ steps\)…$/);
      });
    }
  }

  it("leaves short runs alone", () => {
    const p = PROBLEMS.find((x) => x.slug === "two-sum")!;
    const a = p.approaches[0];
    const prepared = prepare(traceCPython({ source: fixtureSource(a.solution), entry: a.entry, args: p.example }), a.spec);
    expect(planSkips(prepared, 999, [])).toEqual([]);
  });
});
