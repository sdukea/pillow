// Lesson validation, run at build time (and in tests). A lesson ships only if every line that runs
// has an explanation and narration, every check question is well formed, and every complexity it
// claims matches what was measured.

import { classify, type GrowthClass } from "../../engine/analysis/growth";
import { gradeRecall } from "../slides/recall";
import { parse } from "../../engine/interpreter/expr";
import { conceptById } from "../knowledge/concepts";
import { misconceptionById } from "../knowledge/misconceptions";
import type { Problem } from "./problems";
import sources from "../curriculum/sources.json";
import { STATEMENTS } from "../drill/statements";

const ROADMAP = new Set(sources.problems.map((p) => p.slug));

export interface Measured {
  sizes: number[];
  spaceSizes: number[];
  approaches: Record<string, { steps: number[]; space: number[]; lines: number[] }>;
}

/** Prompts that only ask about pointer mechanics: the answer is on screen, and it teaches nothing. */
export const POINTER_ONLY = /\bwhere (does|will|do)\b.*\b(point|go|move|land|end up)\b|\bwhich (index|cell|node) (does|will)\b.*\b(point|move)/i;

export function validateLesson(problem: Problem, measured: Measured): string[] {
  const lesson = problem.lesson;
  if (!lesson) return [];
  const out: string[] = [];
  const checkOf = (where: string, c?: { options: string[]; answer: number }) => {
    if (c && !(c.answer >= 0 && c.answer < c.options.length)) out.push(`${where}: the check's answer isn't one of its options`);
  };
  checkOf("understand", lesson.understand.check);

  // Reasoning: a few well-formed questions, each with one right answer and real misconceptions.
  if (lesson.reasoning.length < 2 || lesson.reasoning.length > 3) out.push(`reasoning has ${lesson.reasoning.length} steps; use 2 or 3`);
  for (const [i, step] of lesson.reasoning.entries()) {
    const where = `reasoning step ${i + 1}`;
    if (step.choices.length < 3) out.push(`${where}: give at least 3 choices`);
    if (step.choices.filter((c) => c.correct).length !== 1) out.push(`${where}: exactly one choice must be correct`);
    if (step.hints.length < 1 || step.hints.length > 2) out.push(`${where}: give 1 or 2 hints`);
    for (const c of step.concepts) if (!conceptById.has(c)) out.push(`${where}: unknown concept "${c}"`);
    for (const c of step.choices) {
      if (!c.reply.trim()) out.push(`${where}: every choice needs a reply`);
      if (c.misconception && !misconceptionById.has(c.misconception)) out.push(`${where}: unknown misconception "${c.misconception}"`);
      if (c.correct && c.misconception) out.push(`${where}: the correct choice can't reveal a misconception`);
    }
  }

  // The right answer mustn't stand out by being the longest, most specific option (PILLOW_BRIEF 2.1).
  const balanced = (where: string, opts: { text: string; correct?: boolean }[]) => {
    const right = opts.find((o) => o.correct);
    const wrong = opts.filter((o) => !o.correct).map((o) => o.text.length);
    if (right && wrong.length && right.text.length > 1.3 * Math.max(...wrong)) out.push(`${where}: the right answer is over 30% longer than every wrong one; make the options alike`);
  };
  lesson.reasoning.forEach((st, i) => balanced(`reasoning step ${i + 1}`, st.choices));
  for (const [id, a] of Object.entries(lesson.approaches)) if (a.predict) balanced(`approach "${id}" prediction`, a.predict.choices);

  // Every run asks one question about meaning, explains its answer, and names what it tests.
  for (const [id, a] of Object.entries(lesson.approaches)) {
    const q = a.predict;
    const where = `approach "${id}" prediction`;
    if (!q) { out.push(`${where}: every approach needs a question asked during its run`); continue; }
    if (q.choices.filter((c) => c.correct).length !== 1) out.push(`${where}: exactly one choice must be correct`);
    if (q.choices.length < 3) out.push(`${where}: give at least 3 choices`);
    if (!q.why.trim()) out.push(`${where}: explain the answer (why)`);
    if (!q.concepts.length) out.push(`${where}: name the concepts it tests`);
    for (const k of q.concepts) if (!conceptById.has(k)) out.push(`${where}: unknown concept "${k}"`);
    if (POINTER_ONLY.test(q.ask)) out.push(`${where}: ask what it means, not where a pointer moves ("${q.ask}")`);
  }

  // Recall, not recognition: the key line to write after the aha, graded by evaluation.
  const rc = lesson.recall;
  if (!rc) out.push("give a key line to write after the aha (recall)");
  else {
    if (!rc.cases.length) out.push("recall: give cases to grade on");
    if (!rc.hint.trim() || !rc.why.trim()) out.push("recall: needs a hint and a why");
    for (const k of rc.concepts) if (!conceptById.has(k)) out.push(`recall: unknown concept "${k}"`);
    if (!gradeRecall(rc, rc.answer).ok) out.push(`recall: its own answer "${rc.answer}" doesn't evaluate on every case`);
  }

  // Try it first: one action on the example, then three ways of having done it (Brief 2, C).
  const tf = lesson.tryFirst;
  if (!tf) out.push("give a try-it-first action on the example (tryFirst)");
  else {
    const first = problem.example[0];
    const size = first?.kind === "value" ? (typeof first.value === "string" ? first.value.length : Array.isArray(first.value) ? first.value.length : 0)
      : first?.kind === "linked_list" ? first.values.length : 0;
    if (!tf.ask.trim() || !tf.reveal.trim()) out.push("tryFirst: needs an ask and a reveal");
    if (tf.strategies.length !== 3) out.push(`tryFirst: give exactly 3 strategies (has ${tf.strategies.length})`);
    if (tf.tap) {
      if (!size) out.push("tryFirst: tapping needs a list, string or linked list as the first input");
      for (const i of tf.tap) if (i < 0 || i >= size) out.push(`tryFirst: tap index ${i} is outside the example`);
    } else if (!tf.choices || tf.choices.length < 2 || tf.answer === undefined || !tf.choices[tf.answer]) {
      out.push("tryFirst: give indices to tap, or choices with the right answer's index");
    }
  }

  // The twin: a real roadmap problem with a statement, and a key line to pick (Brief 2, C).
  const tw = lesson.twin;
  if (!tw) out.push("name a twin problem to use the trick on straight away (twin)");
  else {
    if (tw.slug === problem.slug) out.push("twin: must be a different problem");
    if (!ROADMAP.has(tw.slug)) out.push(`twin: "${tw.slug}" isn't a roadmap problem`);
    if (!STATEMENTS[tw.slug]) out.push(`twin: "${tw.slug}" needs a statement in Pillow's words (src/drill/statements.ts)`);
    const k = tw.keyLine;
    if (!k.ask.trim() || !k.right.trim() || k.wrong.length < 2) out.push("twin: give the key-line question, its right line and at least 2 wrong ones");
    const longestWrong = Math.max(...k.wrong.map((w) => w.length));
    if (k.right.length > longestWrong * 1.3) out.push(`twin: the right line is much longer than the wrong ones, which gives it away`);
  }

  // Bug diagnoses must at least parse.
  for (const [i, d] of (lesson.diagnoses ?? []).entries()) {
    try { parse(d.when); } catch (e) { out.push(`diagnosis ${i + 1}: ${(e as Error).message}`); }
    if (!d.say.trim()) out.push(`diagnosis ${i + 1}: say what causes it`);
  }

  // Why it's right, and what comes next in an interview.
  const order = Object.keys(lesson.approaches);
  const c = lesson.approaches[order[order.length - 1]]?.correctness;
  if (!c || !c.invariant.trim() || !c.whyCorrect.trim() || !c.ends.trim()) out.push(`approach "${order[order.length - 1]}": say why it's correct (invariant, whyCorrect, ends)`);
  const follow = lesson.followUps ?? [];
  if (follow.length < 1 || follow.length > 3) out.push(`give 1 to 3 follow-up questions (has ${follow.length})`);
  for (const [i, f] of follow.entries()) {
    if (!f.ask.trim() || !f.answer.trim()) out.push(`follow-up ${i + 1}: needs a question and an answer`);
    for (const k of f.concepts) if (!conceptById.has(k)) out.push(`follow-up ${i + 1}: unknown concept "${k}"`);
  }

  // The card is what learners keep, so it has to stay short and sharp.
  const LIMITS = { slow: 60, waste: 70, trick: 90, recognize: 70 } as const;
  for (const [k, max] of Object.entries(LIMITS) as [keyof typeof LIMITS, number][]) {
    const v = lesson.card[k]?.trim() ?? "";
    if (!v) out.push(`card.${k} is empty`);
    else if (v.length > max) out.push(`card.${k} is ${v.length} characters; keep it to ${max}`);
  }

  const ids = problem.approaches.map((a) => a.id);
  for (const id of Object.keys(lesson.approaches)) if (!ids.includes(id)) out.push(`lesson has an approach "${id}" the problem doesn't`);

  for (const approach of problem.approaches) {
    const al = lesson.approaches[approach.id];
    if (!al) { out.push(`${approach.name}: no lesson content`); continue; }
    const m = measured.approaches[approach.id];
    checkOf(approach.name, al.check);
    if (!al.concepts?.length) out.push(`${approach.name}: tag at least one concept`);
    if (!al.legend?.length) out.push(`${approach.name}: explain what's on screen (legend)`);
    for (const c of al.concepts ?? []) if (!conceptById.has(c)) out.push(`${approach.name}: unknown concept "${c}"`);

    // Every line that ran in any measurement needs a note and narration.
    for (const line of m.lines) {
      if (!al.notes[line]) out.push(`${approach.name}: line ${line} runs but has no explanation`);
      if (!approach.spec.lines[line]?.narrate?.length) out.push(`${approach.name}: line ${line} runs but has no narration`);
    }
    for (const line of Object.keys(al.notes).map(Number)) {
      if (!m.lines.includes(line)) out.push(`${approach.name}: line ${line} has an explanation but never runs`);
    }

    const time = classify(measured.sizes.map((n, i) => ({ n, value: m.steps[i] })));
    const space = classify(measured.spaceSizes.map((n, i) => ({ n, value: m.space[i] })));
    const label = (g: GrowthClass) => `O(${g})`;
    if (time !== al.complexity.time) out.push(`${approach.name}: claims ${label(al.complexity.time)} time, but measured growth looks like ${label(time)} (${m.steps.join(", ")} steps)`);
    if (space !== al.complexity.space) out.push(`${approach.name}: claims ${label(al.complexity.space)} space, but measured growth looks like ${label(space)} (${m.space.join(", ")} extra elements)`);
  }
  return out;
}
