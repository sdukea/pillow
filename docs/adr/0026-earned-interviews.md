# ADR 0026: Mock interviews are earned, familiar and short to read

**Status:** accepted, 2026-12-09 (Brief 2, Phase D)

## Context

Mock interviews were open from the first visit and drew from all of
`INTERVIEWS`, most of which needed patterns no lesson taught yet (graphs,
dynamic programming). The report was a five-row table.

Brief 2 asks for four changes:
- lock the interview until three patterns are learned;
- draw problems only from learned patterns, so the problem is unseen but the
  pattern familiar;
- make the student ask their own first question;
- end with a three-line report.

## Decisions

1. **Unlocked at three learned patterns.**
   - A pattern is learned when a lesson on it is finished: the lesson's main
     roadmap technique, counted once (`patternsLearned`).
   - Until then, a locked card says how close the student is ("1 of 3
     patterns"), lists the patterns so far, and links to the next lesson.
   - Placement answers don't unlock it. A student placed at week 16 still
     needs three finished lessons. The brief says "learned", and placement
     tests recognition only.
2. **Only familiar patterns.** Every interview names its `pattern`. It's
   offered only if a finished lesson taught that concept
   (`familiarConcepts`, built from the lesson's concepts).
3. **Weeks 1 to 5 are covered.** Five new interviews were added, each tied
   to a pattern a built lesson teaches:
   - Valid Anagram (hash maps);
   - Valid Palindrome (two pointers);
   - Best Time to Buy and Sell Stock (sliding window);
   - Daily Temperatures (stacks);
   - Find Minimum in Rotated Sorted Array (binary search).

   Each has a reference solution that the tests run on every case and
   measure for growth. The earlier interviews (DP and graphs) stay,
   waiting for their lessons.
4. **Clarify starts unprompted.** Before the checklist, the student types the
   first question they'd ask. It's shown back to them and kept in the
   report, but not graded.
5. **A three-line report:**
   - what went well (the best stage);
   - the one thing to fix (the first missed stage, else the first partial
     one);
   - a button that adds that concept to Today.

   The full stage table is folded away under "The full report". The concept
   is the interview's pattern, or time complexity for the cost stage.
6. **Today takes chosen concepts.** They're kept in `pillow.focus` and come
   first in Today as a fix, until answered right there. Home and Your Pillow
   count them as due.

## Consequences

- A new student never meets an interview they couldn't recognise.
- The unlock is about finished lessons, so it grows as lessons are added.
