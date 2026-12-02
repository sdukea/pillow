# ADR 0022: Honest evidence: no screen records what the student didn't earn

**Status:** accepted, 2026-12-02 (Brief 2, Phase A)

## Context

`PILLOW_BRIEF_2.md` found that two of the five secondary screens recorded
evidence the student hadn't earned:
- **Review printed the answer as the label above the question** ("Graphs ·
  When to use it", then "Which one do you reach for?" with Graphs as a
  choice).
- **Review asked about lessons the student never opened.** After only Two
  Sum, it asked "Which trick solves Binary Search?", whose name answers it.
- **"Which trick?" offered random wrong options** (Union-find for Valid
  Anagram), so elimination beat understanding.
- **A drill used up a mock-interview problem,** because any evidence counted
  as "met".

The student model, reviews and readiness are all built on this evidence, so
it had to be fixed first.

## Decisions

1. **"Learned a problem" means lesson evidence.** `learnedProblems()`
   counts only tasks done inside a lesson (exposure, predict, complexity,
   recall, reason, implement), and not a review of them. A drill, a placement
   answer or a review doesn't count.
   - Reviews ask only about learned problems.
   - Interviews treat a problem as used only after a lesson or an interview.
2. **Nothing shown before an answer may contain it.** Review shows the kind
   of question until it's answered, and a test checks every review question.
   - A problem whose title names its technique ("Binary Search") is never
     asked "which trick solves it?", in reviews, the drill, or its own page.
   - The drill hides the title until the answer is in.
3. **The refresher is about what was asked:** the problem's trick and how
   to spot it, why it grows as it does, or the line that came next.
4. **Wrong options are plausible, never fair.**
   - **Plausible:** distractors come from a hand-written list of real
     confusions (`CONFUSIONS` in the concept data), then the same roadmap
     week, then earlier weeks. At least 80% must share a week or a known
     confusion with the answer.
   - **Never fair:** plausible options turned up techniques that also solve
     the problem (Counting for Valid Anagram, BFS for Number of Islands). The
     curriculum's tags come from interview lists' topic labels, which are
     coarse, so a hand-reviewed `ALSO_FAIR` list per problem keeps those out.
   - Basic data types are never offered.
5. **"The trick" is the insight, in a sentence.**
   - The 73 core problems without a lesson each have one, written by hand in
     Pillow's own words (`src/drill/tricks.ts`).
   - Problems without one say "The technique" instead.
   - The brief asked for these to be drafted with the AI pipeline. That
     needs an API key, so they were written by hand instead. Like the
     pipeline's drafts, they still need a person to review them.

## Consequences

- Review sessions for a new student are shorter: mostly "when to use it"
  questions, until they've done lessons that teach the concept.
- Fewer problems are drillable (62 of 73), since titles that answer the
  question are left out.
- `CONFUSIONS`, `ALSO_FAIR` and `TRICKS` are hand-curated. They need the
  same review as lesson content, and are the first thing to check when a
  student disputes a drill answer.
