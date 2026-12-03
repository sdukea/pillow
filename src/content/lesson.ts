// The lesson format: everything a problem needs beyond its code and visualization spec.
// Prose fields support `code` and **bold**.

import type { GrowthClass } from "../../engine/analysis/growth";
import type { Arg } from "../../engine/tracer/types";
import type { ConceptId } from "../knowledge/concepts";
import type { MisconceptionId } from "../knowledge/misconceptions";

/** An optional, ungraded question that asks the learner to commit to an idea. */
export interface Check {
  question: string;
  options: string[];
  answer: number;
  /** Why the answer is right, shown after any choice. */
  explain: string;
}

/** What one line does. Every line that runs needs one; the build fails otherwise. */
export interface LineNote {
  what: string;
  why: string;
  /** Variables or structures the line changes. Omit for lines that only read. */
  affects?: string;
  /** What would go wrong without the line, or with a tempting variation of it. */
  ifRemoved: string;
}

export interface Complexity {
  /** The class the measurements must match. */
  time: GrowthClass;
  space: GrowthClass;
  /**
   * How to show it, when the class alone would mislead. For example recursion on trees uses
   * O(h) memory: measured on a balanced tree that's O(log n), but a lopsided tree reaches O(n).
   */
  timeLabel?: string;
  spaceLabel?: string;
  /** The operation we count, in plain words, e.g. "comparisons of two numbers". */
  counted: string;
  timeWhy: string;
  spaceWhy: string;
}

export interface ApproachLesson {
  /** The concepts this approach exercises (ids from src/knowledge/concepts.ts). */
  concepts: ConceptId[];
  /** What each thing on screen is, as the student sees it: "i: the first number of the pair". */
  legend: { name: string; means: string }[];
  /** Chapter heading, e.g. "Check every pair". */
  headline: string;
  intuition: string;
  /** How someone might come up with this approach themselves. */
  discovery: string;
  /** The algorithm in plain English, one step per item. */
  steps: string[];
  /** For a better approach: the reasoning that leads to it from the previous one. */
  insight?: {
    inefficiency: string;
    repeatedWork: string;
    observation: string;
    technique: string;
    whyItWorks: string;
    tradeoffs: string;
  };
  notes: Record<number, LineNote>;
  complexity: Complexity;
  /** For brute force: why we can't stop here. */
  whyNotEnough?: string;
  /** Required on the last (optimal) approach. */
  correctness?: Correctness;
  /** The question asked during this approach's run. Required on every approach. */
  predict?: Prediction;
  /**
   * For long, repetitive runs: the line that starts each pass (the outer loop). The first pass, the
   * pass with the question and the last pass play in full; the others are summed up in one line,
   * e.g. "{n} more numbers try their partners too", with a control to show every step.
   */
  compress?: { line: number; summary: string };
  check?: Check;
}

/**
 * The whole idea, sharp enough to keep: what the slow way does, what it wastes, the trick, and how
 * to spot the pattern next time. Each line is short (the build enforces it). This is what the
 * learn screen shows and what goes into the learner's note.
 */
/** Why the approach is right, not just fast: what stays true, why the answer follows, and why it stops. */
export interface Correctness {
  /** What's true every time round the loop (or for every call). */
  invariant: string;
  /** Why the invariant makes the returned answer right. */
  whyCorrect: string;
  /** Why it finishes, and in how many steps. */
  ends: string;
}

/**
 * A question asked while an approach runs: about what it means, never just where a pointer goes.
 * The run pauses at the first moment `line` has just run (and `when`, if given, holds).
 */
export interface Prediction {
  line: number;
  when?: string;
  ask: string;
  /** Exactly one is correct. */
  choices: { text: string; correct?: boolean }[];
  /** Why the right answer is right: shown after any answer, and the run waits after a wrong one. */
  why: string;
  /** The concepts this question tests (not every concept of the approach). */
  concepts: ConceptId[];
}

/**
 * Recall, not recognition (PILLOW_BRIEF 2.2): after the aha, the student writes the trick's key
 * line themselves. Their expression is graded by evaluating it on each binding of `cases`, against
 * `answer`, so equivalent forms (target - x, -x + target) are right too.
 */
export interface Recall {
  ask: string;
  /** Shown before the input, e.g. "need =". */
  prefix: string;
  answer: string;
  /** Variable bindings to grade on. Lists and dicts are plain JSON. */
  cases: Record<string, unknown>[];
  hint: string;
  why: string;
  concepts: ConceptId[];
}

/** What an interviewer asks next, and what changes in the answer. */
export interface FollowUp {
  ask: string;
  answer: string;
  concepts: ConceptId[];
}

export interface Card {
  /** The slow way, as an instruction: "Try every pair of numbers." */
  slow: string;
  /** What it wastes: "Each number gets paired with every other one." */
  waste: string;
  /** The trick, in one or two short sentences. */
  trick: string;
  /** How to recognise the pattern: "Looking for a pair that adds up? Store what you've seen." */
  recognize: string;
}

/** One answer in a reasoning step. Wrong answers say which misconception they reveal. */
export interface ReasoningChoice {
  text: string;
  correct?: boolean;
  /** For a wrong answer: the misconception it reveals (src/knowledge/misconceptions.ts). */
  misconception?: MisconceptionId;
  /** What the student sees after picking it: why it's right, or what's wrong with it. */
  reply: string;
}

/**
 * One Socratic question on the way to the trick: the student derives the idea instead of being
 * told it. Exactly one right answer; up to two hints, each of which weakens the evidence.
 */
export interface ReasoningStep {
  ask: string;
  concepts: ConceptId[];
  choices: ReasoningChoice[];
  hints: string[];
}

export interface Lesson {
  card: Card;
  /** Two or three questions that lead from the slow way to the trick. */
  reasoning: ReasoningStep[];
  understand: {
    statement: string;
    inputs: { name: string; meaning: string }[];
    output: string;
    /** A hand-worked walk through the example, one sentence per item. */
    walkthrough: string[];
    constraints: string[];
    /** What the problem is really testing. */
    testing: string;
    check?: Check;
  };
  /** Keyed by approach id, in the order they're taught. */
  approaches: Record<string, ApproachLesson>;
  compare: {
    tradeoffs: string;
    takeaways: string[];
    pattern: { name: string; recognize: string; alsoUsedIn: string[] };
  };
  /**
   * Inputs of growing size used to measure each approach. Sizes should double so growth is easy
   * to read (and to classify). Make the input a worst case for the approaches being compared.
   */
  growth: {
    sizes: number[];
    spaceSizes: number[];
    input: (n: number) => Arg[];
    /** What the input of size n looks like, finishing "Each point is a real run on …". */
    describe: string;
  };
  /**
   * Inputs that exercise rarely-run lines (no answer, an empty list). The build traces them,
   * validates narration on them, and counts their lines as lines that need explanations.
   */
  edgeCases: Arg[][];
  /** One to three follow-up questions an interviewer might ask. */
  followUps?: FollowUp[];
  /** The key line to write after the aha. Required. */
  recall?: Recall;
  /**
   * Common bugs, matched by their symptom (PILLOW_BRIEF 4.2): `when` is an expression over `got`,
   * `expected` and the inputs, e.g. "len(got) == 2 and got[0] == got[1]"; `say` explains the cause.
   */
  diagnoses?: { when: string; say: string }[];
  /** Before any method: the student does it by hand on the example (Brief 2, C). Required. */
  tryFirst?: TryFirst;
  /** A near-identical roadmap problem to use the trick on straight away (Brief 2, C). Required. */
  twin?: Twin;
}

/**
 * Try it first: one action on the example, then "how did you do it?". Never graded: it's there so
 * the obvious way answers a question the student already has. Either tap elements of the first
 * input (`tap`: the indices that answer it) or pick from `choices` (`answer`: the right index).
 */
export interface TryFirst {
  ask: string;
  tap?: number[];
  choices?: string[];
  answer?: number;
  /** Shown after the attempt: the answer, briefly. */
  reveal: string;
  /** Three ways a student might have done it, in plain words. The first is the obvious way. */
  strategies: string[];
}

/**
 * The twin: a roadmap problem solved by the same trick. The student names its technique (as in
 * Which trick?) and picks its key line. Right answers are transfer evidence.
 */
export interface Twin {
  slug: string;
  keyLine: { ask: string; right: string; wrong: string[] };
}
