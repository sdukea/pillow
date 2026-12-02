# ADR 0023: Your Pillow is the home

**Status:** accepted, 2026-12-02 (Brief 2, Phase B); shown only after a first finished lesson since ADR 0024. Supersedes ADR 0020's
first two decisions: "Home is search only" and the menu, and the "friendly
name, then the DSA term" naming.

## Context

ADR 0020 made Home a search box, with everything else behind one menu.
`PILLOW_BRIEF_2.md` found that this hid what a student comes back for:
- **Five menu items:** Roadmap, Review, Which trick?, Mock interview and
  Your map.
- **Notes were saved but never shown.**
- **Weak concepts only appeared at the bottom of the map.**

The product owner asked for one home called **Your Pillow**, with search
kept at the top.

## Decisions

1. **One home, three sections, no menu.** Search stays at the top. Below it,
   in order:
   - **Today:** one card, one button.
   - **Your shelf:** one card per finished lesson.
   - **Your path:** the 16 weeks.

   Everything else is a link under the path: Concepts, all 205 problems,
   placement, and mock interviews.
2. **Today merges Review and Which trick?** A session of about ten minutes
   mixes three things, in this order:
   - weak concepts to fix (at most three);
   - reviews that FSRS says are due;
   - two or three Which trick? items from the current week.

   With nothing to fix or review, the card points to the next lesson
   instead, so it never rewards just opening the app. `/review` and `/drill`
   redirect to `/today`.
3. **The shelf is the student's own record.**
   - **What a card shows:** the trick, how to spot it, the key line they
     typed, their own one-line explanation (Phase C), and a mistake they
     made.
   - **How fresh it is:** a status from the FSRS memory of the problem's
     main concept.
   - **Tapping a card** opens a 60-second recap at `/p/<slug>/recap`: the
     trick, the key frame of the fast run (just after its prediction
     point), and their words. The full lesson is one tap further.
4. **One definition of progress.** A problem is one of four things:
   - **learned:** its lesson is finished, which saves its shelf card;
   - **started:** the student worked on it without finishing;
   - **recognised:** they named its trick in Which trick?;
   - **not yet.**

   The roadmap used to say "0 solved" while showing "Practised". The
   mastery model's "understood" still needs clean evidence; "learned" is
   about finishing the lesson.
5. **The path shows readiness only once it's earned.**
   - **Before any pattern is understood:** "Week 1: arrays and hashing. First
     problem: Two Sum".
   - **After that:** "3 of 27 patterns · week 2 of 16".
   - **The current week** opens to its patterns as checkpoints, with the
     plain-English line under each, and its problems with their states.
   - **Concepts** (the graph and the reference cards) are ordered by roadmap
     week.
6. **One name per concept,** the one students meet in interviews:
   - "Brute force", not "Every pair (brute force)".
   - "Binary search", not "Halving (binary search)".
   - The plain-English line stays underneath where there's room.
7. **Week 1 defaults to the Monday that puts today in the current week,** so
   "You're here" is true until the student sets their own date.

## Consequences

- **Home loads the curriculum.** The sections load as a separate chunk after
  the search box, about 0.4 s later in development.
- **The hamburger menu is gone,** along with its "due" dot. The Today card
  says what's due instead.
- **Which trick? is no longer a standalone page.** Without anything due,
  students meet it on planned problem pages and in Today sessions.
