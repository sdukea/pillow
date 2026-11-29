// A problem as a slideshow (ADR 0020): one screen, never scrolling, one "aha" per slide. This file
// decides what each slide says and which questions a student can ask on it. Everything comes from
// the lesson's reviewed content, so the answers are as trustworthy as the lesson, and work offline.
import type { Problem } from "../content/problems";
import { conceptById, displayName, type ConceptId } from "../knowledge/concepts";

export type SlideKind = "problem" | "slow" | "waste" | "aha" | "fast" | "compare" | "try" | "keep";

/** A question a student can tap on a slide, and its answer; some answers are shown as a picture. */
export interface Ask { q: string; a: string; visual?: { kind: "hashing"; key: number | string } }

export interface Slide {
  kind: SlideKind;
  /** A few words at the top of the slide. */
  eyebrow: string;
  /** The one idea of the slide. */
  title: string;
  asks: Ask[];
}

/** Text from lessons uses `code` and **bold**; slides show it plain where it's a single line. */
const plain = (s: string) => s.replace(/\*\*([^*]+)\*\*/g, "$1");
const ask = (q: string, a: string | undefined): Ask[] => (a && a.trim() ? [{ q, a: plain(a) }] : []);
const join = (xs: string[]) => xs.map(plain).join(" ");

/** A key from the problem's own example to hash: the first number, or the first letter. */
function hashKey(problem: Problem): number | string {
  for (const arg of problem.example) {
    if (arg.kind !== "value") continue;
    const v = arg.value;
    if (Array.isArray(v) && typeof v[0] === "number") return v[0];
    if (typeof v === "string" && v.length) return v[0];
    if (typeof v === "number") return v;
  }
  return 7;
}

/** Every concept the lesson teaches, across both approaches. */
export function taughtBy(problem: Problem): ConceptId[] {
  return [...new Set(problem.approaches.flatMap((a) => problem.lesson!.approaches[a.id].concepts))] as ConceptId[];
}

/** What to know first: prerequisites of what it teaches, never the taught concepts themselves (which would spoil the trick). */
export function buildsOn(problem: Problem): ConceptId[] {
  const taught = new Set<string>(taughtBy(problem));
  return [...new Set(taughtBy(problem).flatMap((c) => conceptById.get(c)?.requires ?? []))].filter((c) => !taught.has(c)) as ConceptId[];
}

export function buildSlides(problem: Problem): Slide[] {
  const lesson = problem.lesson!;
  const slowA = problem.approaches[0], fastA = problem.approaches.at(-1)!;
  const slow = lesson.approaches[slowA.id], fast = lesson.approaches[fastA.id];
  const key = lesson.reasoning.at(-1)!;
  const pattern = lesson.compare.pattern;
  const fastConcept = fast.concepts.find((c) => c !== "complexity" && c !== "loops" && c !== "arrays") as ConceptId | undefined;

  return [
    {
      kind: "problem", eyebrow: problem.title, title: problem.summary,
      asks: [
        ...ask("What should it return?", lesson.understand.output),
        ...ask("What are the limits?", join(lesson.understand.constraints)),
        ...ask("What is this really testing?", lesson.understand.testing),
      ],
    },
    {
      kind: "slow", eyebrow: "The obvious way", title: slowA.name,
      asks: [
        ...ask("Why start here?", slow.intuition),
        ...ask("What is it doing?", join(slow.steps)),
        ...ask("How fast is it?", slow.complexity.timeWhy),
      ],
    },
    {
      kind: "waste", eyebrow: "The problem with it", title: plain(lesson.card.waste),
      asks: [
        ...ask("Why can’t we stop here?", slow.whyNotEnough),
        ...ask("What work repeats?", fast.insight?.repeatedWork),
        ...ask("Is it at least correct?", "Yes. It finds the right answer every time. It just does far more work than it needs to as the input grows."),
      ],
    },
    {
      kind: "aha", eyebrow: "Think first", title: key.ask,
      asks: [
        ...key.hints.map((h, i) => ({ q: i === 0 ? "Give me a hint" : "Another hint", a: plain(h) })),
        ...ask("What’s the key observation?", fast.insight?.observation),
      ],
    },
    {
      kind: "fast", eyebrow: fastConcept ? displayName(fastConcept) : "The fast way", title: fastA.name,
      // Where O(1) lookup first appears, show how it works instead of asking students to take it on faith.
      asks: fast.concepts.includes("hash-lookup") ? [
        ...ask("Why does it work?", fast.correctness?.whyCorrect),
        { q: "How can a lookup take one step?", a: "The key is turned into a number (its hash), and the remainder after dividing by the table’s size picks a bucket. Looking a key up goes straight to its bucket: no scanning.", visual: { kind: "hashing" as const, key: hashKey(problem) } },
        ...ask("What stays true the whole time?", fast.correctness?.invariant),
      ] : [
        ...ask("Why does it work?", fast.correctness?.whyCorrect),
        ...ask("What stays true the whole time?", fast.correctness?.invariant),
        ...ask("What does it cost?", fast.complexity.timeWhy),
      ],
    },
    {
      kind: "compare", eyebrow: "Measured, not claimed", title: `${slowA.name} vs ${fastA.name}`,
      asks: [
        ...ask("What’s the trade-off?", lesson.compare.tradeoffs),
        ...ask("Does it use more memory?", fast.complexity.spaceWhy),
        ...ask("How was this measured?", `Each bar is a real run, counting ${slow.complexity.counted}, on ${plain(lesson.growth.describe)}.`),
      ],
    },
    {
      kind: "try", eyebrow: "Your turn", title: "Write the fast way yourself",
      asks: [
        ...ask("Where do I start?", plain(lesson.card.trick)),
        ...ask("How will it be checked?", "Against the reference solution, on the example, the edge cases and random inputs. Then it’s run on bigger inputs to see whether it grows as slowly as the fast way."),
        ...ask("What edge cases matter?", lesson.understand.constraints.length ? join(lesson.understand.constraints) : undefined),
      ],
    },
    {
      kind: "keep", eyebrow: pattern.name, title: plain(lesson.card.trick),
      asks: [
        ...ask("How do I spot it next time?", lesson.card.recognize),
        ...(lesson.followUps ?? []).slice(0, 2).map((f) => ({ q: plain(f.ask), a: plain(f.answer) })),
      ],
    },
  ];
}
