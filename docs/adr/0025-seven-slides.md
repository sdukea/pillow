# ADR 0025: Seven slides, with try it first, say it back and a twin

**Status:** accepted, 2026-12-04 (Brief 2, Phase C). Refines ADR 0020 and
ADR 0021's slideshow.

## Context

Brief 2's Phase C adds three beats to every lesson:
- **Try it first:** by hand, before any method.
- **Say it back:** in the student's own words.
- **A twin problem:** to use the trick again straight away.

Added as slides, they would have made the lesson 11 slides long. The product
owner asked for the opposite: keep only the most helpful information, give
up nothing that matters for FAANG interviews, and keep the three beats.

## Decisions

1. **Seven slides:**
   1. the problem, then try it first;
   2. the obvious way, then how its work grows;
   3. the trick;
   4. the fast way;
   5. your turn;
   6. say it back;
   7. the twin.
2. **What went, and why it's safe:**
   - **The separate "problem with it" slide** is merged into the obvious way.
     The run keeps its one question (brief 1, item 1.4), then the growth
     question follows on the same slide.
   - **The compare slide's bars** repeated the growth bars. Its one
     interview-relevant line now ends the fast run: "O(n) time · O(n) extra
     space, against O(n²) time the obvious way". Its trade-off question
     moved to the fast slide.
   - **The race on the student's own input** is gone. On the small inputs
     students type, the two approaches finish close together (27 vs 22
     lines in testing), so it didn't show the gap it was meant to.
   - **"Practise next"** is replaced by the twin.
3. **What stayed, because a brief requires it:**
   - the typed key line after the aha (brief 1, item 2.2: produce, not only
     recognise);
   - a prediction pause on both runs;
   - Big-O for time and space on both runs;
   - the shortened slow run;
   - the hashing visual;
   - "builds on" on the first slide;
   - the "you just learned" recap, now on the say-it-back slide.
4. **The three beats are light:**
   - **Try it first** is one tap or pick on the example, then "how did you do
     it?". It's never graded, never blocks Next, and has a Skip.
   - **Say it back** is one sentence, with a starter shown as the
     placeholder, then the trick next to it and a self-rating (*same idea /
     partly / missed it*). It's saved with the rating to the shelf card.
     It's self-rated, so it never blocks. The brief offered a phone word
     bank as an option; typing alone was chosen.
   - **The twin** shows a roadmap problem's statement. The student names its
     technique, then picks its key line (a pick, because they already typed
     a key line on slide 3). Both answers are recorded on the twin problem,
     so they count as transfer evidence. It's the only beat that blocks, and
     it's the last slide.
5. **A lesson is finished when its twin slide is reached.** That's when its
   card goes on the shelf.
6. **The lesson format requires `tryFirst` and `twin`.** The checker
   requires both, the AI pipeline carries both, and a twin must be a
   roadmap problem with a statement.

## Consequences

- Twins: Two Sum → Contains Duplicate, Valid Parentheses → Asteroid
  Collision, Binary Search → Search Insert Position, Longest Substring →
  Longest Repeating Character Replacement, Reverse Linked List → Reorder
  List, Maximum Depth → Balanced Binary Tree. The brief's example for Valid
  Parentheses (Minimum Remove) isn't on the roadmap.
- `/stats` drop-off now has seven slide kinds: problem, slow, aha, fast,
  try, say and twin.
