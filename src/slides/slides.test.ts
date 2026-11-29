import { describe, expect, it } from "vitest";
import { PROBLEMS } from "../content/problems";
import { buildSlides } from "./slides";

describe("problem slideshows", () => {
  for (const p of PROBLEMS.filter((x) => x.lesson)) {
    it(`${p.slug}: eight slides, one idea each, with real questions to ask`, () => {
      const slides = buildSlides(p);
      expect(slides.map((s) => s.kind)).toEqual(["problem", "slow", "waste", "aha", "fast", "compare", "try", "keep"]);
      for (const s of slides) {
        expect(s.title.trim().length, `${s.kind} title`).toBeGreaterThan(0);
        // Short enough to fit a slide: one idea, not a paragraph.
        expect(s.title.length, `${s.kind} title is too long: ${s.title}`).toBeLessThanOrEqual(140);
        expect(s.asks.length, `${s.kind} asks`).toBeGreaterThanOrEqual(2);
        expect(s.asks.length).toBeLessThanOrEqual(3);
        for (const a of s.asks) {
          expect(a.q.trim().length).toBeGreaterThan(0);
          expect(a.a.trim().length, `${s.kind}: ${a.q}`).toBeGreaterThan(10);
          expect(a.a).not.toMatch(/\*\*/);
        }
        expect(new Set(s.asks.map((a) => a.q)).size, `${s.kind}: repeated questions`).toBe(s.asks.length);
      }
    });
  }
});
