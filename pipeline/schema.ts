// Zod schemas for briefs and drafts. The draft schema is sent to the model as a structured-output
// format, so the response is always parseable; everything about whether it's *right* is checked
// afterwards by pipeline/validate.ts. Compile-time checks below keep these schemas and the app's
// types (src/content/draft.ts) in step.

import { z } from "zod";
import type { Brief, Draft } from "../src/content/draft";
import { PATTERNS } from "../src/content/problems";
import { CONCEPTS, type ConceptId } from "../src/knowledge/concepts";
import { MISCONCEPTIONS, type MisconceptionId } from "../src/knowledge/misconceptions";

const text = z.string();
const GROWTH = ["1", "log n", "n", "n log n", "n²"] as const;
const TAGS = ["init", "loop", "compare", "lookup", "update", "move", "branch", "call", "return"] as const;

const Check = z.object({
  question: text,
  options: z.array(text).describe("Two to four options."),
  answer: z.number().int().describe("Index of the correct option."),
  explain: text.describe("Why the answer is right, shown after any choice."),
});

const View = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("array"), id: text, of: text.describe("Expression for the list or string, e.g. \"nums\"."), label: text.optional(),
    pointers: z.array(text).optional().describe("Integer variables drawn under cells, e.g. [\"i\", \"j\"]."),
    range: z.object({ from: text, to: text, label: text.optional() }).optional().describe("Inclusive band, e.g. a window from left to right."),
  }),
  z.object({ kind: z.literal("map"), id: text, of: text, label: text.optional() }),
  z.object({ kind: z.literal("set"), id: text, of: text, label: text.optional() }),
  z.object({ kind: z.literal("stack"), id: text, of: text, label: text.optional() }),
  z.object({ kind: z.literal("queue"), id: text, of: text, label: text.optional() }),
  z.object({ kind: z.literal("vars"), id: text, show: z.array(text).describe("Scalar expressions to watch."), label: text.optional() }),
  z.object({ kind: z.literal("linked-list"), id: text, pointers: z.array(text), label: text.optional() }),
  z.object({
    kind: z.literal("tree"), id: text, root: text, current: text, label: text.optional(),
    waiting: text.optional().describe("A list or queue of nodes waiting to be handled, e.g. \"queue\"."),
    showReturns: z.boolean().optional().describe("Show each call's return value on its node. Default true; false for non-recursive code."),
  }),
  z.object({ kind: z.literal("call-stack"), id: text, show: z.array(text), label: text.optional() }),
  z.object({
    kind: z.literal("grid"), id: text, of: text.describe("Expression for a list of lists: a DP table or a matrix, e.g. \"dp\"."), label: text.optional(),
    pointers: z.array(z.object({ row: text, col: text, label: text.optional() })).optional().describe("Cells to mark, e.g. the one being filled: [{ row: \"r\", col: \"c\" }]."),
  }),
  z.object({ kind: z.literal("heap"), id: text, of: text.describe("A list kept as a heap with heapq."), label: text.optional() }),
  z.object({
    kind: z.literal("graph"), id: text, of: text.describe("An adjacency dict or list: graph[u] lists u's neighbours or (neighbour, weight) pairs."), label: text.optional(),
    directed: z.boolean().optional(), visited: text.optional(), current: text.optional(), frontier: text.optional(),
  }),
  z.object({ kind: z.literal("union-find"), id: text, of: text.describe("Union-find's parent list or dict."), label: text.optional(), start: z.number().int().optional() }),
]);

const Approach = z.object({
  id: text.describe("kebab-case, e.g. \"brute-force\"."),
  name: text.describe("Short switcher label, e.g. \"Brute force\"."),
  concepts: z.array(z.enum(CONCEPTS.map((c) => c.id) as [ConceptId, ...ConceptId[]])).describe("The concepts this approach exercises."),
  legend: z.array(z.object({ name: text, means: text })).describe("What each pointer, variable and structure on screen means, in a few words: i → \"the first number of the pair\"."),
  solution: text.describe("Python source defining the brief's entry function. Nothing else at top level."),
  spec: z.object({
    views: z.array(View),
    lines: z.array(z.object({
      line: z.number().int(),
      tag: z.enum(TAGS).optional(),
      narrate: z.array(z.object({ when: text.optional(), text })).describe("First entry whose `when` holds is shown. End with one that has no `when`."),
      focus: z.object({ view: text, key: text.optional(), index: text.optional(), cells: z.array(z.tuple([text, text])).optional().describe("Grid cells this line reads, as [row, col] expressions.") }).optional(),
    })),
  }),
  headline: text,
  intuition: text,
  discovery: text,
  steps: z.array(text),
  insight: z.object({ inefficiency: text, repeatedWork: text, observation: text, technique: text, whyItWorks: text, tradeoffs: text }).optional()
    .describe("Required for every approach after the first; omit for the first."),
  notes: z.array(z.object({ line: z.number().int(), what: text, why: text, affects: text.optional(), ifRemoved: text })),
  complexity: z.object({
    time: z.enum(GROWTH), space: z.enum(GROWTH), timeLabel: text.optional(), spaceLabel: text.optional(),
    counted: text, timeWhy: text, spaceWhy: text,
  }),
  whyNotEnough: text.optional().describe("Required for the first approach; omit for the last."),
  correctness: z.object({
    invariant: text.describe("What's true every time round the loop, or for every call."),
    whyCorrect: text.describe("Why that makes the returned answer right."),
    ends: text.describe("Why it finishes, and in how many steps."),
  }).optional().describe("Required for the last (optimal) approach."),
  predict: z.object({
    line: z.number().int().describe("The run pauses right after this line runs (the first time, or the first time `when` holds)."),
    when: text.optional(),
    ask: text.describe("A question about what the code means or will do, never just where a pointer moves."),
    choices: z.array(z.object({ text, correct: z.boolean().optional() })).min(3),
    why: text.describe("Why the right answer is right; shown after any answer."),
    concepts: z.array(z.enum(CONCEPTS.map((c) => c.id) as [ConceptId, ...ConceptId[]])),
  }).optional().describe("Required on every approach: one question asked during its run."),
  check: Check.optional(),
});

const Reasoning = z.array(z.object({
  ask: text.describe("A short Socratic question that moves the student one step from the slow way towards the trick."),
  concepts: z.array(z.enum(CONCEPTS.map((c) => c.id) as [ConceptId, ...ConceptId[]])),
  choices: z.array(z.object({
    text: text,
    correct: z.boolean().optional().describe("Exactly one choice per step is correct."),
    misconception: z.enum(MISCONCEPTIONS.map((m) => m.id) as [MisconceptionId, ...MisconceptionId[]]).optional().describe("For a wrong choice: the misconception it reveals, if one fits."),
    reply: text.describe("Shown after picking it: why it's right, or exactly what's wrong with it."),
  })).describe("Three choices: one correct, two plausible wrong ones."),
  hints: z.array(text).describe("One or two hints, each a small nudge, never the answer itself."),
})).describe("Two or three steps that lead from the slow way to the trick.");

export const DraftSchema = z.object({
  summary: text,
  reasoning: Reasoning,
  card: z.object({
    slow: text.describe("The slow way as an instruction, at most 60 characters: \"Try every pair of numbers.\""),
    waste: text.describe("What the slow way wastes, at most 70 characters."),
    trick: text.describe("The trick, at most 90 characters, in plain words a beginner remembers."),
    recognize: text.describe("How to spot the pattern next time, at most 70 characters: \"Looking for a pair that adds up? Store what you've seen.\""),
  }),
  example: z.object({ values: text.describe("JSON array, one value per input field."), label: text.describe("How it reads, e.g. nums = [2, 7], target = 9.") }),
  understand: z.object({
    statement: text,
    inputs: z.array(z.object({ name: text, meaning: text })),
    output: text,
    walkthrough: z.array(text),
    constraints: z.array(text),
    testing: text,
    check: Check.optional(),
  }),
  approaches: z.array(Approach).describe("Exactly two: a first approach, then the better one."),
  compare: z.object({
    tradeoffs: text,
    takeaways: z.array(text),
    pattern: z.object({ name: text, recognize: text, alsoUsedIn: z.array(text) }),
  }),
  growth: z.object({
    sizes: z.array(z.number().int()).describe("Five doubling sizes."),
    spaceSizes: z.array(z.number().int()).describe("Three or more of the smaller sizes."),
    describe: text,
    generator: text.describe("Python source defining make_input(n) -> list with one value per input field: a worst case of size n."),
  }),
  edgeCases: z.array(text).describe("Each a JSON array, one value per input field."),
  followUps: z.array(z.object({
    ask: text.describe("A follow-up an interviewer might ask, e.g. \"What if the input were sorted?\""),
    answer: text.describe("What changes in the approach, and its new cost."),
    concepts: z.array(z.enum(CONCEPTS.map((c) => c.id) as [ConceptId, ...ConceptId[]])),
  })).min(1).max(3).optional().describe("One to three follow-up questions."),
  recall: z.object({
    ask: text.describe("After the aha, ask the student to write the trick's key line, e.g. \"Now write it: the partner that x needs.\""),
    prefix: text.describe("Shown before the input, e.g. \"need =\"."),
    answer: text.describe("The expression, in Pillow's expression language, e.g. \"target - x\"."),
    cases: z.array(z.record(z.string(), z.unknown())).min(2).describe("Variable bindings to grade on: plain JSON values."),
    hint: text, why: text,
    concepts: z.array(z.enum(CONCEPTS.map((c) => c.id) as [ConceptId, ...ConceptId[]])),
  }).optional().describe("Required: the key line to write after the aha."),
  diagnoses: z.array(z.object({
    when: text.describe("A symptom, as an expression over got, expected and the inputs, e.g. \"len(got) == 2 and got[0] == got[1]\"."),
    say: text.describe("The likely cause, and how to fix it."),
  })).optional().describe("Common bugs, matched by symptom."),
  tryFirst: z.object({
    ask: text.describe("One action on the example before any method, e.g. \"Find the pair by hand: tap two numbers that add up to 9.\""),
    tap: z.array(z.number().int()).optional().describe("Indices of the first input to tap that answer it, if it's a list, string or linked list."),
    choices: z.array(text).optional().describe("Otherwise, short answers to pick from."),
    answer: z.number().int().optional().describe("The index of the right choice."),
    reveal: text.describe("The answer, briefly, shown after the attempt."),
    strategies: z.array(text).length(3).describe("Three ways a student might have done it by hand; the first is the obvious way."),
  }).optional().describe("Required: try it first, never graded."),
  twin: z.object({
    slug: text.describe("A near-identical roadmap problem solved by the same trick (its LeetCode slug)."),
    keyLine: z.object({
      ask: text.describe("A question about its key line, e.g. \"Which line spots the duplicate?\""),
      right: text, wrong: z.array(text).min(2).describe("Plausible lines, about as long as the right one."),
    }),
  }).optional().describe("Required: a twin problem to use the trick on straight away."),
});

const Field = z.object({
  name: text,
  type: z.enum(["int", "int-list", "string", "tree", "linked-list"]),
  min: z.number().int().optional(),
  max: z.number().int().optional(),
  hint: text.optional(),
  rule: z.enum(["sorted-unique", "brackets-only"]).optional(),
});

export const BriefSchema = z.object({
  slug: text.regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  title: text,
  leetcode: z.object({ number: z.number().int(), slug: text }),
  pattern: z.enum(PATTERNS),
  statement: text,
  entry: text.regex(/^[a-z_][a-z0-9_]*$/),
  inputs: z.array(Field).min(1),
  examples: z.array(z.object({ values: z.array(z.unknown()), expected: z.unknown() })).min(2),
  precondition: text.optional(),
  guidance: text.optional(),
});

// The schemas must produce exactly the app's types.
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
const draftMatches: Same<z.infer<typeof DraftSchema>, Draft> = true;
const briefMatches: Same<Omit<z.infer<typeof BriefSchema>, "examples">, Omit<Brief, "examples">> = true;
void draftMatches; void briefMatches;
