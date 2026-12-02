# ADR 0020: Simplify: search, one menu, and problems as slideshows

**Status:** accepted, 2026-11-29. Decisions 1 (search-only Home and the menu) and 4 (friendly name, then the term) are superseded by ADR 0023.

## Context

By P9, Pillow did a lot, and it showed. The product owner found it
unintuitive even for someone who already knows DSA:

- **Too many front doors.** Home offered search, Start here, placement,
  the roadmap, interviews, the map, reviews and notes.
- **Renamed concepts.** Names like "Halving" or "Look for what you need"
  hid the terms students already know.
- **A wall before the answer.** A locked seven-step lesson stood between
  a student and the solution.
- **Three overlapping screens per problem:** learn, playground and full
  lesson.
- **Exposed internals:** concept states, dimensions and recall
  percentages.

## Decisions (made with the product owner)

1. **Home is search only.** One quiet menu button in the corner leads to
   Roadmap, Review, Mock interview and Your map. Nothing else is on Home.
2. **A problem is a slideshow on one screen that never scrolls.** Each
   slide carries the least information needed for one "aha" moment, and
   teaching is visual first.
3. **Students can ask on every slide.** Each slide offers the two or three
   questions students actually have, answered instantly. For now they're
   curated: drawn from each lesson's reviewed content, so they work
   offline on the static site. A live "ask anything" box will plug into
   the same place once a server and API key exist; that's a paid,
   external commitment, deferred.
4. **Friendly name, then the DSA term:** "Halving (binary search)". The
   friendly name makes it resonate; the term makes it stick and connects
   it to interviews.
5. **The engine stays.** Traces, measured growth, the evidence log, the
   student model, FSRS reviews, placement and interviews all remain.
   They surface only where they help: what's next, and simple marks.

## Consequences

- The slideshow replaces the seven-step learn flow as the problem page.
  The playground and full lesson leave navigation. (2026-12-01: both were
  removed; the playground's race moved onto the compare slide.)
- Evidence still flows from the slideshow: the "aha" slide asks the key
  question before revealing the trick, and the last slide is a recall
  check.
- Every slide must fit a phone screen without scrolling, which limits how
  much any slide can say. That's the point.
