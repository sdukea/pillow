// "Which trick?" (PILLOW_BRIEF 2.3): read a problem's statement, name the technique that solves it,
// then see why in one line. Recognising the trick in an unseen problem is the skill that transfers
// to interviews, and it doesn't need a full lesson, so it covers every core roadmap problem.
import type { CurriculumProblem } from "../curriculum/curriculum";
import { conceptById, confused, displayName, type ConceptId } from "../knowledge/concepts";
import { introWeek } from "../curriculum/weeks";
import type { Evidence } from "../knowledge/evidence";
import type { ConceptState } from "../knowledge/model";
import { ALSO_FAIR } from "./fair";
import { STATEMENTS } from "./statements";
import { TRICKS } from "./tricks";

export interface DrillQuestion {
  slug: string;
  title: string;
  url: string;
  statement: string;
  concept: ConceptId;
  choices: { concept: ConceptId; label: string; correct: boolean }[];
  /** Why, in one line: when to reach for the technique. */
  why: string;
  /** The insight that solves it, when one is written. */
  trick?: string;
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
export const drillable = (all: CurriculumProblem[]) => all.filter((p) => STATEMENTS[p.slug] && !titleGivesAway(p));

const BASIC = new Set<ConceptId>(["arrays", "strings", "loops"]);

/** Whether a problem's title names its own technique ("Binary Search"): then "which trick?" answers itself. */
export function titleGivesAway(p: CurriculumProblem): boolean {
  const c = conceptById.get(p.primary)!;
  const title = p.title.toLowerCase();
  return [c.name, (c as { term?: string }).term].some((n) => !!n && title.includes(n.toLowerCase().replace(/s$/, "")));
}

/**
 * How plausible a wrong technique is for this problem: a known confusion first, then a technique
 * from the same roadmap week, then from an earlier week. Later techniques the student hasn't met
 * yet come last.
 */
function plausibility(p: CurriculumProblem, c: ConceptId): number {
  const w = introWeek.get(c) ?? 16;
  return (confused(p.primary, c) ? 4 : 0) + (w === p.week ? 2 : w < p.week ? 1 : 0);
}

/**
 * The question for a problem. The right answer is its main technique. The three wrong ones are the
 * techniques a student could most plausibly confuse with it, never a technique that also solves it
 * (its tags, plus the hand-reviewed ALSO_FAIR list).
 */
export function drillQuestion(p: CurriculumProblem, all: CurriculumProblem[], seed = ""): DrillQuestion {
  const fair = new Set<ConceptId>([...p.concepts, ...(ALSO_FAIR[p.slug] ?? [])]);
  // Basic data types ("Arrays", "Strings") are never the trick being asked about.
  const techniques = [...new Set(all.map((x) => x.primary))].filter((c) => !fair.has(c) && !BASIC.has(c));
  // Shuffle first so ties break differently per problem, then keep the most plausible.
  const wrong = shuffle(techniques, `${p.slug}:${seed}`).sort((a, b) => plausibility(p, b) - plausibility(p, a)).slice(0, 3);
  const choices = shuffle([p.primary, ...wrong], `${p.slug}:order:${seed}`).map((c) => ({ concept: c, label: displayName(c), correct: c === p.primary }));
  return {
    slug: p.slug, title: p.title, url: p.url, statement: STATEMENTS[p.slug], concept: p.primary, choices,
    why: `${displayName(p.primary)}. Reach for it when: ${conceptById.get(p.primary)!.useWhen}`,
    trick: TRICKS[p.slug],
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
