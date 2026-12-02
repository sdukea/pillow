# ADR 0024: A calm welcome until the first lesson is finished

**Status:** accepted, 2026-12-03. Refines ADR 0023.

## Context

ADR 0023 made Your Pillow (Today, the shelf, the path) the home for
everyone. The product owner found it intimidating as a first screen: a new
student meets empty boxes and a 16-week plan before doing anything, which
mostly says "this is a lot of work".

## Decision

Home has two faces:
- **Until the first lesson is finished: a calm welcome.**
  - "Pillow" and one sentence: "Understand interview problems, one idea at
    a time."
  - One button: "Try your first problem". It opens the next problem on the
    student's path, which is Two Sum for a beginner, or the lesson for the
    week placement put them in.
  - If a lesson is already under way, the button reads "Continue <problem>".
  - A quiet link for students who already know some DSA: "Find your level".
  - The search box, below.
- **After the first finished lesson: Your Pillow.**

Placement ends with "Start your first problem", which goes straight to that
problem.

## Consequences

- **A student who started a lesson without finishing it** keeps the welcome.
  Anything due is still waiting in `/today`.
- **Your Pillow's first-visit wording is gone,** since it can no longer
  appear ("Start here", "First problem").
