# ADR 0024: A calm home for everyone; Your Pillow one link away

**Status:** accepted, 2026-12-03. Refines ADR 0023.

## Context

ADR 0023 made Your Pillow (Today, the shelf, the path) the home. The product
owner found it intimidating: a new student meets empty boxes and a 16-week
plan before doing anything. A first fix showed a welcome only until the first
finished lesson. The product owner then asked for the calm home for
everyone.

## Decision

1. **Home (`/`) is the same calm screen for every student:**
   - "Pillow" and one sentence: "Understand interview problems, one idea at
     a time."
   - One button for the one next step.
   - One quiet link.
   - The search box, below.
2. **The button is whatever comes next,** in this order:
   - "Start today's session" when something is due (weak concepts or FSRS
     reviews);
   - "Continue <problem>" for a lesson under way;
   - "Next problem" for a returning student;
   - "Try your first problem" for a new one.

   Next and first problems come from the student's path, so placement
   counts.
3. **The link:**
   - A new student sees "Already know some? Find your level".
   - A returning student sees "Your Pillow: your shelf and your path",
     which opens `/pillow`.
4. **Your Pillow lives at `/pillow`.** Today and the recap return there.
   Placement ends with "Start your first problem".

## Consequences

- **Students never land on a dashboard.** The shelf, path and readiness are
  there when they want them.
- **Due reviews aren't hidden:** they become home's one button.

## Update, 2026-12-31: something to do, not something to read

The calm home still felt cold: a slogan and a column of links on black.
- **A new student is greeted with a puzzle.** Six pillows with numbers, and
  "Tap two that make 10". It's Two Sum by hand, never recorded, and the
  button then reads "Learn the trick" and opens that lesson. The numbers
  differ from the lesson's own first slide.
- **A returning student gets "Welcome back",** one sentence on what's next,
  and a pillow for each finished lesson, which opens its recap.
- **Home has its own colours:** indigo by night, periwinkle by day. Every
  other screen stays neutral, where colour means state.
- One button, the quiet links and search are unchanged.
