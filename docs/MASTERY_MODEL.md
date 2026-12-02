# Mastery model

## Built today (`src/knowledge/model.ts`)

There is one state per concept, derived on every render from the evidence
log. It's a pure function, and no hidden score is stored.

| State | Rule |
|---|---|
| Not met yet | No evidence |
| Seen | Watched only (`exposure`) |
| Learning | Has answered, but isn't consistently right yet |
| Needs work | The latest answer showed a named misconception, or two of the last three answers were wrong. One slip alone keeps a concept at Learning (Brief 3.2) |
| Understood | Meets all three conditions below, and, for a concept a lesson teaches in code, working unhinted code has been written for it (Brief 4.1) |

For **Understood**, all of these must hold:

1. At least 2 correct, unhinted answers, from different tasks or problems.
2. The latest answer is correct.
3. Either **retention** (correct in sessions at least 8 hours apart) or
   **transfer** (correct in two different problems).

**Reviews are scheduled by FSRS-6** (`src/knowledge/fsrs.ts`, built in P6).

- **Memory state:** each concept's graded evidence is replayed, oldest
  first, into a memory state: **stability** (days until recall falls to
  90%) and **difficulty** (1–10).
- **Ratings:** right without a hint is Good, right with a hint is Hard, and
  wrong is Again.
- **When it's due:** a learning or understood concept is due when its
  recall probability falls to 90%.
- **On the card:** the reference card shows the next review date and the
  chance of remembering it today.
- **Nothing stored:** the memory is derived, never stored. The port matches
  the reference implementation step by step, which is tested against golden
  values.

**Evidence tasks:**

- `exposure`
- `predict`
- `complexity`
- `recall`
- `reason`
- `implement`

Each records `correct`, `hinted` and `misconception`.

## Which problems a student has learned (Brief 2, A)

`learnedProblems()` in `src/knowledge/evidence.ts`: problems with evidence
from inside a lesson (exposure, predict, complexity, recall, reason,
implement), not counting reviews. Reviews only ask about these problems, and
only these or interviews use a problem up for mock interviews. A drill or a
placement answer shows a statement, not the lesson, so it doesn't count.

## Built: six dimensions (P4, `src/knowledge/dimensions.ts`)

One state hides real differences: a student can recognise a sliding window
without being able to write one. Each concept has six dimensions, derived
from the same evidence log. They're pure functions, and nothing is stored.

| Dimension | On the card | Question it answers | Evidence that moves it |
|---|---|---|---|
| Exposure | Met it | Have you come across it? | Any evidence |
| Recognition | Spot it | Do you know when it applies? | `recall` (which trick fits this problem); `drill` (which technique solves a problem from its statement); placement recognition questions |
| Explanation | Explain it | Can you say how it behaves and what it costs? | `predict`, `complexity`, `reason`, `reconstruct` (the key line, typed); placement explanation questions |
| Implementation | Write it | Can you code it, fast enough? | `implement` (passes, and is as fast as the trick) |
| Transfer | Use it elsewhere | Can you use it in more than one problem? | Correct, unhinted answers in two different problems (placement answers don't count); mock interviews, on unseen problems |
| Retention | Keep it | Do you still have it later? | Correct, unhinted answers in sessions at least 8 hours apart; slips when a review is overdue |

### Levels and transitions

| Level | On the card | Meaning |
|---|---|---|
| none | Not yet | No correct, unhinted answer yet |
| emerging | Started | At least one correct, unhinted answer; not yet solid |
| solid | Solid | The dimension's bar is met: two correct answers from different questions (for transfer, different problems; for retention, sessions at least 8 hours apart), and the latest answer is correct |
| slipping | Slipping | The latest answer was wrong *and* the dimension was solid before it, or (for retention) a review is overdue |

- **Back from slipping:** two correct answers in a row.
- **A miss before solid:** a wrong answer before a dimension was ever
  solid leaves it at Started, never Slipping.
- **Hinted answers:** they count toward exposure only.

Each dimension shows a one-sentence reason drawn from the evidence, on the
concept's reference card under **What you've shown**.

### The overall state is unchanged, on purpose

The five-state rule above still decides Understood, the map's groups and
the roadmap's week. Requiring every dimension to be solid would be
stricter, but most concepts can't yet be tested on every dimension. For
example, few concepts have recall questions, and implementation evidence
comes from only six problems. So the stricter rule would stall the
roadmap for reasons the student can't act on.

A test guarantees that the two never contradict each other: an
understood concept always has transfer or retention solid. Tightening
Understood to need recognition, explanation and implementation is
revisited once the diagnostic (P5) and recall types (P6) give every
concept questions on each dimension.

### Migration

None was needed. The evidence log already carries `task`, so dimensions
derive from existing data.
