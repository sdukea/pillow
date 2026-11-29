// The student model: a pure function from evidence to a state per concept. No percentages and no
// hidden scores. Every state comes with the evidence that produced it, so the map can explain
// itself and the student can trust it.
//
//   unseen      nothing yet
//   seen        watched it, never answered anything about it
//   learning    has answered, but not consistently right yet
//   shaky       needs work: the latest answer showed a named misconception, or two of the last
//               three answers were wrong (one slip alone keeps it at learning)
//   understood  (for a concept a lesson teaches in code: only once working code was written for it)
//               at least two right answers without hints, from different tasks or problems, the
//               most recent one right, AND either retention (right in two sessions at least 8 hours
//               apart) or transfer (right in two different problems). Answering correctly seconds
//               after being shown something is short-term memory, not understanding.
// Reviews are scheduled by FSRS (./fsrs.ts): the concept's graded evidence is replayed into a memory
// state (stability, difficulty), and a learning or understood concept is due when the chance of
// recalling it falls to 90%. Right without a hint rates Good, right with a hint Hard, wrong Again.

import { CONCEPTS, type ConceptId } from "./concepts";
import { type Evidence, inAProblem } from "./evidence";
import { type Misconception, misconceptionById } from "./misconceptions";
import { dueAt, type Memory, type Rating, recallNow, review } from "./fsrs";
import { conceptNeedsCode } from "./codeConcepts";

export type State = "unseen" | "seen" | "learning" | "shaky" | "understood";

export interface ConceptState {
  id: ConceptId;
  state: State;
  /** FSRS memory, replayed from the graded evidence. */
  memory?: Memory;
  /** The chance of recalling it now (0–1), when there's a memory. */
  recall?: number;
  /** For learning and understood concepts: when it's next worth reviewing, and whether that's now. */
  reviewAt?: number;
  due: boolean;
  /** The evidence behind the state, newest first. */
  evidence: Evidence[];
  /** Misconceptions shown since the last right answer without hints: what still seems off. */
  misconceptions: Misconception[];
  /** One sentence explaining the state, from the evidence. */
  why: string;
}

const SESSION_GAP = 8 * 3_600_000;

export function assess(log: Evidence[], now = Date.now()): Map<ConceptId, ConceptState> {
  const out = new Map<ConceptId, ConceptState>();
  for (const c of CONCEPTS) out.set(c.id, judge(c.id, log.filter((e) => e.concepts.includes(c.id)), now));
  return out;
}

function judge(id: ConceptId, events: Evidence[], now: number): ConceptState {
  const evidence = [...events].sort((a, b) => b.at - a.at);
  const graded = evidence.filter((e) => e.correct !== undefined);
  // Misconceptions shown since the last clean right answer still stand.
  const lastClean = graded.findIndex((e) => e.correct && !e.hinted);
  const recent = lastClean === -1 ? graded : graded.slice(0, lastClean);
  const misconceptions = [...new Set(recent.flatMap((e) => (e.misconception ? [e.misconception] : [])))]
    .map((m) => misconceptionById.get(m)).filter((m): m is Misconception => !!m);
  const memory = remember(graded);
  const base = { id, evidence, misconceptions, memory, recall: memory && recallNow(memory, now) };
  if (!evidence.length) return { ...base, state: "unseen", due: false, why: "Not met yet." };
  if (!graded.length) return { ...base, state: "seen", due: false, why: "Watched, but not tested yet. Seeing isn’t understanding." };

  const latest = graded[0];
  if (!latest.correct) {
    // One slip isn't a pattern (PILLOW_BRIEF 3.2): a concept needs work only after a named
    // misconception, or two wrong answers among the last three.
    const m = latest.misconception && misconceptionById.get(latest.misconception);
    const recentMisses = graded.slice(0, 3).filter((e) => !e.correct).length;
    if (m) return { ...base, state: "shaky", due: true, why: `You seemed to think ${m.belief}.` };
    if (recentMisses >= 2) return { ...base, state: "shaky", due: true, why: `Missed twice recently, most recently: ${latest.detail}.` };
    const reviewAt = memory && dueAt(memory);
    return { ...base, state: "learning", reviewAt, due: !!reviewAt && now >= reviewAt, why: `One slip: ${latest.detail}. Get the next one right and it’s back on track.` };
  }
  const clean = graded.filter((e) => e.correct && !e.hinted);
  const sources = new Set(clean.map((e) => `${e.task}|${e.problem}`));
  // Placement-check answers show what a student knew coming in, but never count as using a concept
  // in another problem: they're one sitting, about many concepts.
  const problems = new Set(clean.filter(inAProblem).map((e) => e.problem));
  const span = clean.length ? clean[0].at - clean[clean.length - 1].at : 0;
  const lasting = problems.size >= 2 || span >= SESSION_GAP;
  // A concept a lesson teaches in code isn't understood until working code has been written for it.
  const wroteIt = !conceptNeedsCode(id) || clean.some((e) => e.task === "implement");
  if (clean.length >= 2 && sources.size >= 2 && lasting && wroteIt) {
    const reviewAt = dueAt(memory!);
    const due = now >= reviewAt;
    return {
      ...base, state: "understood", reviewAt, due,
      why: due ? "Understood before. Time to check it’s still there." : `Answered right ${clean.length} times without hints.`,
    };
  }
  const need = Math.max(0, 2 - clean.length);
  if (!need && sources.size >= 2 && lasting && !wroteIt) {
    const reviewAt = memory && dueAt(memory);
    return { ...base, state: "learning", reviewAt, due: !!reviewAt && now >= reviewAt, why: "You know it. Now write it once: a lesson’s Your turn slide, fast enough, without peeking." };
  }
  const reviewAt = memory && dueAt(memory);
  return {
    ...base, state: "learning", reviewAt, due: !!reviewAt && now >= reviewAt,
    why: need
      ? `Right so far. ${need} more right answer${need > 1 ? "s" : ""} without hints to show it’s understood.`
      : sources.size < 2 ? "Right so far. Show it in another kind of question too."
      : "Right today. Recall it in a later session, or use it in another problem, to show it lasts.",
  };
}

/** Replay graded evidence, oldest first, into an FSRS memory. */
function remember(gradedNewestFirst: Evidence[]): Memory | undefined {
  let m: Memory | null = null;
  for (let i = gradedNewestFirst.length - 1; i >= 0; i--) {
    const e = gradedNewestFirst[i];
    const rating: Rating = !e.correct ? 1 : e.hinted ? 2 : 3;
    m = review(m, rating, e.at);
  }
  return m ?? undefined;
}

/** Counts by state, for a one-line summary. */
export function summarize(states: Map<ConceptId, ConceptState>) {
  const counts: Record<State, number> = { unseen: 0, seen: 0, learning: 0, shaky: 0, understood: 0 };
  let due = 0;
  for (const s of states.values()) { counts[s.state]++; if (s.due && (s.state === "understood" || s.state === "learning")) due++; }
  return { ...counts, due };
}
