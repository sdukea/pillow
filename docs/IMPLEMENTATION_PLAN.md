# Implementation plan and tracker

The living plan. Update a milestone's status, with its completion evidence,
in the same commit that finishes it. `docs/PROJECT.md` is the session
log; this file is the plan.

## Phase 0 — Source audit (2026-11-22)

Audited by reading the code, running `tsc` (clean), 158 unit tests (all
pass), 35 end-to-end tests (all pass; 94 seconds in CI) and the
production build (passes; main bundle 581 KB).

### Current architecture

```
                        build time (Node + CPython)                                   browser (static site, GitHub Pages)
 engine/tracer/fixtures/*.py ─► tracer.py (sys.settrace) ─► traces ─┐        ┌─► interpreter: moments, changes, VizSpec → view models
 src/content/lessons/*.ts ──────────────────────────────────────────┼─► build ┤   React screens: Home · Learn (7 steps) · Map · Playground · Lesson
 engine/interpreter/fixtures/specs.ts (VizSpec per approach) ───────┘ validate│   Pyodide worker ─► same tracer.py: live inputs and students' own code
   validateSpec · measureLesson · validateLesson (coverage, complexity)       │   localStorage: evidence log, notes, drafts
                                                                              └─► knowledge: concepts · misconceptions · model · questions · recommend
 offline / server (Node 25+, never in the browser)
 pipeline/ (Claude drafts → 5 checks in engine/sandbox) ─► promote (named reviewer) ─► src/content/library/*.json
 server/ (Explain: identify → draft → check → run → cache; SSE) — not deployed anywhere
```

### Feature inventory

Status key: **Built** means implemented and tested. **Partial** means it
works but is incomplete. **Unverified** means it's built but has never
run for real. **Missing** means it isn't built.

| Area | Status | Evidence |
|---|---|---|
| Execution tracer, CPython and Pyodide, with a parity test | Built | `engine/tracer`, `tracer.test.ts` |
| Visualisations: array, pointers, window, map, set, stack, queue, linked list, tree, call stack | Built | `engine/interpreter`, `src/views` |
| Visualisations: grid (DP table), heap, graph, union-find | Built (P3) | `src/views/AlgoViews.tsx`, `engine/interpreter/views.test.ts` |
| Lessons, each with a brute force and an optimal solution, line notes, measured complexity | Built for **6 problems** | `src/content/lessons` |
| The slideshow: problem → slow → waste → aha → fast → compare (with the race) → try → keep | Built | `src/slides/`; e2e tests |
| Trace-generated predictions, growth questions, recall | Built | `src/knowledge/questions.ts`; unit tests |
| Socratic reasoning, misconceptions, hint ladder | Built for 6 problems | `Lesson.reasoning`, `misconceptions.ts` |
| Independent coding: tests against the reference, growth check, debugger | Built (Python only) | `src/solve` |
| Evidence log, and an explainable student model (5 states) | Built | `src/knowledge/model.ts` |
| Six mastery dimensions | Built (P4) | `src/knowledge/dimensions.ts`, reference cards |
| Concept ontology | Built (P2): 55 concepts, 3 node kinds | `concepts.ts` |
| Knowledge map: list, graph, reference cards | Built | `src/map` |
| Recommendations (fix, review, frontier) | Built | `recommend.ts` |
| Spaced review | Built (P6): FSRS-6, four review kinds, refresher, history | `src/knowledge/fsrs.ts`, `src/review` |
| FSRS scheduling, multiple recall types, remediation | Built (P6) | `/review` |
| Curriculum (16 weeks, 205 problems, dependency graph), roadmap | Built (P2) | `src/curriculum`, `src/roadmap` |
| Placement check (diagnostic onboarding) | Built (P5) | `src/diagnostic` |
| Interview mode | Built (P7) | `src/interview`, `/interview` |
| Notifications and email | **Missing** (needs a backend) | |
| Accounts, a database, cross-device persistence | **Missing**: everything is in `localStorage` | |
| AI drafting pipeline and sandbox | Built, **unverified live** (no API key) | `pipeline/`, `engine/sandbox` |
| Explain server (new problems) | Built, **unverified live**, not deployed | `server/` |
| CI: typecheck, unit tests, e2e, Pages deploy | Built | `.github/workflows/deploy.yml` |

### Data models today

- **Lesson** (`src/content/lesson.ts`), built per problem:
  - `card` (four short lines) and `reasoning` steps;
  - `understand`;
  - per approach: concepts, legend, notes per line, measured complexity
    and a check;
  - `compare`, `growth` and edge cases.
- **Problem** (`src/content/problems.ts`): the slug, the LeetCode number,
  the pattern, the example, input fields and rules, approaches (a fixture
  solution and its VizSpec), the lesson and its provenance.
- **Evidence** (`src/knowledge/evidence.ts`): `{at, task, problem,
  approach, concepts, correct, hinted, misconception, detail}`. Append-only,
  in `localStorage`.
- **ConceptState** (`model.ts`): derived, never stored. It has a state, a
  review time, the evidence behind it, its misconceptions and a reason.

### User journeys that work today

- **Search to problem:** search → a built problem → the 7-step lesson,
  with evidence → note → Home recommendation.
- **The map:** reference cards, and practising from them.
- **Playground:** custom inputs and racing both solutions.
- **Full lesson:** chapters with notes on every line.
- **Explain:** for problems that aren't built in. It needs the server and
  a key, and currently reports that plainly.

### Technical debt

1. **Bundle size.** *Resolved in P3:* traces and growth now load per
   problem, as separate chunks. The main bundle (502 KB) is now mostly
   the app itself; splitting further is P9.
2. **Three overlapping problem screens:** *Resolved (2026-12-01):* the
   slideshow is the only problem page. The playground's race moved onto
   its compare slide; the playground, full lesson and learn flow were
   removed, and their old addresses open the slideshow.
3. **Lesson content lives in TypeScript files.** Fine for 6 lessons, heavy
   for 200. The library JSON format (`LibraryEntry`) is the scalable path.
4. **Local e2e runs can be slow or fail strangely** when an old
   `vite preview` is still listening on port 4173. Playwright reuses it
   (`reuseExistingServer`), so tests run against a stale build. Free the
   port (`lsof -iTCP:4173`) and a full run takes about 2 minutes. CI is
   unaffected.
5. **The student model is one-dimensional.** It conflates recognising,
   explaining and implementing a concept.

### Must preserve

The tracer and its parity test, VizSpecs and spec validation,
measurement-backed complexity claims, evidence-only mastery, the sandbox
and drafting pipeline, the learn flow, and CI.

### Scalability risks

- **Bundle growth** (see debt 1).
- **Unbounded `localStorage`:** the evidence log is capped at 5,000
  entries.
- **The Explain server's file cache** on one disk.
- **AI drafting cost** per lesson. That's one-off, but it needs budgeting.

### Security and privacy risks

- **Student data:** none leaves the browser today, so the risk is low.
  Accounts will change that; see `SECURITY.md`.
- **Untrusted code runs only in sandboxes.** Students' code runs in their
  own browser worker; AI drafts run in the Node permission sandbox. Keep
  it that way.
- **The API key is server-side only.** The server isn't deployed yet.

## Milestones

Each milestone lists its scope, dependencies, files affected, acceptance
criteria, tests, risks, and its completion evidence when done.

### P1 — Product foundation (docs)
- **Scope:** the PRODUCT_SPEC, ARCHITECTURE, CONCEPT_ONTOLOGY,
  MASTERY_MODEL, LESSON_STANDARD, ASSESSMENT, INTERVIEW_MODE, NOTIFICATIONS,
  SECURITY, QUALITY_STANDARD and CURRICULUM documents.
- **Accept:** each describes what is built and what is designed, clearly
  separated.
- **Status:** done 2026-11-22. Completion evidence: `docs/PRODUCT_SPEC.md`,
  `ARCHITECTURE.md`, `CONCEPT_ONTOLOGY.md`, `CURRICULUM.md`,
  `LESSON_STANDARD.md`, `MASTERY_MODEL.md`, `ASSESSMENT.md`,
  `INTERVIEW_MODE.md`, `NOTIFICATIONS.md`, `SECURITY.md` and
  `QUALITY_STANDARD.md`.

### P2 — Curriculum manifest and full ontology
- **Scope:**
  - expand the ontology to cover the whole syllabus, with node kinds;
  - a versioned problem manifest of 205 problems (Blind 75, NeetCode 150
    and Grind 169, deduplicated), each with its slug ID, official URL,
    difficulty, primary and secondary concepts, tier, week, prerequisites,
    lesson status and review status;
  - a 16-week plan, ordered by concept dependencies;
  - a roadmap screen.
- **Depends on:** P1.
- **Files:** `src/knowledge/concepts.ts`, `src/curriculum/*`,
  `scripts/build-curriculum.ts`, `src/roadmap/*`, tests.
- **Accept:**
  - no fabricated IDs, numbers or URLs: every problem comes from a source
    list, and numbers only where verified;
  - every concept tag exists;
  - weeks respect prerequisites;
  - tiers are deterministic;
  - the roadmap shows the student's next actionable problem.
- **Tests:** manifest validation (uniqueness, URL shape, concepts,
  prerequisite order, tier counts); roadmap e2e.
- **Risks:** topic-to-concept mapping is automatic, so each problem is
  marked `review: "auto"` until a person reviews it.
- **Status:** done 2026-11-22. Completion evidence:
  - **Ontology:** 55 concepts (29 new) with node kinds.
  - **Curriculum:** 205 problems, with tiers of 75 core, 48 reinforcement
    and 82 stretch.
  - **Roadmap:** at `/roadmap`, linked from Home.
  - **Tests:** 16 new unit tests (`src/curriculum/*.test.ts`) and one e2e
    journey on desktop and phone. The full suite, typecheck and build are
    green.
  - **Moved:** the old LeetSee assessment is now in
    `docs/history/LEETSEE_ASSESSMENT.md`.

### P3 — Learning engine upgrades
- **Scope:**
  - a lesson schema for invariants, correctness and the related or
    follow-up sections;
  - visualisations for graphs, heaps, DP tables and union-find;
  - traces loaded per problem.
- **Depends on:** P2.
- **Accept:**
  - new views are derived from real traces and validated like every
    view;
  - every lesson states why its optimal approach is correct, and gives
    follow-ups;
  - related problems come from the curriculum;
  - traces load per problem;
  - AI drafts can, and must, produce the new parts.
- **Status:** done 2026-11-23. Completion evidence:
  - **Unit tests:** 7 new view tests (real CPython traces of four new
    fixtures, specs validated on every moment, view-model contents
    checked), plus a related-problems test.
  - **Lessons:** all six now carry correctness and follow-ups, and the
    trace build validates them.
  - **E2E:** three new tests (why it's right, follow-ups and practise
    next on desktop and phone; the full lesson's correctness and
    follow-ups).
  - **Bundle:** the main bundle fell from 606 KB to 494 KB with traces
    loaded per problem; the new views brought it to 502 KB.
  - **Checked in the browser:** every view, in the development-only lab.
  - **Bug fixed:** the validator caught narration that referenced a
    variable before it existed (a line with two calls); the fixture was
    split onto two lines.

### P4 — Mastery dimensions
- **Scope:** exposure, recognition, explanation, implementation, transfer
  and retention per concept, each with its evidence transitions; reference
  cards show the dimensions.
- **Depends on:** P2.
- **Files:** `src/knowledge/dimensions.ts`, `src/map/KnowledgeMap.tsx`,
  `src/styles.css`, tests.
- **Accept:**
  - derived from evidence only;
  - hinted answers never count;
  - slipping only after solid;
  - two in a row to recover;
  - never contradicts the overall state;
  - shown with reasons on every reference card.
- **Status:** done 2026-11-22. Completion evidence:
  - **Unit tests:** 10 for dimensions (`src/knowledge/dimensions.test.ts`).
  - **E2E:** a journey seeding evidence and checking every level on the
    card, on desktop and phone.
  - **Checked in the browser.**
  - **Overall rule unchanged on purpose:** the overall Understood rule was
    deliberately left as it was (see `MASTERY_MODEL.md`).

### P5 — Diagnostic and adaptive roadmap
- **Scope:** an onboarding diagnostic (evidence, not self-report),
  learner-specific sequencing, skipping concepts the student has
  demonstrated, and recommendations driven by the roadmap.
- **Depends on:** P2 and P4.
- **Files:** `src/diagnostic/*`, `src/curriculum/{weeks,progress}.ts`,
  `src/knowledge/{evidence,model,dimensions,recommend}.ts`, Home, Roadmap,
  App, tests.
- **Accept:**
  - placement from right answers only, re-derived from evidence;
  - wrong guesses not recorded;
  - placement answers never count as transfer or understanding;
  - the roadmap and Home start at the placement;
  - each learner sets a start date.
- **Status:** done 2026-11-22. Completion evidence:
  - **The check:** a 30-question placement check at `/placement`.
  - **Unit tests:** 10 new (the question bank, flow branches, placement
    from evidence, diagnostic evidence in dimensions).
  - **E2E:** two new journeys (place at week 3; beginner stops at once),
    on desktop and phone.
  - **Checked in the browser:** the walk-through, the roadmap at week 3
    with Next = Longest Substring, and start dates moving every week.

### P6 — Retention
- **Scope:** an FSRS-based scheduler, recall task types (concept,
  pattern, reconstruction, complexity, implementation), remediation,
  review history.
- **Depends on:** P4.
- **Files:** `src/knowledge/fsrs.ts`, `src/knowledge/{model,evidence,dimensions}.ts`, `src/review/*`,
  Home, map card, App, tests.
- **Accept:**
  - FSRS matches the reference step by step;
  - memory replayed from evidence, never stored;
  - four review kinds, each with exactly one true answer;
  - reconstruction never reveals the answer by elimination;
  - a miss shows the refresher;
  - review history.
- **Status:** done 2026-11-22. Completion evidence:
  - **FSRS:** parity with `fsrs4anki_scheduler.js @ ff7c85c` on an
    8-review golden sequence.
  - **Unit tests:** 14 new (FSRS, scheduling, review questions, queue,
    history, transfer rule).
  - **E2E:** a review journey on desktop and phone.
  - **Checked in the browser:** reconstruction, trick and concept
    questions, the refresher, the summary and history.
  - **Bug fixed:** P4's `.dim` class collided with faded answer choices
    (`.choice.dim`); renamed to `.mdim`.
  - **Implementation recall:** re-solving remains the existing "Write it
    yourself".

### P7 — Interview mode
- **Scope:**
  - timed and unseen problems, with clarifying questions;
  - explain your approach, implement it, run the tests, analyse the
    complexity, handle a follow-up, and defend it;
  - a report built from evidence.
- **Depends on:** P4 and P5.
- **Status:** done 2026-11-23 (free-text defence deferred: it needs a
  model). Completion evidence:
  - **Problems:** five interview problems with reference solutions
    (slugs verified against the source lists).
  - **The checker:** generalised to `Checkable`, which lessons and
    interviews share.
  - **Unit tests:** 12 (reference solutions pass and measure their target
    growth; wrong, slow and one-line `set()` solutions graded correctly;
    every grading branch; choosing; readiness; dimensions).
  - **E2E:** two journeys (a passing run on desktop and phone; a run with
    wrong turns).
  - **Checked in the browser:** a full run and the report at phone width.

### P8 — Accounts, persistence and notifications
- **Scope:** authentication, a per-user database, migrating the local
  evidence log, email reminders, preferences, quiet hours and time zones.
- **Depends on:** a hosting and provider decision (**needs approval:**
  external services).

### P9 — Quality and scale
- **Scope:** e2e journeys for each learner level, an accessibility audit,
  a security audit, performance, monitoring.
- **Status:** done 2026-11-29, except external monitoring (it needs a
  provider, so it waits on the P8 decision). Completion evidence:
  - **Accessibility:** an axe audit of ten screens in both themes against
    WCAG 2.1 A and AA; all 20 scans pass after fixes. The fixes: text
    contrast (green, grey, white on blue), underlined in-text links, map
    row names, and placeholder text.
  - **Robustness:** an error boundary with a recoverable screen; every
    screen opens with six kinds of corrupted storage.
  - **Security:**
    - a build-time Content Security Policy, tested with live Python;
    - the client review is clean;
    - `npm audit` reports 0 vulnerabilities;
    - research copies are excluded from git.
  - **Performance:** every screen is lazy-loaded; the main bundle fell from
    503 KB to 302 KB (155 to 97 KB gzipped).
  - **Journeys:** beginner, intermediate and advanced, from a fresh start.
  - **Process fix:** a coloured "1 failed" line was misread as a pass
    (corrected in b270fd1); test summaries are now read with control
    codes stripped.
