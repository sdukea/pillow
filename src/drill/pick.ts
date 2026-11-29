// "Which trick?" (PILLOW_BRIEF 2.3): read a problem's statement, name the technique that solves it,
// then see why in one line. Recognising the trick in an unseen problem is the skill that transfers
// to interviews, and it doesn't need a full lesson, so it covers every core roadmap problem.
import type { CurriculumProblem } from "../curriculum/curriculum";
import { conceptById, displayName, type ConceptId } from "../knowledge/concepts";
import type { Evidence } from "../knowledge/evidence";
import type { ConceptState } from "../knowledge/model";
import { STATEMENTS } from "./statements";

export interface DrillQuestion {
  slug: string;
  title: string;
  url: string;
  statement: string;
  concept: ConceptId;
  choices: { concept: ConceptId; label: string; correct: boolean }[];
  /** Why, in one line: when to reach for the technique. */
  why: string;
}

function shuffle<T>(xs: T[], seed: string): T[] {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const out = [...xs];
  for (let i = out.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    const j = h % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Problems the drill can ask about: those with a statement in Pillow's words. */
export const drillable = (all: CurriculumProblem[]) => all.filter((p) => STATEMENTS[p.slug]);

/**
 * The question for a problem. The right answer is its main technique; the three wrong ones are other
 * techniques the drill teaches, never any technique the problem is tagged with (those could be fair
 * answers too).
 */
export function drillQuestion(p: CurriculumProblem, all: CurriculumProblem[], seed = ""): DrillQuestion {
  const techniques = [...new Set(drillable(all).map((x) => x.primary))];
  const wrong = shuffle(techniques.filter((c) => !p.concepts.includes(c)), `${p.slug}:${seed}`).slice(0, 3);
  const choices = shuffle([p.primary, ...wrong], `${p.slug}:order:${seed}`).map((c) => ({ concept: c, label: displayName(c), correct: c === p.primary }));
  return {
    slug: p.slug, title: p.title, url: p.url, statement: STATEMENTS[p.slug], concept: p.primary, choices,
    why: `${displayName(p.primary)}. Reach for it when: ${conceptById.get(p.primary)!.useWhen}`,
  };
}

/**
 * A drill session: first, problems for concepts due for review (FSRS), then problems the roadmap has
 * reached that haven't been drilled yet, then any other undrilled ones. Never the same problem twice.
 */
export function pickDrills(all: CurriculumProblem[], log: Evidence[], states: Map<ConceptId, ConceptState>, week: number, n = 5): CurriculumProblem[] {
  const pool = drillable(all);
  const drilled = new Set(log.filter((e) => e.task === "drill").map((e) => e.problem));
  const due = new Set([...states.values()].filter((s) => s.due).map((s) => s.id));
  const out: CurriculumProblem[] = [];
  const take = (ps: CurriculumProblem[]) => { for (const p of ps) if (out.length < n && !out.includes(p)) out.push(p); };
  take(pool.filter((p) => due.has(p.primary)).sort((a, b) => Number(drilled.has(a.slug)) - Number(drilled.has(b.slug))));
  take(pool.filter((p) => !drilled.has(p.slug) && p.week <= week));
  take(pool.filter((p) => !drilled.has(p.slug)));
  take(pool);
  return out;
}
