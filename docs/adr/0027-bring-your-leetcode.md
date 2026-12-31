# ADR 0027: Bring your LeetCode

**Status:** accepted, 2026-12-31

## Context

Students arrive having already solved problems on LeetCode. The product
owner asked for them to submit their account, have it scanned, and be asked
one thing: re-learn what they've touched, or continue. "Find your level"
stays.

A username can't be scanned from Pillow:
- **LeetCode doesn't let other sites read it,** and its bot check refuses
  automated requests. We don't work around that.
- **A public profile shows only recent solves,** about 20.
- **The full list needs the student's login.** Pillow never asks for a
  password or a session cookie.

## Decisions

1. **The student brings the list.** Signed in, they open the page where
   LeetCode lists every problem with its status, and paste it or choose the
   saved file. Problem names or links work too. It's read in the browser and
   goes nowhere. A username gets an explanation, not a silent failure.
2. **One short question: "What next?"**
   - **Refresh what I've solved:** one problem for each pattern they've
     touched, in roadmap order. A full lesson is preferred, then a core
     problem, then one they've solved before.
   - **Keep going:** core problems they haven't solved, earliest week first,
     so gaps are filled.
3. **The plan leads.** While there's a plan, home's one button and Your
   Pillow follow it. Reviews that are due and a lesson under way still come
   first. Problems without a lesson get "I solved it: next".
4. **It's a plan, never evidence.** Having solved something once doesn't show
   it's still known, which is why "refresh" exists. Nothing imported, and no
   "I solved it", reaches the evidence log, the map, readiness or the
   interview lock.
5. **Mock interviews prefer problems not solved on LeetCode,** and say so when
   one was.

## Consequences

- **The list's format isn't documented** and couldn't be checked against the
  live page, because the bot check blocks automated visits. The format comes
  from community projects. If it changes, pasting names still works.
- **It's a snapshot.** "Read my LeetCode again" updates it and keeps the plan.
- A server could later read recent solves by username, if LeetCode allows it.
