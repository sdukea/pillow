# ADR 0021: The understanding brief, applied to the slideshow

**Status:** accepted, 2026-11-29

## Context

`PILLOW_BRIEF.md` sets one goal: every problem a student opens, they
should still be able to explain a week later, and they should spot the
same trick in a problem they've never seen.

- **Who it's for:** lazy students who guess and skip, and weak students
  who get stuck.
- **How it works:** measurement first, then five phases.

The brief was written against the seven-step learn flow (overview, beats,
predictions inside runs, "Skip for Now"). ADR 0020 replaced that flow with
a non-scrolling slideshow on the same day. The brief says not to silently
override an ADR, so the product owner was asked, and chose to apply the
brief to the slideshow.

## Decisions

1. **The slideshow stays (ADR 0020).** Each brief item is mapped onto
   slides:
   - **"Beat" means "slide".** Drop-off is measured per slide.
   - **Predictions live on the run slides.** A prediction pauses the run.
     After a wrong answer the run stays paused on an explanation until the
     student presses Continue (brief 1.3), which keeps it a single screen
     with no scrolling.
   - **Recall questions become slides,** or parts of slides: typed
     expressions, Parsons ordering, tap-the-element, and the "Which trick?"
     drill.
   - **"Your turn" is the solve beat.** Run is the primary action; skipping
     opens the Parsons version rather than moving on, and is recorded.
2. **Gates, where guessing would otherwise succeed.** ADR 0020 made every
   slide optional. The brief requires that "a lazy student never succeeds
   by guessing or skipping". So a slide that asks a question records the
   first answer as evidence: a guess counts as what it is. And the slides
   that carry the lesson's key evidence (the aha, the recall, your turn)
   can't be skipped by tapping Next past them. A weak student always has a
   way forward: hints, explanations, and the Parsons version.
3. **Measure first.** A hidden `/stats` page shows understanding rate,
   drop-off and guess rate, computed locally from data that never leaves
   the browser. Each phase must improve them.
4. **One phase at a time.** Each phase finishes with the tests, a
   `PROJECT.md` update, and screenshots for the product owner, before the
   next phase starts.

## Consequences

- Some items are already true of the slideshow:
  - the first slide doesn't reveal the trick (1.1);
  - the aha slide explains every wrong answer (1.2);
  - search no longer promises "any problem" (the start of Phase 5).
- Content-format changes (a `why` on every question, a `concepts` list
  per prediction, `diagnoses`) apply to all six lessons in the same phase,
  so validation stays green.
